# MVP Technical & Product Blueprint
## "Comment Climate Check" — Hate Impact Awareness + Mental Health Support Platform

**Status:** LOCKED v1 (MVP1 scope)
**Owner:** Solo founder/developer, AI-assisted build
**Last updated:** 2026-08-17

> This document is the single source of truth for MVP1. Any new feature idea that isn't already in Section 4.1 should be logged under Section 10 (Roadmap) as MVP2+, not built into MVP1, unless it's a safety or legal fix.

---

## 0. Naming & Positioning

**Working name:** *Comment Climate Check* (placeholder — free to rebrand pre-launch, not a blocker).

**Tagline:** *"Understand the emotional weight of your comments. Get support, not judgment."*

**Positioning rule (non-negotiable):** This is an **AI-estimated emotional-risk signal + supportive companion**. It is explicitly **not**:
- A "hate crime detector" or any legal/criminal classification tool.
- A moderation or enforcement tool acting on behalf of any platform.
- A therapy, diagnostic, or crisis-response service.

---

## 1. Vision & Non-Negotiable Principles

1. Support **targets/victims** of hate — never expose, rank, or shame commenters.
2. **Neutral, non-political, non-legal.** No claims about "hate crime," "illegal," or "criminal."
3. **Zero tracking.** No accounts required for MVP1; no behavioral profiling.
4. **User-initiated only.** Analyze only content the user actively pastes.
5. **Emotional safety first.** Every result pairs a signal with support, never a bare score.
6. **Transparency.** Always disclose "this is an AI estimate, not a legal or clinical judgment."

Any feature that would violate one of these six principles requires explicit re-approval before being built.

---

## 2. Legal & Compliance (Canada-first baseline)

### 2.1 What this product does NOT do
- Does not adjudicate "hate crimes" (Criminal Code of Canada ss. 318–320 is a judicial matter, not an AI score).
- Does not act on behalf of, or interact programmatically with, Meta/Instagram/Facebook infrastructure in any way (see Section 6 — MVP1 is pure paste-only, zero platform API/scraping involvement).
- Does not name, tag, or identify individual commenters in any output.

### 2.2 Key legal risk areas & mitigations
| Area | Risk | Mitigation |
|---|---|---|
| Defamation | Output implies a specific person is "hateful" | Output describes **pasted content**, never people; no usernames surfaced in results |
| PIPEDA (federal) | Pasted text may contain personal information of third parties (commenters) | Do not retain raw pasted text long-term (discard after scoring, never written to disk); store only score, band, categories, timestamp, and the optional user-provided label (length-limited, with UI guidance to avoid naming specific people) |
| Quebec Law 25 | Stricter consent/disclosure requirements | Privacy policy written to the stricter provincial standard as the baseline for all users, globally |
| Platform ToS (Meta) | N/A for MVP1 | MVP1 makes zero calls to any Meta API and performs no scraping — this risk is eliminated by design, not just mitigated |
| Mental health claims | Implying therapy/diagnosis | Explicit disclaimer on every result screen: "not therapy, not a crisis service"; crisis resources always shown for severe/self-harm signals |
| Cross-border data | US-based hosting (Railway/Render/Vercel) moves Canadian data | Disclosed plainly in Privacy Policy |
| Minors | Pasted content may involve minors or self-harm signals | No age-gating in MVP1; always surface crisis resources on severe signals; never attempt diagnosis or identification |

### 2.3 Required legal artifacts before public launch
- Terms of Service (explicit "not a legal tool, not a moderation tool" disclaimer)
- Privacy Policy (PIPEDA + Law 25 aligned, disclosing no long-term retention of raw pasted text)
- In-product disclaimer shown before every result

### 2.4 Legal review timing (locked)
**Closed/invite-only beta first** (10–20 users, no public marketing). Formal legal review (lawyer sign-off on ToS + Privacy Policy) happens **before any public launch**, not before beta.

