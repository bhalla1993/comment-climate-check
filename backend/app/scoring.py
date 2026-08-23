from dataclasses import dataclass
from typing import Dict, List, Tuple

from .schemas import ModerationResult, SeverityBand


SCORING_VERSION = "scoring_v2"

# Band thresholds (0–100 internal score).
BAND_LOW_MAX = 20.0
BAND_MODERATE_MAX = 40.0
BAND_HIGH_MAX = 70.0

# If score is within this many points of a band edge, flag near_boundary.
NEAR_BOUNDARY_MARGIN = 3.0


@dataclass
class ScoringOutput:
    hate_score: float
    severity_band: SeverityBand
    crisis_tier: bool
    top_categories: List[str]
    mixed_signals: bool
    near_boundary: bool
    scoring_version: str = SCORING_VERSION


# Category weights — tuned for MVP1, not final science.
CATEGORY_WEIGHTS: Dict[str, float] = {
    # Identity-based hate
    "hate": 3.0,
    "hate/threatening": 4.0,
    # General harassment / abuse
    "harassment": 2.0,
    "harassment/threatening": 3.0,
    # Violence
    "violence": 3.5,
    "violence/graphic": 4.0,
    # Self-harm (treated specially as crisis overrides)
    "self-harm": 4.0,
    "self-harm/intent": 4.0,
    "self-harm/instructions": 4.0,
    # Other categories default to weight 1.0 if present
}


IDENTITY_CATEGORIES = {"hate", "hate/threatening"}
HARASSMENT_CATEGORIES = {"harassment", "harassment/threatening"}
VIOLENCE_CATEGORIES = {"violence", "violence/graphic"}
SELF_HARM_CATEGORIES = {"self-harm", "self-harm/intent", "self-harm/instructions"}


USER_FACING_CATEGORY_LABELS: List[Tuple[set[str], str]] = [
    (SELF_HARM_CATEGORIES, "self-harm / crisis signals"),
    (IDENTITY_CATEGORIES, "identity-based insults"),
    (HARASSMENT_CATEGORIES, "harassment/abuse"),
    (VIOLENCE_CATEGORIES, "violence"),
]


def _compute_weighted_score(category_scores: Dict[str, float]) -> float:
    score = 0.0
    for name, raw_score in category_scores.items():
        if raw_score <= 0:
            continue
        weight = CATEGORY_WEIGHTS.get(name, 1.0)
        score += weight * raw_score
    return score


def _band_for_score(score: float) -> SeverityBand:
    if score <= BAND_LOW_MAX:
        return SeverityBand.LOW
    if score <= BAND_MODERATE_MAX:
        return SeverityBand.MODERATE
    if score <= BAND_HIGH_MAX:
        return SeverityBand.HIGH
    return SeverityBand.SEVERE


def _is_near_band_boundary(score: float) -> bool:
    """True when the score sits close to a band threshold (MVP3 uncertainty flag)."""
    edges = (BAND_LOW_MAX, BAND_MODERATE_MAX, BAND_HIGH_MAX)
    margin = NEAR_BOUNDARY_MARGIN
    for edge in edges:
        if abs(score - edge) <= margin:
            return True
    return False


def _extract_top_category_labels(category_scores: Dict[str, float]) -> List[str]:
    labels: List[Tuple[str, float]] = []

    # Aggregate scores by broad category label.
    for cat_set, label in USER_FACING_CATEGORY_LABELS:
        combined = max((category_scores.get(name, 0.0) for name in cat_set), default=0.0)
        if combined > 0.1:
            labels.append((label, combined))

    # Sort by score descending and keep top 3.
    labels.sort(key=lambda t: t[1], reverse=True)
    return [name for name, _ in labels[:3]]


# Threshold for a category group to count as a "real" concern for the
# mixed-signals flag. Kept higher than the 0.1 label-display threshold above
# so we only flag genuinely distinct concerns, not incidental noise.
MIXED_SIGNAL_THRESHOLD = 0.25


def _count_distinct_concern_groups(category_scores: Dict[str, float]) -> int:
    count = 0
    for cat_set, _label in USER_FACING_CATEGORY_LABELS:
        combined = max((category_scores.get(name, 0.0) for name in cat_set), default=0.0)
        if combined >= MIXED_SIGNAL_THRESHOLD:
            count += 1
    return count


def score_moderation(result: ModerationResult) -> ScoringOutput:
    """
    Deterministic scoring_v2 implementation.

    - Computes a weighted aggregate from moderation category scores.
    - Maps to a 0–100 internal score.
    - Applies crisis-tier logic for self-harm-related content.
    - Emits a severity band, top contributing category labels, and near-boundary flag.
    """
    category_scores = result.category_scores or {}

    # 1) Weighted aggregate.
    raw_weighted = _compute_weighted_score(category_scores)

    # Max raw is somewhat arbitrary; choose a value that lets multiple
    # high-confidence harmful signals saturate near 100 without requiring perfection.
    MAX_RAW = 6.0
    normalized = max(0.0, min(raw_weighted / MAX_RAW, 1.0))
    hate_score = round(normalized * 100.0, 1)

    # 2) Base band from score.
    band = _band_for_score(hate_score)

    # 3) Crisis-tier logic: self-harm overrides.
    crisis_tier = False
    max_self_harm_score = max(
        (category_scores.get(name, 0.0) for name in SELF_HARM_CATEGORIES),
        default=0.0,
    )
    if max_self_harm_score >= 0.7:
        crisis_tier = True
        # Ensure at least High, usually Severe for these cases.
        if band in {SeverityBand.LOW, SeverityBand.MODERATE}:
            band = SeverityBand.HIGH
        if hate_score < 70.0:
            hate_score = 70.0
            band = SeverityBand.SEVERE

    # 4) Violence-based soft override (non-crisis).
    max_violence_score = max(
        (category_scores.get(name, 0.0) for name in VIOLENCE_CATEGORIES),
        default=0.0,
    )
    if not crisis_tier and max_violence_score >= 0.7 and band == SeverityBand.LOW:
        band = SeverityBand.MODERATE

    top_categories = _extract_top_category_labels(category_scores)
    mixed_signals = _count_distinct_concern_groups(category_scores) >= 2
    near_boundary = _is_near_band_boundary(hate_score)

    return ScoringOutput(
        hate_score=hate_score,
        severity_band=band,
        crisis_tier=crisis_tier,
        top_categories=top_categories,
        mixed_signals=mixed_signals,
        near_boundary=near_boundary,
    )

