import os
from functools import lru_cache
from typing import Literal, Optional

from pydantic import Field, AnyUrl
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    environment: Literal["dev", "staging", "prod"] = Field(
        default=os.getenv("ENVIRONMENT", "dev"), alias="ENVIRONMENT"
    )
    release_version: str = Field(
        default=os.getenv("RELEASE_VERSION", "backend-1.0.0"), alias="RELEASE_VERSION"
    )

    openai_api_key: Optional[str] = Field(default=None, alias="OPENAI_API_KEY")
    metrics_access_token: Optional[str] = Field(default=None, alias="METRICS_ACCESS_TOKEN")

    # Comma-separated list of allowed frontend origins for CORS, e.g.
    # "https://commentclimatecheck.com,https://www.commentclimatecheck.com".
    # Defaults to "*" for local dev/testing; set explicitly in production.
    allowed_origins: str = Field(default="*", alias="ALLOWED_ORIGINS")

    database_url: AnyUrl | str = Field(
        default=os.getenv("DATABASE_URL", "sqlite:///./app.db"), alias="DATABASE_URL"
    )

    max_pasted_chars: int = 5000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()

