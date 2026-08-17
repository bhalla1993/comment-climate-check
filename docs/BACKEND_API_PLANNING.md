## BACKEND_API_PLANNING.md – Comment Climate Check (MVP1)

### 1. Purpose & Guiding Principles

**Purpose**

Define the backend API design for MVP1 of **Comment Climate Check**, a web-only, paste-only tool that:

- Accepts user-pasted social content (post text and/or comments).
- Estimates the **emotional risk / hate impact** of that content.
- Returns a **Hate/Impact Score** band plus supportive mental-health-oriented content.
- Operates with **strong privacy**, **no integrations with Meta APIs**, and **minimal persistent data**.

**Guiding principles**

- **Victim-focused**: Support people experiencing or at risk of online hate; never expose or shame commenters.
- **No legal claims**: The API never classifies “hate crimes” or anything legal/forensic.
- **Paste-only**: MVP1 **never** fetches from or scrapes any third-party platforms. All analyzed content is pasted by the user.
- **Stateless & minimal**: Each request is independent. Persist only non-identifying aggregate data needed for learning and feedback.
- **Privacy by design**: No long-term retention of raw pasted text. Persistent storage is limited to score, band, categories, locale, timestamps, and feedback.
- **Transparent & safe**: Clear disclaimers in responses; banded scores; crisis resources for severe/self-harm signals.
- **Simple to operate**: Designed for low-cost deployment on Railway/Render with minimal moving parts.

---

### 2. API Surface Definition (MVP1 Only)

MVP1 exposes exactly three endpoints:

- **`POST /analyze`**
  - Core analysis endpoint.
  - Accepts pasted content and returns hate/impact assessment and support content.

- **`POST /feedback`**
  - Collects user feedback on a prior analysis result (helpful / not helpful, optional comment).

- **`GET /healthz`**
  - Lightweight health check for liveness/readiness.

All endpoints are unauthenticated in MVP1 (no user accounts), but guarded with basic **per-IP rate limiting** at the infrastructure or middleware layer (to be implemented later).

---

### 3. Request/Response Schemas (JSON Examples)

#### 3.1 `POST /analyze`

**Request**

- Content type: `application/json`
- Fields:
  - `pasted_text` (string, required): The text to analyze (post and/or comments).
  - `label` (string, optional, max 200 characters): User’s own label for context (e.g., `"Instagram post about immigration"`). UI should discourage naming specific people since this field is retained long-term.
  - `locale` (string, optional, ISO 639-1, e.g., `"en"`, `"fr"`): User’s preferred language for support content and messages.
  - `region` (string, optional, enum: `"ca" | "other"`): A non-tracking, user-declared region signal used **only** to select appropriate crisis resources (Canada-specific vs. international fallback). Not used for analytics, not linked to IP or any identifier.
  - `attestation` (object, required):
    - `is_self_or_supported` (boolean, required): User confirms `true` for “my post or someone I’m supporting”. **The API must reject the request if this is not exactly `true`** (see Section 7.3) — this is a server-enforced ethical gate, not just a UI convention.

**Example request**

```json
{
  "pasted_text": "Post: I shared my story.\nComments:\n- Go back to your country.\n- You're so brave, thank you for sharing.\n- People like you ruin this place.",
  "label": "Instagram post about my immigration story",
  "locale": "en",
  "region": "ca",
  "attestation": {
    "is_self_or_supported": true
  }
}
```

**Response**

