# MVP2 Roadmap
## "Comment Climate Check" — Depth, Trust & Sustainability Phase

**Status:** LOCKED v1 (MVP2 scope)
**Owner:** Solo founder/developer, AI-assisted build
**Builds on:** [`MVP-BLUEPRINT.md`](MVP-BLUEPRINT.md) (MVP1, locked). All MVP1 non-negotiable principles (Blueprint §1) carry forward unchanged unless explicitly re-approved in this document.
**Last updated:** 2026-08-23 (added Track G + pre-ship implementation review, §10)

> This document is the single source of truth for MVP2 scope. Any new feature idea that isn't already listed here should be logged under §7 (Deferred / Needs Explicit Decision) — not built directly into MVP2, unless it's a safety or legal fix. If anything in this doc conflicts with `MVP-BLUEPRINT.md` §1–3 (vision, legal, psychological safety), the blueprint wins.

---

## 0. Context — why MVP2, and what it is not

MVP1 validated the core loop: paste → AI-estimated score/band → supportive result. MVP2 is about **depth, trust, and resilience** for a now-public product — not scope explosion. It is explicitly **not**:

- A rebuild or pivot of the core product.
- An excuse to add accounts, tracking, ads, native apps, or platform API integrations (see §6 for what stays out).
- A monetization-first phase — sustainability support is included, but sequenced last and kept zero-cost/zero-tracking.

---

## 1. Carried-forward non-negotiables (unchanged from MVP1)

These are restated here so anyone building MVP2 features doesn't need to cross-reference constantly. Full detail lives in `MVP-BLUEPRINT.md` §1–3.

1. Support **targets/victims** of hate — never expose, rank, or shame commenters.
2. **Neutral, non-political, non-legal.** No "hate crime" or criminal-classification claims.
3. **Zero tracking.** No accounts, no behavioral profiling — **MVP2 stays stateless** (see §2, Decision 1).
4. **User-initiated only.** Analyze only content the user actively pastes.
5. **Emotional safety first.** Every result pairs a signal with support, never a bare score.
6. **Transparency.** Always disclose "this is an AI estimate, not a legal or clinical judgment."

Any feature below that would risk violating one of these six principles is explicitly flagged **"Needs re-approval"** rather than silently included.

---

## 2. Locked MVP2 decisions

| # | Decision | Locked value |
|---|---|---|
| 1 | Accounts / history | **Stateless.** No accounts, no server-side persistent history. Session-only, client-side state at most (lost on refresh/close). |
| 2 | Languages | **EN/FR only**, unchanged from MVP1. Expansion beyond these is deferred (§7). |
| 3 | Native app | **Not in MVP2.** Web/PWA only. Flutter build deferred (§7) pending real usage signal. |
| 4 | Monetization | **Yes — donation/support link-out only.** No custom Stripe integration, no ads, no tracking-based revenue. |
| 5 | Monetization platform | **GitHub Sponsors** (primary choice — $0 platform fee, $0 payment processing fee since GitHub covers it, repo is already on GitHub). Ko-fi free-tier as a fallback/secondary link if Sponsors application isn't approved yet. |
| 6 | Budget | **$20–30/month infra ceiling**, unchanged from MVP1. Monetization path adds ~$0 (see §5 for cost breakdown). |
| 7 | Sequencing | MVP2.1 → 2.2 → 2.3 → 2.4, per §4. Support/donation block ships last (2.4), after trust-building work. |

---

## 3. Feature tracks

### Track A — UX & visual design polish
- Redesign results screen for scannability: clearer visual separation of *band* → *why* → *what you can do* (currently one dense block in `ResultsPage`).
- Calmer, branded loading state (replace plain "Gently reviewing your text..." text-only state with a lightweight animation/progress indicator).
- Explicit empty/edge-state handling in the UI copy: very short paste, all-UI-chrome paste (e.g., only "Like Reply 2h"), non-English paste.
- Lightweight design-system pass on top of existing `styles.css` (confirm color tokens, spacing scale, typography scale) — a refinement, not a rebrand.
- Mobile-first pass specifically for the textarea + results scroll experience.

