import time
import uuid
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from .config import get_settings
from .database import Base, engine, get_db
from .models import Analysis, Feedback
from .moderation import ModerationError, moderate_text
from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    FeedbackRequest,
    FeedbackResponse,
    HealthzResponse,
    MetricsDailyBucket,
    MetricsSummaryResponse,
    ModerationResult,
    Region,
    SeverityBand,
)
from .scoring import SCORING_VERSION, score_moderation
from .support_content import build_support_content
from .normalization import normalize_pasted_text


settings = get_settings()
app = FastAPI(title="Comment Climate Check API", version=settings.release_version)


# Create tables if they don't exist yet (simple MVP1 approach).
Base.metadata.create_all(bind=engine)


# CORS: origins are configurable via the ALLOWED_ORIGINS env var (comma-separated).
# Defaults to "*" for local dev; production deployments should set this to the
# exact frontend origin(s) (e.g., "https://commentclimatecheck.com").
def _resolve_allowed_origins(raw: str) -> list[str]:
    cleaned = (raw or "").strip()
    if not cleaned or cleaned == "*":
        return ["*"]
    return [origin.strip() for origin in cleaned.split(",") if origin.strip()]


app.add_middleware(
    CORSMiddleware,
    allow_origins=_resolve_allowed_origins(settings.allowed_origins),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


_START_TIME = time.time()
_LAST_MODERATION_OK: bool = True


@app.exception_handler(SQLAlchemyError)
async def _database_error_handler(request: Request, exc: SQLAlchemyError) -> JSONResponse:
    """
    Return a user-friendly error when the database is unavailable or a query fails.
    """
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "detail": "We could not save or retrieve data right now due to a temporary issue. Please try again in a little while."
        },
    )


@app.exception_handler(RequestValidationError)
async def _validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """
    Return a user-friendly error when request validation fails (e.g., pasted text too long).
    """
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "detail": "We could not process your request. Please make sure the pasted text is not empty, stays within the character limit, and that all fields are valid."
        },
    )


def _require_metrics_token(authorization: str | None = Header(default=None)) -> None:
    if not settings.metrics_access_token:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Metrics dashboard is not configured on this deployment.",
        )

    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Dashboard access token is required.",
        )

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Dashboard access token is required.",
        )

    if token != settings.metrics_access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid dashboard access token.",
        )


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(
    payload: AnalyzeRequest,
    db: Session = Depends(get_db),
) -> AnalyzeResponse:
    # Enforce attestation at API level as well.
    if not payload.attestation.is_self_or_supported:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please confirm this is your post or someone you're supporting before continuing.",
        )

    # Do not log or persist raw pasted text.
    # Apply a light normalization pass before sending to moderation:
    # - drop obvious UI chrome (like/reply/view more)
    # - mask @handles
    # - normalize whitespace
    pasted_text = normalize_pasted_text(payload.pasted_text)
    locale = payload.locale or "en"

    try:
        moderation: ModerationResult = await moderate_text(pasted_text, locale=locale)
        global _LAST_MODERATION_OK
        _LAST_MODERATION_OK = True
    except ModerationError as exc:
        _LAST_MODERATION_OK = False
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="We could not complete the safety check right now. Please try again in a little while.",
        ) from exc

    # Score the moderation result.
    scoring_output = score_moderation(moderation)

    # Build support content (static/templates).
    region: Optional[Region] = payload.region or None
    support = build_support_content(
        band=scoring_output.severity_band,
        top_categories=scoring_output.top_categories,
        locale=locale,
        region=region,
        crisis_tier=scoring_output.crisis_tier,
    )

    analysis_id = str(uuid.uuid4())

    # Persist minimal analysis record (no raw text).
    db_analysis = Analysis(
        id=analysis_id,
        locale=locale,
        region=region.value if region is not None else None,
        label=payload.label,
        hate_score=scoring_output.hate_score,
        severity_band=scoring_output.severity_band.value,
        crisis_tier=scoring_output.crisis_tier,
        top_categories=scoring_output.top_categories,
        moderation_model=moderation.moderation_model,
        scoring_version=scoring_output.scoring_version,
    )
    db.add(db_analysis)

    debug_block = None
    if settings.environment != "prod":
        debug_block = {
            "moderation_model": moderation.moderation_model,
        }

    return AnalyzeResponse(
        analysis_id=analysis_id,
        hate_score=scoring_output.hate_score,
        severity_band=scoring_output.severity_band,
        crisis_tier=scoring_output.crisis_tier,
        mixed_signals=scoring_output.mixed_signals,
        summary_text=_build_summary_text(scoring_output.severity_band, scoring_output.top_categories),
        top_categories=scoring_output.top_categories,
        scoring_version=SCORING_VERSION,
        locale=locale,
        support_content=support,
        debug=debug_block,
    )


