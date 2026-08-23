"""
Light segmentation of normalized pasted text into neutral "parts".

MVP3 Track A: split for per-part scoring only — never extract or surface
commenter identities. Labels in API/UI are always "Part X of Y".
"""

from dataclasses import dataclass
from typing import List, Optional


MIN_SEGMENT_CHARS = 15
MAX_SEGMENTS = 8
MIN_PARTS_FOR_BREAKDOWN = 2
MAX_PREVIEW_CHARS = 80


@dataclass
class SegmentationResult:
    available: bool
    segments: List[str]
    fallback_reason: Optional[str] = None


def _merge_short_segments(parts: List[str]) -> List[str]:
    """Merge segments shorter than MIN_SEGMENT_CHARS into the previous part."""
    if not parts:
        return []

    merged: List[str] = []
    for part in parts:
        if merged and len(part) < MIN_SEGMENT_CHARS:
            merged[-1] = f"{merged[-1]}\n{part}"
        elif not merged and len(part) < MIN_SEGMENT_CHARS:
            merged.append(part)
        else:
            merged.append(part)

    # If the first chunk stayed tiny and more followed, merge forward.
    if len(merged) >= 2 and len(merged[0]) < MIN_SEGMENT_CHARS:
        merged[1] = f"{merged[0]}\n{merged[1]}"
        merged = merged[1:]

    return [p for p in merged if p.strip()]


def _split_on_delimiters(text: str) -> List[str]:
    """Try paragraph breaks first, then single line breaks."""
    paragraph_parts = [p.strip() for p in text.split("\n\n") if p.strip()]
    if len(paragraph_parts) >= MIN_PARTS_FOR_BREAKDOWN:
        return paragraph_parts

    line_parts = [ln.strip() for ln in text.split("\n") if ln.strip()]
    if len(line_parts) >= MIN_PARTS_FOR_BREAKDOWN:
        return line_parts

    return [text.strip()] if text.strip() else []


def split_into_segments(normalized_text: str) -> SegmentationResult:
    """
    Split normalized pasted text into scorable parts.

    Returns unavailable (with reason) when:
    - Only one meaningful part exists
    - Natural split exceeds MAX_SEGMENTS
    - Text is empty after normalization
    """
    text = normalized_text.strip()
    if not text:
        return SegmentationResult(
            available=False,
            segments=[],
            fallback_reason="empty_after_normalization",
        )

    raw_parts = _split_on_delimiters(text)
    parts = _merge_short_segments(raw_parts)

    if len(parts) < MIN_PARTS_FOR_BREAKDOWN:
        return SegmentationResult(
            available=False,
            segments=parts,
            fallback_reason="single_part",
        )

    if len(parts) > MAX_SEGMENTS:
        return SegmentationResult(
            available=False,
            segments=parts,
            fallback_reason="too_many_parts",
        )

    return SegmentationResult(available=True, segments=parts)


def segment_preview(text: str) -> str:
    """Short neutral preview for UI — truncated normalized text only."""
    compact = " ".join(text.split())
    if len(compact) <= MAX_PREVIEW_CHARS:
        return compact
    return compact[: MAX_PREVIEW_CHARS - 1].rstrip() + "…"
