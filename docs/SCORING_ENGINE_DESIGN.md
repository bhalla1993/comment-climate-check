## SCORING_ENGINE_DESIGN.md – Comment Climate Check (MVP1)

### 1. Purpose of the Scoring Engine

The scoring engine converts raw AI moderation outputs into a **single, human-interpretable Hate/Impact Score** and related metadata for a **pasted text blob** (post + comments). Its goals:

- Provide a **0–100 internal score** representing emotional risk / hate impact.
- Map that score to a **severity band** (Low / Moderate / High / Severe).
- Identify **top contributing categories**.
- Emit an explicit **`crisis_tier` boolean** so downstream layers (API response, frontend UI, Support Content Engine) have one documented signal for crisis-specific handling, rather than inferring it indirectly.
- Drive **plain-language summaries** and **support content selection**.
- Remain **deterministic, explainable, and safety-aligned** (victim-focused, non-punitive, non-legal).

---

### 2. Input Specification

The scoring engine does **not** call the OpenAI API itself; it consumes a normalized moderation result produced by the Moderation Adapter.

**Inputs:**

- `categories` (map<string, bool>): category → `true/false` flag.
- `category_scores` (map<string, float>): category → confidence score (0.0–1.0).
- `model` (string): moderation model used (e.g., `"omni-moderation-latest"`).
- Optional: `locale` (string), `pasted_text_length` or token count (for future heuristics).

**Expected OpenAI moderation categories (examples, not exhaustive):**

Exact names depend on the chosen model, but conceptually:

- **Hate / identity-based:**
  - `hate`
  - `hate/threatening`
- **Harassment / insults:**
  - `harassment`
  - `harassment/threatening`
- **Violence:**
  - `violence`
  - `violence/graphic`
- **Self-harm:**
  - `self-harm`
  - `self-harm/intent`
  - `self-harm/instructions`
- **Sexual content, etc.:**
  - `sexual`
  - `sexual/minors`
- **Other safety categories** (e.g., `illicit`, `fraud`, etc.) may be present but are secondary for hate/impact v1.

The Moderation Adapter ensures consistent naming and types before data reaches the scoring engine.

---

### 3. Weighting Strategy

The weighting strategy reflects the product’s **victim-focused, non-legal** framing.

**3.1 Identity-based harassment weighting**

- **Highest weight** given to categories that target **identity**:
  - E.g., `hate`, `hate/threatening`, and any subcategory clearly tied to race, ethnicity, religion, nationality, sexual orientation, gender identity, disability, etc.
- Rationale:
  - Identity-based attacks are more likely to cause deep, lasting emotional harm, especially for marginalized groups.
  - Even a small number of high-confidence identity-based insults can make a thread feel unsafe.

**3.2 General harassment / abuse weighting**

- Medium-high weight for:
  - `harassment`, `harassment/threatening`.
- These still carry significant emotional impact but lack the specific identity dimension.

**3.3 Violence / self-harm overrides**

- **Violence** (`violence`, `violence/graphic`) and **self-harm** (`self-harm`, `self-harm/intent`, `self-harm/instructions`) are treated as **override categories**:
  - High scores in these categories can **bump the final severity band up** (e.g., from Moderate to High, or High to Severe) even if other categories are modest.
  - In particular, self-harm categories are tightly coupled to **crisis-tier logic** (see Section 8).

**3.4 Neutrality & non-political constraints**

- The engine **does not encode political stance**:
  - It does not favor or penalize content based on opinions about policy, ideology, or political actors per se.
- It focuses solely on **harmful expression patterns**, as signaled by moderation categories.
- Where the moderation model flags content as hate/harassment for contentious or reclaimed language, the scoring logic errs on the side of **caution and transparency** but allows for tuning based on user feedback over time.

---

### 4. Score Calculation

**4.1 Single-blob input (no segmentation)**

- MVP1 treats the **entire pasted text as one unit**:
  - No per-comment separation.
  - No structure assumptions (users might paste a post, a selection of comments, or both).
- OpenAI Moderation returns aggregate categories and scores for that blob; the scoring engine operates on those aggregates only.

**4.2 0–100 internal score**

Conceptually:

- For each category, a **weighted contribution** is computed:
  - `weighted_score(category) = weight(category) * category_scores[category]`
- The overall raw score is something like:
  - `raw_score = clamp( sum(weighted_scores), 0.0, max_raw )`
- The internal 0–100 score is then:
  - `hate_score = 100 * raw_score / max_possible_raw`  
  (with `max_possible_raw` chosen so that typical harmful content maps into the upper bands without saturating too easily).