def _build_summary_text(band: SeverityBand, top_categories: list[str]) -> str:
    # Simple, rule-based summaries aligned with SCORING_ENGINE_DESIGN.
    if not top_categories:
        if band == SeverityBand.LOW:
            return "This text does not show strong signs of hate or harassment based on our checks."
        if band == SeverityBand.MODERATE:
            return "Some parts of this text may feel a bit dismissive or tiring to read."
        if band == SeverityBand.HIGH:
            return "This text includes comments that may feel personally attacking or harsh."
        return "This text includes comments that may feel very hostile or deeply upsetting."

    primary = top_categories[0]
    if "identity" in primary:
        if band in {SeverityBand.HIGH, SeverityBand.SEVERE}:
            return "Several parts of this text target identity (such as race, nationality, or religion) and may feel hostile or unsafe to read."
        return "Some parts of this text refer to identity in ways that may feel uncomfortable or unkind."
    if "self-harm" in primary:
        return "This text includes mentions of self-harm or very serious distress. It may be important to seek support before reading more."
    if "harassment" in primary:
        return "There are comments in this text that may feel rude, dismissive, or personally attacking."
    if "violence" in primary:
        return "This text includes mentions of violence that may feel intense or unsettling."

    # Fallback for any other categories.
    if band == SeverityBand.LOW:
        return "This text does not show strong signs of hate or harassment based on our checks."
    if band == SeverityBand.MODERATE:
        return "Some parts of this text may feel a bit dismissive or tiring to read."
    if band == SeverityBand.HIGH:
        return "This text includes comments that may feel personally attacking or harsh."
    return "This text includes comments that may feel very hostile or deeply upsetting."


@app.post("/feedback", response_model=FeedbackResponse)
def feedback(payload: FeedbackRequest, db: Session = Depends(get_db)) -> FeedbackResponse:
    feedback_id = str(uuid.uuid4())
    db_feedback = Feedback(
        id=feedback_id,
        analysis_id=payload.analysis_id,
        helpful=payload.helpful,
        comment=payload.comment,
    )
    db.add(db_feedback)
    return FeedbackResponse(status="ok")


@app.get("/healthz", response_model=HealthzResponse)
def healthz() -> HealthzResponse:
    uptime = time.time() - _START_TIME
    return HealthzResponse(
        status="ok",
        uptime_seconds=uptime,
        version=settings.release_version,
        moderation_up=_LAST_MODERATION_OK,
    )


@app.get("/metrics/summary", response_model=MetricsSummaryResponse, dependencies=[Depends(_require_metrics_token)])
def metrics_summary(days: int = 7, db: Session = Depends(get_db)) -> MetricsSummaryResponse:
    window_days = max(1, min(days, 30))
    cutoff = datetime.now(timezone.utc) - timedelta(days=window_days - 1)

    analyses = db.query(Analysis).filter(Analysis.created_at >= cutoff).all()
    feedback = db.query(Feedback).filter(Feedback.created_at >= cutoff).all()

    band_counter: Counter[str] = Counter(
        analysis.severity_band for analysis in analyses if analysis.severity_band
    )
    category_counter: Counter[str] = Counter()
    daily_counter: dict[str, dict[str, int]] = defaultdict(lambda: {"analyses": 0, "feedback": 0})

    for analysis in analyses:
        date_key = analysis.created_at.date().isoformat()
        daily_counter[date_key]["analyses"] += 1
        for category in analysis.top_categories or []:
            category_counter[str(category)] += 1

    for item in feedback:
        date_key = item.created_at.date().isoformat()
        daily_counter[date_key]["feedback"] += 1

    ordered_dates = sorted(daily_counter.keys())
    daily_buckets = [
        MetricsDailyBucket(
            date=date_key,
            analyses=daily_counter[date_key]["analyses"],
            feedback=daily_counter[date_key]["feedback"],
        )
        for date_key in ordered_dates
    ]

    return MetricsSummaryResponse(
        window_days=window_days,
        analysis_count=len(analyses),
        feedback_count=len(feedback),
        helpful_feedback_count=sum(1 for item in feedback if item.helpful),
        band_counts={band.value: band_counter.get(band.value, 0) for band in SeverityBand},
        category_counts=dict(category_counter.most_common(10)),
        daily_buckets=daily_buckets,
    )


def get_app() -> FastAPI:
    """Convenience accessor for ASGI servers."""
    return app

