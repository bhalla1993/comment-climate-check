from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field, constr, validator

from .config import get_settings


settings = get_settings()


class SeverityBand(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    SEVERE = "severe"


class Region(str, Enum):
    CA = "ca"
    OTHER = "other"


class Attestation(BaseModel):
    is_self_or_supported: bool = Field(
        ..., description="User confirms this is their post or someone they are directly supporting."
    )


class AnalyzeRequest(BaseModel):
    pasted_text: constr(strip_whitespace=True, min_length=1)  # type: ignore[type-arg]
    label: Optional[constr(max_length=200)] = None  # type: ignore[type-arg]
    locale: Optional[constr(min_length=2, max_length=5)] = None  # e.g., "en", "fr"  # type: ignore[type-arg]
    region: Optional[Region] = None
    attestation: Attestation

    @validator("pasted_text")
    def enforce_max_length(cls, v: str) -> str:
        if len(v) > settings.max_pasted_chars:
            raise ValueError(f"pasted_text exceeds max length of {settings.max_pasted_chars} characters")
        return v


class CrisisResource(BaseModel):
    name: str
    description: str
    contact: str


class SupportContent(BaseModel):
    title: str
    body_paragraphs: List[str]
    suggested_actions: List[str]
    crisis_resources: List[CrisisResource]


class SegmentBreakdownItem(BaseModel):
    part_index: int = Field(..., ge=1, description="1-based part number (Part X of Y).")
    part_count: int = Field(..., ge=1)
    severity_band: SeverityBand
    hate_score: float = Field(..., ge=0.0, le=100.0)
    top_categories: List[str]
    preview: str = Field(..., description="Short neutral preview of normalized segment text.")


class SegmentBreakdown(BaseModel):
    available: bool
    part_count: int = 0
    segments: List[SegmentBreakdownItem] = Field(default_factory=list)
    fallback_reason: Optional[str] = None


class AnalyzeResponse(BaseModel):
    analysis_id: str
    hate_score: float = Field(..., ge=0.0, le=100.0)
    severity_band: SeverityBand
    crisis_tier: bool
    mixed_signals: bool = False
    near_boundary: bool = False
    summary_text: str
    top_categories: List[str]
    scoring_version: str
    locale: str
    support_content: SupportContent
    segment_breakdown: Optional[SegmentBreakdown] = None
    debug: Optional[Dict[str, Any]] = None


class FeedbackRequest(BaseModel):
    analysis_id: str
    helpful: bool
    comment: Optional[constr(max_length=500)] = None  # type: ignore[type-arg]


class FeedbackResponse(BaseModel):
    status: Literal["ok"]


class HealthzResponse(BaseModel):
    status: Literal["ok"]
    uptime_seconds: float
    version: str
    moderation_up: bool


class MetricsDailyBucket(BaseModel):
    date: str
    analyses: int
    feedback: int


class MetricsSummaryResponse(BaseModel):
    window_days: int
    analysis_count: int
    feedback_count: int
    helpful_feedback_count: int
    band_counts: Dict[str, int]
    category_counts: Dict[str, int]
    daily_buckets: List[MetricsDailyBucket]


class ModerationResult(BaseModel):
    categories: Dict[str, bool]
    category_scores: Dict[str, float]
    moderation_model: str

