export type PasteQualityIssue = "ui_chrome" | "very_short" | "non_en_fr";

export interface PasteQualityResult {
  issues: PasteQualityIssue[];
}

const MIN_MEANINGFUL_CHARS = 40;

const CHROME_LINE = /^\s*(like|reply|replies|share|view\s+more|see\s+translation|see\s+more|load\s+more\s+comments?)\s*(·|\.|\|)?\s*$/i;
const CHROME_INLINE = /\b(like\s*·\s*reply|view\s+more\s+repl|see\s+translation)\b/i;
const TIMESTAMP_LINE = /^\s*\d+\s*[smhdwy]\s*$/i;

/** Non-Latin scripts the EN/FR UI doesn't explicitly cover. */
const NON_LATIN_SCRIPT = /[\u0400-\u04FF\u0600-\u06FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;

export function analyzePasteQuality(text: string): PasteQualityResult {
  const trimmed = text.trim();
  const issues: PasteQualityIssue[] = [];

  if (!trimmed) {
    return { issues };
  }

  if (trimmed.length < MIN_MEANINGFUL_CHARS) {
    issues.push("very_short");
  }

  const lines = trimmed.split(/\n/);
  const chromeLineCount = lines.filter(
    (line) => CHROME_LINE.test(line) || TIMESTAMP_LINE.test(line) || CHROME_INLINE.test(line),
  ).length;
  if (chromeLineCount > 0 || CHROME_INLINE.test(trimmed)) {
    issues.push("ui_chrome");
  }

  const nonLatinMatches = trimmed.match(new RegExp(NON_LATIN_SCRIPT.source, "g"));
  if (nonLatinMatches && nonLatinMatches.length >= 3) {
    issues.push("non_en_fr");
  }

  return { issues };
}

export function combineSplitPaste(postText: string, commentsText: string): string {
  const post = postText.trim();
  const comments = commentsText.trim();
  if (post && comments) {
    return `${post}\n\n${comments}`;
  }
  return post || comments;
}