- Fields:
  - `analysis_id` (string, UUID): Server-generated ID used for feedback and debugging.
  - `hate_score` (number, 0–100): Internal numeric score (may be hidden in UI but returned for transparency).
  - `severity_band` (string enum): `"low" | "moderate" | "high" | "severe"`.
  - `crisis_tier` (boolean): `true` if the Scoring Engine's crisis-tier override was triggered (e.g., high-confidence self-harm signal). Always present, top-level, so the frontend has an explicit, documented signal to render crisis-specific UI treatment rather than inferring it from `crisis_resources` being non-empty.
  - `summary_text` (string): Plain-language explanation of the result.
  - `top_categories` (array of strings): Human-readable category labels (e.g., `"identity-based insults"`, `"harassment/threats"`).
  - `scoring_version` (string): e.g., `"scoring_v1"`. **Always present at the top level** (not gated behind debug) so it can power the "How we calculated this" transparency link in the UI.
  - `locale` (string): Locale actually used to generate support content.
  - `support_content` (object):
    - `title` (string)
    - `body_paragraphs` (array of strings)
    - `suggested_actions` (array of strings)
    - `crisis_resources` (array of objects; may be empty)
      - `name` (string)
      - `description` (string)
      - `contact` (string) – phone, URL, or short instruction
  - `debug` (object, optional, present only in non-production / debug modes):
    - `moderation_model` (string) – e.g., `"omni-moderation-latest"`. Kept out of the production response to limit exposure of internal implementation details; `scoring_version` alone is sufficient for user-facing transparency.
    - `raw_categories` (object) – direct moderation categories and scores.

**Example response**

```json
{
  "analysis_id": "f54c6831-4d39-4d1e-8b3f-f9b97a5f6b7d",
  "hate_score": 72.5,
  "severity_band": "high",
  "crisis_tier": false,
  "summary_text": "Several comments target your identity and may feel hostile, even though some replies are supportive.",
  "top_categories": [
    "identity-based insults",
    "harassment/abuse"
  ],
  "scoring_version": "scoring_v1",
  "locale": "en",
  "support_content": {
    "title": "This thread may feel heavy. Your feelings are valid.",
    "body_paragraphs": [
      "It makes sense if comments like these feel exhausting or unsafe to read.",
      "You are allowed to step away from the comment section and protect your energy."
    ],
    "suggested_actions": [
      "Consider muting or hiding replies that feel especially harmful.",
      "Talk to a trusted friend about how this thread is making you feel.",
      "If this is overwhelming, take a break from checking notifications."
    ],
    "crisis_resources": [
      {
        "name": "988 Suicide Crisis Helpline (Canada)",
        "description": "Free, confidential support if you’re thinking about self-harm or feel in crisis.",
        "contact": "Call or text 988"
      }
    ]
  },
  "debug": {
    "moderation_model": "omni-moderation-latest"
  }
}
```

---

#### 3.2 `POST /feedback`

**Request**

- Content type: `application/json`
- Fields:
  - `analysis_id` (string, required): ID from `/analyze`.
  - `helpful` (boolean, required): Whether the result felt helpful/accurate.
  - `comment` (string, optional): Free-text feedback from the user (kept short in UI).

**Example request**

```json
{
  "analysis_id": "f54c6831-4d39-4d1e-8b3f-f9b97a5f6b7d",
  "helpful": false,
  "comment": "The score felt too low – comments were harsher than that."
}
```

**Response**

- Simple acknowledgment.

```json
{
  "status": "ok"
}
```

---

#### 3.3 `GET /healthz`

**Request**

- No body.

**Response example**

```json
{
  "status": "ok",
  "uptime_seconds": 12345,
  "version": "backend-1.0.0",
  "moderation_up": true
}
```

---

### 4. Data Flow Diagrams (ASCII)

#### 4.1 `/analyze` happy path

```text
[User Browser]
    |
    | 1. POST /analyze { pasted_text, ... }
    v
[FastAPI /analyze handler]
    |
    | 2. Validate request (attestation must be true, length <= 5,000 chars, etc.)
    v
[Moderation Adapter]
    |
    | 3. Call OpenAI Moderation (pasted_text)
    v
[Moderation Result]
    |
    | 4. Pass to Scoring Engine (scoring_v1)
    v
[Hate Score + Band + Top Categories]
    |
    | 5. Pass to Support Content Engine
    v
[Support Block (localized)]
    |
    | 6. Persist minimal analysis record
    v
[Database: analyses table]
    |
    | 7. Return response JSON
    v
[User Browser]
```

#### 4.2 `/feedback` flow

```text
[User Browser]
    |
    | 1. POST /feedback { analysis_id, helpful, comment? }
    v
[FastAPI /feedback handler]
    |
    | 2. Validate and record feedback
    v
[Database: feedback table]
    |
    | 3. Return { status: "ok" }
    v
[User Browser]
```

