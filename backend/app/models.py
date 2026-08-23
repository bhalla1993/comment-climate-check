from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    String,
    Text,
    JSON,
)

from .database import Base


def _utcnow() -> datetime:
    # Always store timezone-aware UTC timestamps so comparisons (e.g. in the
    # metrics endpoint) behave consistently across SQLite (local dev) and
    # Postgres (production), where naive datetimes can be interpreted
    # inconsistently.
    return datetime.now(timezone.utc)


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(String, primary_key=True, index=True)  # analysis_id (UUID as str)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    locale = Column(String, nullable=True)
    region = Column(String, nullable=True)  # "ca" | "other"
    label = Column(String(200), nullable=True)

    hate_score = Column(Float, nullable=False)
    severity_band = Column(String, nullable=False)  # low | moderate | high | severe
    crisis_tier = Column(Boolean, nullable=False, default=False)

    # Use SQLAlchemy's generic JSON type so this works on SQLite (local dev)
    # and Postgres (managed DB) without dialect-specific JSONB.
    top_categories = Column(JSON, nullable=False)
    moderation_model = Column(String, nullable=False)
    scoring_version = Column(String, nullable=False)


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(String, primary_key=True, index=True)  # UUID as str
    analysis_id = Column(String, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    helpful = Column(Boolean, nullable=False)
    comment = Column(Text, nullable=True)