### Track B — Feature depth on the existing flow
- **Mixed-signal flag**: detect and surface when a pasted blob has a mix of tones (e.g., "this seems to include a mix of calm and heavy comments") without doing full per-comment segmentation (that stays a Blueprint Phase 2+ item, §7).
- Expand the existing "How we calculated this" inline block (`showDetails` in `ResultsPage`) into a short, plain-language standalone explainer accessible from results.
- Begin sarcasm/reclaimed-language handling notes in copy and scoring calibration, using real beta feedback (Blueprint §7 already flags this as deferred tuning work — MVP2 is the right time to start).
- Session-only "you've checked N texts this session" counter — purely client-side (e.g., `sessionStorage`), no backend persistence, so it does not violate Decision 1 (stateless).

### Track C — Accessibility audit
- Full keyboard navigation + screen-reader labeling pass (ARIA roles/labels on severity bands, category chips, crisis resource list, feedback buttons).
- Confirm WCAG AA color-contrast compliance for all severity band colors (`--accent-chip-*` tokens in `styles.css`) and CTA buttons.
- Verify focus order and visible focus states across Landing → Check → Results flow.

### Track D — Operational maturity
- **Status banner**: surface `/healthz`'s `moderation_up` flag in the frontend UI (e.g., a small non-alarming banner: *"Some checks may be slower than usual right now"*) when it's `false`. Closes a gap identified in the MVP1 fallback/error-handling review.
- **Aggregate, privacy-safe metrics**: counts by severity band / top category / day only — no raw text, no user identifiers, no per-user tracking. Used to actually measure the Blueprint §9 Validation Plan metrics instead of relying solely on manual feedback review.
- Basic external uptime monitoring (e.g., a free tier like UptimeRobot) pinging `/healthz`, so failures are caught proactively rather than via user reports.

### Track E — Sustainability (monetization)
- Add a small, clearly-separated **"Support this project"** link/button (GitHub Sponsors primary, Ko-fi as fallback) in the footer or an "About" area — **never** inside the results or crisis-resource flow.
- No tracking pixels, no ads, no behavioral targeting. This is an outbound link only; no payment data ever touches this codebase or its infra.
- Cost to the founder: **$0/month.** GitHub Sponsors charges 0% platform fee and 0% processing fee on personal accounts (GitHub absorbs it). Ko-fi's free tier is 0% platform fee on one-time tips (standard Stripe/PayPal processing is deducted from the supporter's payment, not billed to you separately).
- **Explicitly not building**: any custom Stripe/PayPal integration, subscription billing, or paid tiers in MVP2. That would require handling webhooks, payment state, refunds, and PCI-adjacent scope — deferred to a future phase if there's ever a paid-tier decision (§7).

### Track F — Platform polish (web/PWA only)
- PWA polish: refine the existing "Add to Home Screen" prompt (`PwaPrompt` in `App.tsx`) and manifest/service worker setup.
- Web Share Target API on Android, so users can share text directly into the app's Check page without a native app (Blueprint §10 Phase 2 candidate, pulled forward into MVP2 since it's low-risk and web-only).
- **Not in MVP2**: any native app work (Decision 3) — Flutter build stays deferred.

