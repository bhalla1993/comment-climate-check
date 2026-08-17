import re


_CONTROL_CHROME_PATTERNS = [
    re.compile(r"^\s*like\s*(·|\.)?\s*reply\s*$", re.IGNORECASE),
    re.compile(r"^\s*view\s+more\s+repl", re.IGNORECASE),
    re.compile(r"^\s*view\s+more\s+comment", re.IGNORECASE),
    re.compile(r"^\s*see\s+more\s*$", re.IGNORECASE),
]

_TIMESTAMP_PATTERN = re.compile(r"^\s*\d+\s*[smhdwy]\s*$", re.IGNORECASE)  # e.g. 3h, 2d, 1w


def _is_chrome_line(line: str) -> bool:
    """Return True if the line looks like UI chrome (like/reply/view more/timestamp)."""
    stripped = line.strip()
    if not stripped:
        return False
    lower = stripped.lower()
    if lower in {"like", "reply", "replies"}:
        return True
    for pat in _CONTROL_CHROME_PATTERNS:
        if pat.match(stripped):
            return True
    if _TIMESTAMP_PATTERN.match(stripped):
        return True
    return False


_HANDLE_PATTERN = re.compile(r"@\w+")


def normalize_pasted_text(raw: str) -> str:
    """
    Lightly normalize user-pasted text before sending to moderation:

    - Normalize whitespace.
    - Drop obvious UI chrome lines (like/reply/view more/timestamps).
    - Mask @handles as [user].

    This stays within the paste-only, single-blob constraint and does not persist text.
    """
    # Normalize line endings and strip trailing whitespace.
    lines = raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    cleaned_lines: list[str] = []

    for line in lines:
        if _is_chrome_line(line):
            continue
        # Mask @handles but keep the surrounding content.
        masked = _HANDLE_PATTERN.sub("[user]", line)
        # Trim redundant whitespace at ends, but keep internal spacing.
        masked = masked.strip()
        if not masked:
            continue
        cleaned_lines.append(masked)

    if not cleaned_lines:
        # Fall back to original if normalization stripped everything;
        # this avoids sending an empty string to moderation.
        return raw.strip()

    return "\n".join(cleaned_lines)

