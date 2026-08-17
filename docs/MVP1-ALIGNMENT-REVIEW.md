# MVP1 Alignment Review — Backend, Scoring, Frontend

**Reviewed documents:**
- `MVP-BLUEPRINT.md` (master scope document)
- `BACKEND_API_PLANNING.md`
- `SCORING_ENGINE_DESIGN.md`
- `FRONTEND_MVP_STRUCTURE.md`

**Review type:** Cross-document alignment, technical consistency, feasibility, and safety review — no code, no rewrites, no scope expansion.

---

## 1. Summary

The three implementation documents (Backend, Scoring, Frontend) are **strongly aligned** with the locked `MVP-BLUEPRINT.md` on the things that matter most for this product: paste-only input with zero scraping/URL-fetching/Meta API calls, victim-focused and non-legal framing, banded (not raw-number-first) score display, crisis-tier escalation, PWA-first web-only delivery, and a low-cost Railway/Render + Vercel/Netlify deployment path.

No scope creep, political framing, or platform-policy violations were found. The architecture is buildable by a solo founder with AI coding support, and cost assumptions are realistic.

However, the review surfaced **7 concrete mismatches/gaps** — mostly places where a locked principle (e.g., "self-attestation," "no long-term retention of identifying context," "explain how this works") isn't fully carried through into an implementable detail in the downstream docs. None of these require architectural changes; all are small, targeted clarifications.

**Overall verdict:** Conditionally ready to build — see Section 4 (Final Verdict) for the specific fixes recommended before implementation starts.

---

## 2. Alignment Check (Per Document)

### 2.1 `BACKEND_API_PLANNING.md` vs Blueprint

- ✅ Paste-only input, no fetching/scraping/Meta calls — confirmed absent throughout.
- ✅ Three endpoints match Blueprint Section 6.1 exactly (`/analyze`, `/feedback`, `/healthz`).
- ✅ No long-term retention of raw pasted text — matches Blueprint Section 2.2 / 6.1, and is actually **stricter** than the Blueprint's minimum bar (Blueprint allows "short TTL or discard immediately"; Backend commits to never persisting raw text to disk at all — a good tightening, not a conflict).
- ✅ Statelessness, no accounts, no sessions — matches Blueprint Section 1 principle 3.
- ⚠️ Persists a user-provided `label` field long-term (Section 6.2, DB schema) — the Blueprint's own PIPEDA mitigation (Section 2.2) only names "score, band, categories, timestamp" as retained data and doesn't account for a free-text label. See Finding #1.
- ⚠️ Self-attestation is described only as a request field; no explicit statement that the API itself rejects `is_self_or_supported: false`. See Finding #2.

### 2.2 `SCORING_ENGINE_DESIGN.md` vs Blueprint

- ✅ Weighting philosophy (identity-based harassment weighted highest, self-harm/violence as overrides) matches Blueprint Section 7 exactly.
- ✅ Single-blob, no per-comment segmentation — matches Blueprint Section 4.2 (explicitly out of scope) and Section 7.
- ✅ Non-legal, non-political, victim-centered language constraints — matches Blueprint Section 0 and Section 1 principle 2.
- ✅ Band thresholds (Low/Moderate/High/Severe) are presented as tunable defaults, consistent with Blueprint's note that "detailed threshold tuning... [is] deferred to a follow-up design pass" — this doc appropriately provides a working starting point without over-claiming finality.
- ⚠️ States "every `/analyze` response includes `scoring_version` and `moderation_model`" (Section 9) — this contradicts the Backend doc, which places both fields inside a `debug` object that is explicitly "present only in non-production / debug modes." See Finding #3.
- ⚠️ Crisis-tier logic assumes a `crisis_tier` result flag ("Mark result as `crisis_tier = true`," Section 8) but the Backend `/analyze` response schema has no corresponding field to carry this flag to the frontend. See Finding #4.

### 2.3 `FRONTEND_MVP_STRUCTURE.md` vs Blueprint