**4.3 Deterministic function**

Given the same:

- moderation `categories`,
- `category_scores`,
- and `scoring_version`,

the scoring engine must always produce the **same**:

- `hate_score` (within a small numeric tolerance),
- `severity_band`,
- `crisis_tier` (boolean),
- `top_categories`.

No randomness, no model-generated text inside the scoring computation itself.

---

### 5. Severity Band Mapping

The 0–100 score is mapped to four bands:

- **Low**: 0–20
- **Moderate**: >20–40
- **High**: >40–70
- **Severe**: >70–100

(Exact numeric boundaries can be tuned, but this is the initial intent.)

**Threshold rationale:**

- **Low (0–20)**:
  - Little to no hate/harassment signal.
  - May include mild disagreement or debate without clear targeting or threats.
- **Moderate (>20–40)**:
  - Noticeable presence of negative or potentially hurtful language but not dominant or extreme.
  - Users may still benefit from a “heads-up” and gentle coping tips.
- **High (>40–70)**:
  - Strong presence of insults, targeting, or hostile tone.
  - Content may feel unsafe or exhausting to read; the tool strongly encourages protective actions.
- **Severe (>70–100)**:
  - Very strong hate/harassment signal and/or override conditions (self-harm/violence).
  - Emotional risk is high; crisis resources may be prominently surfaced.

**Overrides (qualitative band bumps):**

- Certain categories (e.g., self-harm, strong threats) can **bump the band up one level** even if the numeric score is borderline, to avoid underestimating critical-risk scenarios.

---

### 6. Plain-Language Summary Generation (Rule-Based)

The scoring engine (or a closely related layer) produces a **short, rule-based summary** for `/analyze` responses.

Characteristics:

- **No LLM generation in MVP1** — to keep behavior deterministic, safe, and cheap.
- Summaries are selected from **pre-written templates**, based on:

  - `severity_band`
  - `top_categories` (identity-based vs general harassment vs other)
  - presence of override categories (violence, self-harm)

Examples (conceptual):

- **High + identity-based:**
  - “Several parts of this text target identity (such as race, nationality, or religion) and may feel hostile or unsafe to read.”
- **Moderate + general harassment:**
  - “There are some comments that may feel rude or dismissive, mixed with more neutral or supportive messages.”
- **Severe + self-harm override:**
  - “This content includes mentions of self-harm or very serious distress. It may be important to seek support before reading more.”

Summaries remain **neutral and validating**, avoiding language that labels individuals as “bad” or “criminal.”

---

### 7. Top-Category Extraction

From `category_scores`, the scoring engine derives a list of **top contributing categories**:

- Filter categories to a **whitelist of user-facing labels**, e.g.:

  - `"identity-based insults"`
  - `"harassment/abuse"`
  - `"threatening language"`
  - `"self-harm / crisis signals"`
  - `"violence"`

- Map OpenAI category names → these labels via a static mapping table.
- Select top N (e.g., up to 3) based on score, above a minimum threshold.

Purpose:

- Provide a concise explanation of *what kind of harm* is most present.
- Drive **support content selection** (e.g., certain tips only shown for identity-based hate).

---

### 8. Crisis-Tier Logic

Crisis-tier logic is triggered when moderation scores for **self-harm** and/or **severe violence** categories exceed high thresholds.

Conditions (conceptual):