### Track G — Support Guides Hub (added 2026-08-23, founder-approved)
- A dedicated, non-clinical, non-legal **"Support guides hub"** page listing curated, categorized external resources: crisis/self-harm helplines, online-harassment/hate-specific support organizations, and general emotional wellbeing directories.
- Static, hard-coded bilingual (EN/FR) content in the frontend — no backend endpoint, no database table, no user data collected. This keeps the feature at **$0 cost** and avoids any new PII/tracking surface (consistent with Principle 3 and §9's "no new tables that store identifying data").
- Reachable from: the footer (always, including during crisis-tier results — unlike the donation block below), the landing page ("Browse support guides"), and a "See more support guides" link inside the results page's crisis-resources block.
- Explicitly out of scope for this hub: real-time availability checks, embedded widgets/iframes from third parties, and any clinical/legal framing — it is a link-out directory only, same posture as the existing crisis-resources list in `support_content.py`.
- **Needs periodic manual review**: since links are static, they should be spot-checked occasionally for dead links or changed contact details (no automated link-checking in MVP2).

---

## 4. Suggested sequencing

- **MVP2.1** — Track A (UX polish) + Track D's status banner + Track B's expanded transparency explainer.
  _Low risk, no new infra, highest immediate trust payoff._
- **MVP2.2** — Track D's aggregate metrics (small schema addition: aggregate counts table, no raw text/PII) + Track C's accessibility audit.
- **MVP2.3** — Track B's mixed-signal flag + Track F's PWA/Web Share Target polish.
- **MVP2.4** — Track E's support/donation link-out, shipped last so it doesn't distract from core trust-building work.
- **MVP2.5** — Track G's Support Guides Hub, added after founder sign-off during the pre-ship review (§10). Shipped alongside a review pass over MVP2.1–2.4 to close alignment gaps.

---

## 5. Cost impact of MVP2 (delta vs. MVP1)

| Item | Monthly cost |
|---|---|
| UX/design polish (Track A) | $0 — frontend-only changes |
| Feature depth (Track B) | $0 — backend logic changes, no new infra |
| Accessibility audit (Track C) | $0 — frontend-only changes |
| Aggregate metrics (Track D) | ~$0 — small addition to existing Postgres/SQLite DB, negligible storage |
| Uptime monitoring (Track D) | $0 — free tier (e.g., UptimeRobot) |
| Sustainability link-out (Track E) | $0 — GitHub Sponsors/Ko-fi free tier, no processing fees borne by founder |
| PWA/Web Share Target polish (Track F) | $0 — frontend-only changes |
| Support Guides Hub (Track G) | $0 — static frontend content, no new backend/DB |
| **Total MVP2 delta** | **$0/month** — stays within the existing $20–30/month MVP1 infra ceiling (Decision 6) |

---

## 6. Explicitly out of scope for MVP2

Mirrors the style of `MVP-BLUEPRINT.md` §4.2, to prevent scope creep:

- User accounts/login with persistent server-side history (Decision 1).
- Any URL fetching, scraping, or Meta/Instagram/Facebook API calls — still zero, unchanged from MVP1.
- Ads or any tracking-based monetization (would need explicit re-approval against Principle 3; not pursued in MVP2).
- Custom Stripe/PayPal payment integration or paid subscription tiers (Track E stays link-out only).
- Native mobile app build (Decision 3).
- Full per-comment segmentation (Track B's "mixed-signal flag" is a lighter first step, not full segmentation — that remains a Blueprint Phase 2+ candidate).
- Languages beyond EN/FR (Decision 2).

---

## 7. Deferred / needs explicit decision (not started without founder sign-off)

- Expanding beyond EN/FR.
- Native app (Flutter) build — revisit once web usage data justifies the investment (per Blueprint §10 Phase 2).
- Full per-comment breakdown/segmentation (Blueprint §10 Phase 2 candidate).
- Any ads-based monetization — would require explicit re-approval against Principle 3 (zero tracking) and Principle 5 (emotional safety), given the mental-health context of results/crisis content.
- Custom payment processing (Stripe/PayPal) for paid tiers, if a future phase ever introduces paid features.
- Meta Graph API / oEmbed integrations (Blueprint §10 Phase 3 candidates) — carry real legal/compliance weight per Blueprint §2 and are not scoped for MVP2.

---

## 8. Success metrics for MVP2

Extends `MVP-BLUEPRINT.md` §9 Validation Plan:

- Reduction in generic "Request failed"-style errors reaching users (should trend toward ~0, building on the MVP1 fallback/error-handling fixes for OpenAI/DB failures).
- Feedback ratio (thumbs up/down) trending positive after Track A/B ship.
- Session-based repeat usage (checking more than one text per session) as a proxy for trust, without needing accounts.
- No increase in "misuse" signals (e.g., feedback comments suggesting voyeuristic use) after any new feature ships.
- At least one aggregate metrics view available to the founder (Track D) to replace ad hoc manual feedback review.

---

## 9. Implementation notes for whoever builds this

- **Do not** introduce any new database tables/columns that store raw pasted text, user identifiers, or anything that could re-identify a user or a commenter. Aggregate metrics (Track D) must be counts/aggregates only.
- **Do not** add any new third-party script/pixel to the frontend for Track E — it must be a plain outbound `<a>` link, no embedded widgets that load third-party JS with tracking behavior.
- Keep `ENVIRONMENT`-gated behavior (e.g., debug blocks) consistent with the existing pattern in `backend/app/main.py`.
- Follow the existing bilingual (EN/FR) copy pattern used throughout `frontend/src/App.tsx` (the `t(en, fr)` helper) for any new UI strings.
- Any new backend endpoint (e.g., for aggregate metrics) should follow the existing FastAPI + Pydantic schema pattern in `backend/app/schemas.py` and `backend/app/main.py`, including the error-handling conventions already in place (`SQLAlchemyError` → 503, `RequestValidationError` → 400).

---

## 10. Pre-ship implementation review (2026-08-23)

Before shipping, all MVP2.1–2.4 code was reviewed end-to-end against this roadmap. Findings and fixes:

- **Mixed-signal flag was too loose.** It originally fired whenever ≥2 category *labels* were shown (threshold >0.1), which is the same threshold used just to display "top categories" — so it rarely added new information. It now requires ≥2 distinct concern groups (self-harm/identity/harassment/violence) to each cross a higher, dedicated threshold (0.25) in `scoring.py`. The user-facing label was also renamed from "Mixed signals" to **"Multiple concerns"** to avoid implying we detect a mix of calm/heavy *tone* within the text — we don't do per-comment segmentation (explicitly out of scope, §6), so the flag now only claims what it actually measures: more than one type of concerning signal present in the pasted blob.
- **Donation ask was visible during crisis-tier results.** Track E's rule ("never inside the results or crisis-resource flow") wasn't fully enforced — the footer's "Support the project" block and founder-dashboard link rendered on every page, including results where `crisis_tier` is true. Both are now suppressed specifically on that view; the "Support guides hub" link (genuinely helpful) stays visible everywhere.
- **Track B's session counter was missing.** The roadmap called for a client-side "you've checked N texts this session" counter (`sessionStorage`, no backend persistence). It was not implemented; it now is, and is displayed on the results page.
- **PWA installability gap.** `manifest.webmanifest` had an empty `icons` array, which fails Chrome/Android's install criteria. Added an SVG icon entry, an `apple-touch-icon` link, a `theme-color` meta tag, and a minimal app-shell service worker (`public/sw.js`) that caches static assets only — never API responses or pasted text — closing out Track F's "manifest/service worker setup" item.
- **Share-target URL wasn't cleared.** After seeding the composer from a Web Share Target request (`/share?...`), the URL stayed as `/share?...`, so a refresh would silently re-seed the same text. Now cleared via `history.replaceState` right after seeding.
- **Timestamp timezone inconsistency (latent bug, pre-existing from MVP1).** `Analysis.created_at`/`Feedback.created_at` used naive `datetime.utcnow()` defaults against a `DateTime(timezone=True)` column, and the new metrics endpoint compared against a naive cutoff. This is harmless on SQLite but is a real correctness risk on Postgres (production). Fixed to use timezone-aware UTC timestamps consistently.
- **CORS was hard-coded to `*`.** Now configurable via `ALLOWED_ORIGINS` (comma-separated), defaulting to `*` for local dev. **Action needed before public launch:** set this to the real frontend origin(s) in the backend's production environment variables.
- **Added Track G (Support Guides Hub)** per founder request — see §3 Track G for scope and §4 for sequencing (MVP2.5).

No changes were made to any locked decision in §2. All fixes are backward-compatible with existing API contracts (`AnalyzeResponse.mixed_signals` stays a `bool`; no new required fields).

---

*This document is the locked reference for MVP2 scope. Any deviation should be a deliberate, logged decision, not scope creep. Once MVP2 ships and validates, follow the same pattern used here — write `MVP3-ROADMAP.md` building on this file — rather than editing this document's locked decisions retroactively.*