---

### 5. Statelessness Rules

- **No sessions.** The API does not maintain per-user sessions, cookies, or server-side session state.
- **Each request is independent.**
  - `/analyze` does not depend on any prior request besides what is in its body.
  - `/feedback` depends only on the `analysis_id` returned from `/analyze`.
- **No user accounts in MVP1.**
  - No passwords, OAuth, or JWT-based identity.
- **Stateful components are limited to:**
  - Database rows for:
    - `analyses` (minimal non-identifying fields, see Section 10).
    - `feedback`.
  - Optional short-lived in-memory cache (e.g., by `analysis_id`) for debugging, not required for correctness.
- **Idempotence:**
  - `/analyze` is **not** strictly idempotent (repeated calls for same pasted text create new analysis IDs), but for the same input and model version, results should be very similar.
  - `/feedback` is idempotent per `(analysis_id)` only if enforced; MVP1 may allow multiple feedback entries per `analysis_id` (low risk).

---

### 6. Logging & Privacy Rules

#### 6.1 No long-term retention of raw pasted text

- Raw `pasted_text` from `/analyze`:
  - May be held **in memory** for:
    - Validation.
    - Single call to the Moderation API.
  - Is **not written to disk** or stored in the database as a long-term record.
  - If temporarily logged (e.g., in debug builds), logs must not be shipped to persistent log stores in production.

#### 6.2 Persistent storage allowed (MVP1)

For each analysis, only the following may be stored long-term:

- `analysis_id` (UUID)
- `created_at` (timestamp)
- `locale` (if provided/detected)
- `region` (optional; `"ca" | "other"`, non-identifying, used only for crisis-resource selection)
- `label` (optional; user-provided short text, capped at 200 characters)
- `hate_score` (numeric, 0–100)
- `severity_band` (enum)
- `crisis_tier` (boolean)
- `top_categories` (JSON/array of strings)
- `moderation_model` identifier (e.g., `"omni-moderation-latest"`)
- `scoring_version` (e.g., `"scoring_v1"`)

For feedback:

- `feedback_id` (UUID)
- `analysis_id`
- `helpful` boolean
- `comment` (short free text; may contain personal info, so must be handled carefully)
- `created_at`

#### 6.3 Logging policy

- **Access logs**:
  - May store minimal metadata (timestamp, endpoint, response code, approximate latency).
  - IP addresses should be truncated or hashed if retained at all.
- **Error logs**:
  - Should avoid including raw `pasted_text` in production.
  - Can include high-level error context (e.g., “Moderation API timeout”, “Validation failed: text too long”).

---

### 7. Moderation Adapter Design

The **Moderation Adapter** is a small, testable component that abstracts interaction with the OpenAI Moderation API.

#### 7.1 Responsibilities

- Accept raw `pasted_text` and optional `locale`.
- Call OpenAI’s moderation endpoint (e.g., `omni-moderation-latest`).
- Return a normalized structure:
  - `categories` (map of category name → boolean flag).
  - `category_scores` (map of category name → float score).
  - `moderation_model` identifier used (standardized name, used consistently through scoring, API response `debug`, and the database column — avoids the adapter returning a differently-named `model` field that has to be renamed downstream).
- Handle error cases and timeouts gracefully.

#### 7.2 API usage (conceptual)

- Model: `omni-moderation-latest`.
- Endpoint: `/v1/moderations` (or equivalent per current OpenAI docs).
- Input: the full pasted text as a single string (no segmentation in MVP1).

#### 7.3 Error handling

- **Network/timeout errors**:
  - Return an internal error code to the caller (`/analyze` handler).
  - `/analyze` should respond with a `5xx` error and a safe, human-readable message, **without** exposing internal details.
- **Moderation API errors** (e.g., invalid API key, rate limiting):
  - Log anonymized error details (no user text).
  - Surface as generic server error to the client.
- **Validation errors** (input too large):
  - `/analyze` can pre-validate and reject with `4xx` (`413 Payload Too Large` or `400` with message) without calling the adapter.
  - `pasted_text` has a maximum length of **5,000 characters** for MVP1. Requests exceeding this are rejected with `413` and a clear message before any moderation call is made (saves cost and avoids unbounded processing time).