---

## 3. Psychological & Ethical Safety Design

### 3.1 Core risks
1. Re-traumatization from a stark numeric score.
2. False negatives (real harm missed → user feels dismissed) or false positives (benign content flagged → distrust).
3. Voyeurism/misuse — checking scores on others' posts for entertainment rather than support.
4. Reinforcing doom-scrolling ("checking the score" becomes its own compulsive loop).

### 3.2 Design mitigations (locked)
- **Bands, not raw numbers, as primary display**: Low / Moderate / High / Severe. Raw 0–100 score available on tap/expand only.
- **Supportive, validating tone** — never alarmist. Example: *"This may feel hurtful, especially around identity. That reaction is valid. Here are a few things that might help."*
- **Every result pairs a score with support content** — no bare numbers ever shown alone.
- **Crisis-tier escalation**: self-harm category flagged at high confidence overrides normal UI and prominently surfaces crisis resources.
- **Self-attestation checkbox before analysis**: *"This is my post, or I'm supporting someone directly affected by it."* Not technically enforced, but sets ethical framing and creates a soft deterrent against voyeuristic use.
- **Feedback loop**: thumbs up/down + optional free text on every result, routed to the founder directly during beta.

---

## 4. Product Scope — MVP1 (Locked)

### 4.1 In scope
1. **Web app only** (Vite + React, mobile-responsive, installable as a PWA). No native mobile app for MVP1.
2. **Pure paste-only input** — a single textarea: *"Paste the post's text and/or comments you'd like to check."* Plus an optional free-text label field (user's own reference note, e.g. "Instagram comment about X") — stored as-is, never fetched, never verified.
3. **No URL fetching, no scraping, no Meta API calls of any kind in MVP1.**
4. **Self-attestation checkbox** before submitting for analysis.
5. **Hate/Impact Score**: 0–100 internal, displayed as 4-band severity (Low/Moderate/High/Severe) + plain-language summary + top contributing categories (e.g., "identity-based insults," "threatening language").
6. **Mental health support module**: static/templated content mapped to severity band + detected category; crisis resources surfaced for severe/self-harm signals. An optional, non-tracking region signal (e.g., "Are you located in Canada?") lets the module choose between Canada-specific crisis lines and an international fallback directory, since the product is globally accessible but default crisis resources are Canada-specific.
7. **Multi-language (basic)**: UI and support-content templates in **English + French**. Moderation itself relies on the underlying model's multilingual coverage.
8. **Backend**: FastAPI `POST /analyze` endpoint (stateless aside from anonymized logging), `POST /feedback`, `GET /healthz`.
9. **Feedback mechanism**: thumbs up/down + optional free text per result.
10. **PWA installability** ("Add to Home Screen") for an app-like feel with zero app store cost.

### 4.2 Explicitly out of scope for MVP1
- User accounts / login / saved history.
- Native mobile app (Flutter) — deferred to Phase 2+ if validated.
- Any URL fetching, oEmbed, HTML scraping, or Meta Graph API integration.
- Continuous/background monitoring of a post over time.
- In-app UI injection into Facebook/Instagram apps.
- Commenter-facing "nudge before you post" feature.
- Non-English/French language support.
- Any claim of legal/criminal classification.
- Per-comment breakdown/segmentation — MVP1 scores the pasted blob as a single unit.

---

## 5. UX Flow (Web, MVP1)

1. **Landing page** — plain-language pitch + privacy/ethics statement front and center (not buried in a footer). Clear statement: *"We never fetch or scrape content from Facebook/Instagram. You control exactly what gets checked by pasting it yourself."*
2. **Input screen**:
   - Optional label field (user's own note).
   - Required textarea for pasted content.
   - Self-attestation checkbox (must be checked to proceed).
3. **Loading state** (1–5s) — calm microcopy, not alarmist "processing hate" language.
4. **Results screen**:
   - Severity band (calm visual gradient, not a red alarm siren for lower bands).
   - 1–2 sentence plain-language summary.
   - Top categories (non-accusatory chip labels).
   - Support content block (collapsible: validation, coping tips, suggested actions, crisis resources if applicable).
   - "How we calculated this" transparency link.
   - Thumbs up/down feedback.
5. **Install prompt** (PWA "Add to Home Screen") surfaced non-intrusively after a successful first analysis.

---

## 6. Technical Architecture (MVP1, simplified)

### 6.1 Components
- **Web frontend:** Vite + React, PWA-enabled, deployed on Vercel or Netlify (free tier).
- **Backend:** FastAPI on Railway or Render (starter/free tier).
  - `POST /analyze` — accepts `{ pasted_text, label?, locale? }`, returns score/band/summary/categories/support content.
  - `POST /feedback` — accepts `{ analysis_id, helpful: bool, comment? }`.
  - `GET /healthz`.
- **Moderation Adapter:** wraps OpenAI Moderation API (`omni-moderation-latest`, free), abstracted behind an interface so HuggingFace models can be swapped in later.
- **Scoring Engine:** pure, versioned function (`scoring_v1`) turning moderation category scores into a 0–100 Hate Score + band + top categories. Deterministic and testable.
- **Support Content Engine:** rule-based lookup (band + category + locale → content block). No AI needed for MVP1.
- **Database:** Postgres (managed, small/free tier) or SQLite initially. Stores only: score, band, categories, locale, timestamp, feedback. **Raw pasted text is not retained long-term** (short TTL or discard immediately after scoring).
- **No Content Fetcher, no oEmbed, no scraping module** — removed entirely from MVP1 by design.

### 6.2 Data flow
```
User (web browser)
   → POST /analyze { pasted_text, label?, locale? }
        → Moderation Adapter (OpenAI Moderation) → category scores
        → Scoring Engine → hate_score, band, top_categories
        → Support Content Engine → tailored support block
        → Anonymized record persisted (no raw text retained)
   ← Response { band, score, summary, categories, support_content, disclaimer }
```

### 6.3 Cost snapshot (MVP1, monthly, rough)
- OpenAI Moderation API: **$0** (free, doesn't count against usage limits).
- Railway/Render backend hosting: **~$5–20/mo**.
- Vercel/Netlify web hosting: **$0** (free tier sufficient at MVP scale).
- Postgres (managed, small): **$0–10/mo** (often free tier).
- Domain name: **~$12–15/year**.
- **No app store fees** (web-only, no Flutter app for MVP1).
- **Total estimated MVP1 run cost: ~$10–30/month.**

---

## 7. Hate/Impact Score — Algorithm Direction (v1)

- **Input:** OpenAI Moderation category scores on the single pasted text blob (no per-comment segmentation in MVP1).
- **Weighting:** identity-based harassment/hate categories weighted higher than generic negativity; self-harm/violence categories trigger severity overrides regardless of average score.
- **Output:** 0–100 internal score → mapped to 4 display bands (Low/Moderate/High/Severe), raw score available on demand.
- **Versioning:** tagged `scoring_v1` so future tuning doesn't silently change historical comparisons.
- Detailed threshold tuning, sarcasm/reclaimed-language handling, and multi-language calibration are deferred to a dedicated follow-up design pass once real beta data exists.

---

## 8. Risk Register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Pasting is tedious / users abandon input | Medium | Medium | Single textarea, single paste action, no per-comment splitting required in MVP1 |
| 2 | AI misclassifies non-English/French content | Medium | High | Start with English + French only; disclose limitation in UI |
| 3 | User in psychological distress after severe score | Medium | High | Crisis resource overlay (988, Kids Help Phone, findahelpline.com fallback), calm tone, feedback loop |
| 4 | Legal exposure from "hate crime" framing | Medium | High | Repositioned language (Section 0), disclaimers, no legal claims anywhere in copy |
| 5 | Tool misused for voyeurism ("checking others' drama") | Medium | Medium | Self-attestation checkbox, victim-focused copy/branding throughout |
| 6 | Data residency concerns (non-Canadian hosting) | Low–Medium | Medium | Disclosed clearly in Privacy Policy |
| 7 | Pasted text retains third-party PII (commenter names/words) | Medium | Medium | No long-term retention of raw pasted text; only aggregate score/category data persisted |

---

## 9. Validation Plan

1. **Beta group:** 10–20 people, broad Canadian audience (not narrowed to a single community), recruited via a shared website link.
2. **Metrics to watch:**
   - Completion rate (input → viewing results).
   - Thumbs up/down feedback ratio.
   - Free-text feedback themes (tone, accuracy, usefulness).
   - Any signal of distress in feedback — routed to founder personally during beta.
3. **Success signal for moving beyond MVP1:** consistent positive feedback on both *accuracy* and *emotional tone*, plus evidence people would use it again or share it.

---

## 10. Roadmap Beyond MVP1

- **Phase 2 candidates** (pursue only if MVP1 validates):
  - PWA "Add to Home Screen" polish + Web Share Target API on Android (share-to-analyze without a native app; iOS still uses paste).
  - Optional post-preview card via Meta's tokenless oEmbed, used strictly for front-end display only (not for scoring input), respecting oEmbed's permitted-use terms.
  - Native mobile app (Flutter) if web usage justifies the investment.
  - Per-comment breakdown/segmentation instead of single-blob scoring.
- **Phase 3 candidates:**
  - Official Meta Graph API integration — **only** via the compliant path: user connects their own Instagram/Facebook Business/Creator account and grants explicit permission to read comments on their **own** posts (requires Meta App Review + business verification).
  - Browser extension for "check before you dive into comments" convenience.
- **Phase 4 candidates:**
  - "Nudge before you post" for commenters — requires either a browser extension or an official platform partnership.
  - Platform/NGO partnerships (Meta/TikTok/YouTube Trust & Safety teams, Canadian anti-hate NGOs) — pitch as a complementary wellbeing layer, not a competitor to platform moderation.
- **Phase 5 candidates:**
  - Aggregate, anonymized insight dashboards for researchers/NGOs (requires significant additional privacy design work before viable).

---

## 11. Locked Decisions Summary

| # | Decision | Locked Value |
|---|---|---|
| 1 | Name/tagline | "Comment Climate Check" (placeholder, changeable) |
| 2 | Jurisdiction scope | Canada-first legal/privacy baseline, globally accessible |
| 3 | Legal review timing | Closed beta first; lawyer review before public launch |
| 4 | Usage framing | Self-attestation checkbox ("my post or someone I'm supporting") |
| 5 | MVP1 feature scope | Locked per Section 4.1/4.2 |
| 6 | Mobile strategy | Web-only for MVP1 (PWA-installable); native app deferred |
| 7 | Hosting budget | Free-tier-first, soft cap ~$20–30/month |
| 8 | Languages | English + French |
| 9 | Crisis resources | 988 Suicide Crisis Helpline, Kids Help Phone for Canada (selected via an optional, non-tracking region toggle); findahelpline.com fallback for all other/unspecified regions |
| 10 | Beta group | 10–20 people, broad Canadian audience, recruited via shared link |
| 11 | Content input method | Pure paste-only — zero URL fetching, zero Meta API/scraping involvement in MVP1 |

---

*This document is the locked reference for MVP1 scope. Any deviation should be a deliberate, logged decision, not scope creep.*

---

### Revision Note

Updated per `MVP1-ALIGNMENT-REVIEW.md`: clarified that the optional `label` field is retained long-term alongside score/band/categories (length-limited, with UI guidance against naming specific people), and added the optional, non-tracking region signal used to select Canada-specific vs. international crisis resources so the "globally accessible" commitment is actually implementable.