- ✅ Calm tone, banded score as primary display, raw score only on expand — matches Blueprint Section 3.2 precisely.
- ✅ Self-attestation checkbox gating submission — matches Blueprint Section 5 UX flow.
- ✅ PWA-first, web-only, mobile-first — matches Blueprint Sections 4.1(#1, #10) and 6.1.
- ✅ English + French only, with fallback rules — matches Blueprint Section 4.1(#7).
- ⚠️ Drops the **"How we calculated this" transparency link**, which is an explicit, named element of the Blueprint's locked UX flow (Section 5, item 4). It is not present anywhere in the Frontend doc's page structure or component list. See Finding #5.
- ⚠️ PWA install prompt is described as appearing "after a successful analysis" without limiting this to the *first* successful analysis, whereas the Blueprint specifies "surfaced non-intrusively after a successful **first** analysis" (Section 5, item 5). Low-severity wording gap. See Finding #6.

### 2.4 Cross-document technical consistency

- ✅ `/analyze` request/response field names are consistent across Backend, Scoring, and Frontend docs (`pasted_text`, `label`, `locale`, `attestation`, `hate_score`, `severity_band`, `top_categories`, `support_content`).
- ✅ Scoring engine's input spec (`categories`, `category_scores`, `model`) matches what the Backend's Moderation Adapter promises to output — with one minor naming inconsistency. See Finding #7.
- ✅ Support Content Engine's inputs/outputs (band, categories, locale → title/paragraphs/actions/crisis resources) are described identically in Backend Section 9 and reflected correctly in Frontend's `SupportContentBlock` component.
- ✅ Cost figures reconcile: Backend's backend-only estimate (~$5–25/mo) + Frontend's $0 hosting + domain (~$1/mo) lands inside the Blueprint's overall ~$10–30/mo envelope.

---

## 3. Mismatch / Risk Findings

| # | Finding | Documents Involved | Severity | Type |
|---|---|---|---|---|
| 1 | `label` (free-text, user-provided) is persisted long-term in the `analyses` table, but it isn't accounted for in the Blueprint's PIPEDA mitigation, which only lists score/band/categories/timestamp as retained. A user could type something identifying into this field (e.g., naming a specific person or situation). | Blueprint §2.2, Backend §6.2/§10 | Medium | Privacy/legal gap |
| 2 | The self-attestation checkbox is only enforced client-side. The Backend doc never states that `/analyze` must reject requests where `attestation.is_self_or_supported` is `false` (or missing). As written, the ethical gate is cosmetic for anyone calling the API directly. | Blueprint §3.2, Backend §3.1 | Medium | Ethical/safety gap |
| 3 | Scoring doc says `scoring_version`/`moderation_model` are in **every** response; Backend doc puts them inside `debug`, which only appears in non-production. In production, per the current Backend schema, these fields would be missing — contradicting the Scoring doc and weakening the transparency goal ("How we calculated this"). | Scoring §9, Backend §3.1 | Medium | Schema contradiction |
| 4 | Scoring doc's crisis-tier logic produces a `crisis_tier = true` flag, but the Backend `/analyze` response schema has no field to carry it. Frontend has no way to distinguish "Severe due to general hate" from "Severe/crisis due to self-harm signal" except by inspecting `crisis_resources` non-emptiness, which is workable but undocumented as the intended mechanism. | Scoring §8, Backend §3.1 | Medium | Missing schema field |
| 5 | The Blueprint's locked UX flow explicitly includes a "How we calculated this" transparency link on the Results screen. This element is absent from the Frontend doc's page structure and component list entirely. | Blueprint §5, Frontend §2.3 | Medium | Dropped requirement |
| 6 | PWA install prompt timing: Blueprint says "after a successful **first** analysis"; Frontend says "after a successful analysis" (unqualified), only loosely softened by "not repeatedly nagging." Risk of prompting on every session rather than once. | Blueprint §5, Frontend §2.5 | Low | Wording drift |
| 7 | Naming inconsistency: Backend's Moderation Adapter is specified to return a field called `model`, while the persisted/response field elsewhere is `moderation_model`. Purely a naming/mapping detail, but worth pinning down before implementation to avoid confusion. | Backend §7.1 vs §6.2/§10 | Low | Naming inconsistency |
| 8 | Crisis resources (988, Kids Help Phone) are Canada-specific, but the Blueprint's jurisdiction scope is "Canada-first baseline, **globally accessible**." No document defines how the system would decide a non-Canadian user should see `findahelpline.com` instead of the Canada-specific numbers — `locale` as currently defined is a **language** signal (en/fr), not a **country/region** signal, so there's no actual mechanism to make this choice. | Blueprint §11 (#9), Backend §9, Scoring §8 | Medium | Missing safety-critical logic |
| 9 | Several small implementation-blocking details are undefined: (a) exact max pasted-text length, (b) whether `GET /healthz` calls OpenAI live on every hit (cost/latency risk) or caches status, (c) CORS configuration between the Vercel/Netlify frontend origin and the Railway/Render backend origin — needed since they're different domains and isn't mentioned anywhere. | Backend §7.3, §11 | Low–Medium | Missing implementation detail |

**No findings related to:** scope creep, scraping/URL-fetching/Meta API reintroduction, political framing, legal overreach, or PWA-strategy inconsistency — all clean across all four documents.

---

## 4. Enhancement Recommendations (MVP-Safe Only)

These strengthen clarity, safety, or simplicity without adding scope:

1. **Treat `label` like `pasted_text` for retention purposes** — either drop it from long-term storage (keep it in-memory/display-only for the current session) or explicitly document a short max length and a rule discouraging identifying content in the UI helper text (e.g., "Avoid including names in your note"). Simple, closes Finding #1 without removing the feature.
2. **Add explicit server-side attestation enforcement** to the `/analyze` contract: reject with `400` if `attestation.is_self_or_supported` is not exactly `true`. One line of added spec, closes Finding #2, and makes the ethical principle actually enforceable rather than UI-only.
3. **Promote `scoring_version` to a top-level, always-present field** in the `/analyze` response (outside `debug`), since it directly supports the "transparency" principle and the planned "How we calculated this" link. Keep `raw_categories` and full `moderation_model` detail inside `debug` if you want to limit exposure of internals. Closes Finding #3.
4. **Add a top-level `crisis_tier: boolean` field** to the `/analyze` response so the frontend has an explicit, documented signal to trigger the calmer-but-more-prominent crisis UI treatment, rather than inferring it from array non-emptiness. Closes Finding #4.
5. **Add the "How we calculated this" link/section back into the Frontend doc's Results page and component list** (e.g., a small `ScoreExplanationLink` or fold it into the existing `ScoreDetails` component), pointing to `scoring_version` + `top_categories` for a plain-language explanation. Closes Finding #5.
6. **Clarify PWA prompt timing as "first successful analysis only, then remember dismissal via local storage"** to match the Blueprint's intent precisely. Closes Finding #6.
7. **Standardize on `moderation_model` as the field name everywhere**, including inside the adapter's return value, so there's one canonical name from adapter → scoring → API → DB. Closes Finding #7.
8. **Add a lightweight, privacy-preserving locale/region hint** (e.g., a simple "Are you located in Canada?" optional toggle, or browser-reported language/region without IP tracking) specifically to drive crisis-resource selection — this is a safety-critical decision, not a nice-to-have, and doesn't require any account system or tracking to implement. Closes Finding #8.
9. **Pin down three small implementation constants before coding starts:** a specific max character limit for `pasted_text` (e.g., 5,000 characters), a caching strategy for the `moderation_up` health check (e.g., cache last successful ping for 60s rather than calling OpenAI on every `/healthz` hit), and explicit CORS allow-list configuration for the frontend's deployed origin(s). Closes Finding #9.

None of these recommendations touch scraping, URL fetching, platform APIs, or add features beyond MVP1 — they are all refinements to already-locked scope.

---

## 5. Final Verdict

**Status: Ready to Build**

The overall architecture, ethical framing, and technical approach across all four documents were sound and internally consistent on the big decisions from the start; nothing found in this review required rethinking the approach. All 9 findings were small, targeted clarifications, and all have now been resolved directly in the source documents (see Section 6).

## 6. Fixes Applied

At the user's request, all recommended fixes from Section 4 were applied directly to the four source documents:

- **`MVP-BLUEPRINT.md`**: PIPEDA mitigation row now explicitly covers the `label` field; added the optional, non-tracking region signal for crisis-resource selection to the mental health support module description and the locked decisions table.
- **`BACKEND_API_PLANNING.md`**: added optional `region` request field; added server-side rejection of `attestation.is_self_or_supported !== true`; promoted `crisis_tier` and `scoring_version` to always-present top-level response fields; standardized the moderation adapter's output field name to `moderation_model`; added the 5,000-character `pasted_text` limit; added `/healthz` caching guidance and CORS configuration requirements; updated the DB schema (`region`, `crisis_tier` columns, capped `label` length).
- **`SCORING_ENGINE_DESIGN.md`**: clarified `crisis_tier` as an explicit, top-level, always-present output field; corrected the versioning section so it no longer contradicts the Backend doc's debug-gating of `moderation_model`; clarified that region-based crisis-resource selection happens downstream in the Support Content Engine.
- **`FRONTEND_MVP_STRUCTURE.md`**: restored the "How we calculated this" transparency element inside `ScoreDetails`; added an optional `RegionToggle` component and request field; added `crisis_tier`-aware rendering in the Results header; tightened the PWA install prompt to first-analysis-only with remembered dismissal; reflected the 5,000-character limit and server-enforced attestation.

Each edited document now also carries a short "Revision Note" at the bottom referencing this review, so the change history stays traceable without needing a separate changelog file.