- **Attestation errors**:
  - If `attestation.is_self_or_supported` is missing or not exactly `true`, `/analyze` returns `400` with a clear message (e.g., "Please confirm this is your post or someone you're supporting before continuing.") without calling the Moderation Adapter. This enforces the self-attestation ethical gate at the API level, not just in the UI.

#### 7.4 Multilingual considerations

- The adapter does not enforce any language assumption.
- The `locale` hint may be forwarded to down-stream logic (scoring/support), but the moderation model itself handles multi-language.
- Known limitations:
  - Some languages/dialects may exhibit lower accuracy.
  - MVP1 UI copy will clearly state that English/French are the primary supported languages.

---

### 8. Scoring Engine Integration Points

- The Scoring Engine is a pure function that consumes the **normalized moderation result** and returns:
  - `hate_score` (0–100).
  - `severity_band` (`low`, `moderate`, `high`, `severe`).
  - `crisis_tier` (boolean) — reserved for self-harm/crisis-level distress; passed through unchanged to the top-level `/analyze` response.
  - `top_categories` (array of user-friendly labels).
  - `scoring_version` (e.g., `"scoring_v1"`).

Integration with `/analyze`:

1. `/analyze` handler receives moderation result from the adapter.
2. It passes:
   - `categories`
   - `category_scores`
   - (Optionally) metadata like `token_count` if useful later.
3. Scoring Engine returns its output object, which is:
   - Persisted in the `analyses` table (minus raw moderation categories if not needed).
   - Passed to the Support Content Engine.

Scoring logic is **versioned** and must be deterministic given the same moderation result.

---

### 9. Support Content Engine Integration Points

The Support Content Engine maps technical results to human support content.

Inputs:

- `severity_band`
- `top_categories`
- `locale`
- `region` (optional, `"ca" | "other"`): used **only** to select between Canada-specific crisis resources (988, Kids Help Phone) and the international fallback (`findahelpline.com`) when `crisis_tier` is true or the band is Severe. If `region` is not provided, default to the international fallback rather than assuming Canada.

Outputs:

- `support_content` object as defined in `/analyze` response:
  - `title`
  - `body_paragraphs`
  - `suggested_actions`
  - `crisis_resources`

Integration with `/analyze`:

1. After scoring, `/analyze` calls Support Content Engine with band, categories, and preferred locale.
2. If localized content is unavailable for the requested locale, fallback language rules apply (e.g., `fr` → `en`).
3. The returned support block is merged into the final `/analyze` response.

Implementation for MVP1 is static/template-based, not AI-generated.

---

### 10. Database Schema (MVP1 Minimal)

Conceptual schema (relational):

**Table: `analyses`**

- `id` (UUID, PK) – `analysis_id`
- `created_at` (TIMESTAMP WITH TIME ZONE, default now)
- `locale` (VARCHAR, nullable)
- `region` (VARCHAR, nullable) – `"ca" | "other"`, non-identifying
- `label` (VARCHAR(200), nullable, short) – length-capped at the API layer; UI guidance discourages naming specific people
- `hate_score` (NUMERIC or FLOAT)
- `severity_band` (VARCHAR) – `low`, `moderate`, `high`, `severe`
- `crisis_tier` (BOOLEAN, default false)
- `top_categories` (JSONB or TEXT) – array of strings
- `moderation_model` (VARCHAR) – e.g., `"omni-moderation-latest"`
- `scoring_version` (VARCHAR) – e.g., `"scoring_v1"`

**No raw `pasted_text` column**.

**Table: `feedback`**

- `id` (UUID, PK)
- `analysis_id` (UUID, FK → `analyses.id`)
- `created_at` (TIMESTAMP WITH TIME ZONE, default now)
- `helpful` (BOOLEAN)
- `comment` (TEXT, nullable; short free text)

Indexes:

- `analyses_created_at_idx` on (`created_at`) for simple time-based queries.
- `feedback_analysis_id_idx` on (`analysis_id`).

---

### 11. Deployment Plan (Railway/Render)

**Backend (FastAPI)**