- If any `self-harm` category score ≥ high threshold (e.g., `>= 0.7`):
  - Force **band ≥ Severe** (or at least ≥ High if overriding from lower bands).
  - Set **`crisis_tier = true`** in the engine's output object. This flag is passed through unchanged by `/analyze` as a **top-level, always-present response field** (not nested under any debug/optional block), so the frontend and Support Content Engine both have one authoritative signal to key off of.
  - Ensure that the Support Content Engine returns **crisis resources** (Canada-specific 988/Kids Help Phone, or the international `findahelpline.com` fallback depending on the request's `region` field) prominently.
- If strong `violence/threatening` scores occur without self-harm:
  - At minimum, bump band if it would otherwise be **Low**, and add clear language around safety concerns.
  - `crisis_tier` remains `false` in this case unless self-harm signals are also present — it is reserved specifically for self-harm/crisis-level distress, so the frontend can distinguish "Severe due to hostility" from "Severe/crisis due to self-harm signal."

Crisis-tier logic is **conservative**, leaning toward **over-showing** resources in ambiguous self-harm contexts to avoid under-supporting users in distress.

---

### 9. Versioning Strategy (scoring_v1)

- Version is represented by a simple identifier, e.g., `"scoring_v1"`.
- Every `/analyze` response includes `scoring_version` as a **top-level field** (not gated behind any debug/optional block), since it directly supports the "How we calculated this" transparency feature.
- `moderation_model` is tracked internally and included in the API response's `debug` block (present in non-production environments); it is not required to be user-facing, since `scoring_version` alone is sufficient for transparency purposes.
- Future changes to thresholds, weights, or band mapping result in:

  - A **new scoring version** (e.g., `"scoring_v2"`).
  - This allows comparisons and audits between versions.

During MVP1:

- Only `scoring_v1` is used.
- Any significant tuning changes should bump the version and be documented (even if endpoint paths do not change).

---

### 10. Testing Strategy

Testing focuses on **determinism, robustness, and ethical behavior**.

**10.1 Unit tests**

- Given fixed mock moderation inputs, ensure:

  - Scores and bands match expected outputs.
  - Overrides (e.g., self-harm) behave correctly.
  - Top categories list is stable and ordered as expected.

**10.2 Edge cases**

- Very low scores across all categories (score near 0).
- Multiple high-scoring categories (e.g., identity hate + threats).
- High self-harm score with otherwise low hate/harassment.
- Inputs that are mostly supportive with one or two harmful lines (ensuring score doesn’t saturate to 100).
- Inputs with ambiguous or reclaimed language (manually curated examples).

**10.3 False positives/negatives (qualitative test set)**

- Create a small, curated corpus of sample texts:

  - Clearly benign.
  - Clearly harmful (including identity-based slurs).
  - Mixed threads.
  - Ambiguous sarcasm.

- Run moderation + scoring and manually review:

  - Cases where score seems too low (false negatives).
  - Cases where score seems too high (false positives).
  - Adjust weights/thresholds cautiously, then re-run.

**10.4 Regression tests**

- Once `scoring_v1` is finalized, preserve a **frozen test set** of moderation inputs and expected outputs to prevent accidental changes.

---

### 11. Limitations & Future Improvements

Known limitations for MVP1:

- **Single-blob input**:
  - No per-comment granularity; cannot say which specific quote is most harmful.
- **Model bias and language coverage**:
  - Dependent on OpenAI Moderation’s accuracy and biases, especially for non-English/French content, slang, and reclaimed terms.
- **Context blindness**:
  - No conversation/thread structure; cannot fully understand sarcasm, in-group language, or power dynamics.

Future improvements (beyond MVP1):

- **Per-comment segmentation**:
  - Split pasted text into lines/comments and score each, then aggregate while still respecting statelessness and privacy.
- **Language-aware tuning**:
  - Adjust thresholds per language/dialect based on feedback/validation data.
- **Personalization (opt-in)**:
  - Allow users to tune sensitivity slightly (e.g., “I want to be warned earlier”).
- **Ensemble or custom models**:
  - Add HuggingFace or custom classifiers to complement/moderate OpenAI outputs.

---

### 12. Safety & Ethical Considerations

- **Non-legal framing**:
  - Never label content as “illegal,” “hate crime,” or “criminal.”
  - Always describe results as **“potentially harmful / emotionally risky”**, not as legal judgments.
- **Victim-centered**:
  - Scoring and summaries are written from the perspective of **supporting the reader**, not judging the speaker.
- **Avoiding deterministic labels on people**:
  - The engine only says that **content** appears harmful, not that any person is “a hater.”
- **Transparency about limitations**:
  - Summaries and UI should reference that this is an AI-based estimate and can make mistakes.
- **Psychological safety**:
  - High/Severe bands always paired with self-compassion framing and actionable coping suggestions.
  - Crisis-tier outputs always include clear crisis resources, and copy that encourages reaching out to human support.
- **Feedback-driven refinement**:
  - The engine is explicitly designed to be updated based on user feedback (especially from marginalized groups directly affected by hate), via new scoring versions rather than ad hoc tweaks.

This document defines the conceptual behavior and constraints of `scoring_v1` for MVP1 of Comment Climate Check and is intended to live alongside the backend API and MVP blueprint documents as the source of truth for the scoring subsystem.

---

### Revision Note

Updated per `MVP1-ALIGNMENT-REVIEW.md`: clarified that `crisis_tier` is an explicit, top-level output field (not just an internal marker), corrected the versioning claim so it no longer contradicts the Backend doc's debug-gating of `moderation_model`, and noted that crisis resource region selection (Canada-specific vs. international) happens downstream in the Support Content Engine using the request's `region` field.

