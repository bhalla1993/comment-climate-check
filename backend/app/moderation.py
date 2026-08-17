from typing import Optional

import httpx

from .config import get_settings
from .schemas import ModerationResult


settings = get_settings()

OPENAI_MODERATION_URL = "https://api.openai.com/v1/moderations"
OPENAI_MODERATION_MODEL = "omni-moderation-latest"


class ModerationError(Exception):
    """Raised when the moderation API cannot return a usable result."""


async def moderate_text(text: str, locale: Optional[str] = None) -> ModerationResult:
    """
    Call OpenAI's Moderation API for the given text and normalize the response.

    The locale is currently unused by the API itself but is accepted for future-proofing.
    """
    if not settings.openai_api_key:
        raise ModerationError("OPENAI_API_KEY is not configured")

    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": OPENAI_MODERATION_MODEL,
        "input": text,
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(OPENAI_MODERATION_URL, headers=headers, json=payload)
        if resp.status_code != 200:
            raise ModerationError(f"Moderation API error: {resp.status_code} {resp.text}")

        data = resp.json()

    # The structure below follows OpenAI's moderation response format.
    try:
        result = data["results"][0]
        categories = result.get("categories", {}) or {}
        category_scores = result.get("category_scores", {}) or {}
    except (KeyError, IndexError, TypeError) as exc:
        raise ModerationError(f"Unexpected moderation response format: {data}") from exc

    return ModerationResult(
        categories={str(k): bool(v) for k, v in categories.items()},
        category_scores={str(k): float(v) for k, v in category_scores.items()},
        moderation_model=data.get("model", OPENAI_MODERATION_MODEL),
    )