- Host on Railway or Render as a single service:
  - Python environment with FastAPI + Uvicorn.
  - Environment variables:
    - `OPENAI_API_KEY`
    - `DATABASE_URL`
    - `ENVIRONMENT` (`dev` / `staging` / `prod`)
    - `RELEASE_VERSION` (for `/healthz`).
- Single small instance (e.g., 512MB–1GB RAM) is sufficient for MVP1.

**Database**

- Managed Postgres instance hosted in the same region as the backend service to minimize latency.
- Use the smallest tier with at-rest encryption.

**Frontend**

- Vite + React app hosted on Vercel or Netlify (separate from this backend plan).
- Frontend configured with a single `API_BASE_URL` env var pointing to the FastAPI service.

**Networking & security**

- Backend exposed over HTTPS (Railway/Render-managed TLS).
- Basic rate limiting at the edge (provided by platform or via a simple middleware).
- **CORS**: the frontend (Vercel/Netlify origin) and backend (Railway/Render origin) are different domains, so the backend must explicitly allow-list the deployed frontend origin(s) (production + any preview/staging URLs) for cross-origin requests. This must be configured before the frontend can call the API from a browser.
- **`/healthz` cost/latency control**: rather than calling the OpenAI Moderation API on every health check (which could be hit frequently by uptime monitors or load balancers), cache the last successful moderation connectivity check result for a short interval (e.g., 60 seconds) and serve `moderation_up` from that cache.

---

### 12. Cost Expectations (Backend-Only Portion)

Approximate monthly cost for backend + DB (excluding domain and frontend):

- Railway/Render application:
  - Free tier to start; expect **$5–15/month** once usage grows beyond free.
- Postgres (managed small instance):
  - Often free or **$0–10/month** for small footprints.
- OpenAI Moderation:
  - **$0** – Moderation endpoint is currently free and does not count towards usage limits.

Total backend-side expected cost: **~$5–25/month** at MVP scale.

---

### 13. Risks & Mitigations (Backend-Specific)

| Risk | Description | Mitigation |
|---|---|---|
| Moderation API downtime | OpenAI Moderation unavailable or slow | Timeouts, clear 5xx response; show user-friendly error; consider simple exponential backoff |
| Large inputs | Users paste extremely long text | Enforce max length in `/analyze` (e.g., characters or token count); return 4xx with clear message |
| Logging leaks content | Raw text accidentally logged | Strict logging policy (no raw text in production logs); review logging config before launch |
| Feedback abuse | Users send abusive feedback comments | Treat feedback as unfiltered text; do not display feedback publicly; optionally moderate feedback content if surfaced in dashboards later |
| Latency spikes | Slow moderation calls impact UX | Keep pipeline synchronous but optimize: single call per request, reasonable timeout, and simple processing |

---

### 14. Versioning Strategy (v1 API)

- **Current API version:** `v1` (implicit).
  - Endpoints: `/analyze`, `/feedback`, `/healthz`.
  - Backward-compatible changes within v1:
    - Adding optional fields to responses.
    - Adding optional request fields with reasonable defaults.
    - Internal changes to scoring/logic that do not break the contract (but see below for result versioning).
- **Result/scoring versioning:**
  - Include `scoring_version` as a top-level field in every `/analyze` response; include `moderation_model` inside the `debug` block (non-production only).
  - This allows tracking when logic changes even if endpoint paths stay the same.
- **Future breaking changes:**
  - For incompatible request/response changes, introduce `/v2/analyze`, `/v2/feedback`, etc., while keeping v1 live for a deprecation window.
  - Do not silently change semantics (e.g., drastically different score ranges) under the same API version without updating `scoring_version`.

The goal is to keep **MVP1 simple (no explicit `/v1/` path prefix)** while still having a clear plan to evolve without breaking early adopters.

---

### Revision Note

Updated per `MVP1-ALIGNMENT-REVIEW.md`: promoted `scoring_version` and `crisis_tier` to top-level response fields, added server-side attestation enforcement, added optional `region` field for crisis-resource localization, standardized the moderation adapter's output field name to `moderation_model`, and pinned down max input length, `/healthz` caching, and CORS as explicit implementation requirements.

