# MVP3 Roadmap
## "Comment Climate Check" — Clarity & Workflow Phase

**Status:** LOCKED v1 (MVP3 scope) — **code complete** (3.1–3.4 shipped; founder legal review still pending)
**Owner:** Solo founder/developer, AI-assisted build
**Builds on:** [`MVP-BLUEPRINT.md`](MVP-BLUEPRINT.md) (MVP1, locked) and [`MVP2-ROADMAP.md`](MVP2-ROADMAP.md) (MVP2, locked). All MVP1 non-negotiable principles (Blueprint §1) carry forward unchanged unless explicitly re-approved in this document.
**Last updated:** 2026-08-23

> This document is the single source of truth for MVP3 scope. Any new feature idea that isn't already listed here should be logged under §7 (Deferred / Needs Explicit Decision) — not built directly into MVP3, unless it's a safety or legal fix. If anything in this doc conflicts with `MVP-BLUEPRINT.md` §1–3 (vision, legal, psychological safety), the blueprint wins.

---

## 0. Context — why MVP3, and what it is not

MVP1 validated the core loop: paste → AI-estimated score/band → supportive result.
MVP2 added **depth, trust, and resilience** — UX polish, mixed-signal flag, accessibility, aggregate metrics, PWA/Web Share Target, Support Guides Hub, and donation link-out.

MVP3 is about **clarity and workflow** — helping users understand *what* in their paste feels heavy, and making repeat checking practical — without breaking paste-only, victim-focused, zero-tracking principles.

MVP3 is explicitly **not**:

- A pivot toward moderation, legal classification, or platform enforcement.
- An excuse to add accounts, server-side history, ads, or Meta API integrations (see §6).
- A native-app or monetization-first phase.

**MVP3 north star:** *Help someone who pasted hurtful comments understand what they're looking at — and what they can do next — without ever naming, ranking, or shaming anyone.*

---

## 1. Carried-forward non-negotiables (unchanged from MVP1/MVP2)

1. Support **targets/victims** of hate — never expose, rank, or shame commenters.
2. **Neutral, non-political, non-legal.** No "hate crime" or criminal-classification claims.
3. **Zero tracking.** No accounts, no behavioral profiling — **MVP3 stays stateless** (see §2, Decision 1).
4. **User-initiated only.** Analyze only content the user actively pastes.
5. **Emotional safety first.** Every result pairs a signal with support, never a bare score.
6. **Transparency.** Always disclose "this is an AI estimate, not a legal or clinical judgment."

Any feature below that would risk violating one of these six principles is explicitly flagged **"Needs re-approval"** rather than silently included.

---

## 2. Locked MVP3 decisions

| # | Decision | Locked value |
|---|---|---|
| 1 | Accounts / history | **Stateless.** No accounts, no server-side persistent history. Session-only, client-side state at most (lost on refresh/close). |
| 2 | Languages | **EN/FR only**, unchanged from MVP1/MVP2. Expansion beyond these is deferred (§7). |
| 3 | Native app | **Not in MVP3.** Web/PWA only. Flutter build deferred (§7) pending real usage signal. |
| 4 | Monetization | **Unchanged from MVP2** — donation/support link-out only (GitHub Sponsors primary, Ko-fi fallback). No new monetization in MVP3. |
| 5 | Content input | **Paste-only remains.** No URL fetching, scraping, or Meta API calls. Browser extension (Track D) pre-fills paste only — never auto-scrapes. |
| 6 | Segmentation posture | **Light per-part breakdown only.** Neutral labels ("Part 2 of 6"), never commenter names or "worst comment" ranking. Graceful fallback to single-blob scoring when split is unreliable. |
| 7 | Budget | **$20–30/month infra ceiling**, unchanged from MVP1/MVP2. Segmentation adds extra moderation API calls per check but OpenAI Moderation remains free at MVP scale. |
| 8 | Sequencing | MVP3.1 → 3.2 → 3.3 → 3.4, per §4. |

---

## 3. Feature tracks

### Track A — Per-segment clarity *(MVP3.1 centerpiece)*

- Light segmentation of pasted text after normalization (line breaks, paragraph breaks, common comment UI patterns).
- Score each segment independently (capped at 8 segments per check); show **aggregate band** (whole-paste score, unchanged as primary) plus optional expandable breakdown: *"3 of 7 parts feel moderate; 1 feels heavy."*
- Label segments neutrally: **"Part 2 of 6"** — never surface commenter names or rank individuals.
- Graceful fallback when segmentation is unreliable (single paragraph, too many parts, too few meaningful splits): copy explains *"We couldn't split this cleanly — here's an overall read."*
- **Needs re-approval if:** breakdown UI ever surfaces usernames, ranks segments as "worst," or encourages voyeuristic comparison.

### Track B — Scoring maturity (`scoring_v2`)

- Introduce `scoring_v2` with documented changelog vs `scoring_v1` (version tag stays in API responses).
- Tune weights/thresholds using aggregate metrics + feedback themes collected in MVP2.
- **Near-boundary uncertainty flag**: when the internal score sits within ~3 points of a band threshold, surface plain language: *"This one is close to the line — trust your own reaction too."*
- Category-aware support snippet openings (identity-based vs harassment vs self-harm get different validation lines, not just band-based templates) — initial pass in MVP3.1, expanded in MVP3.2.

### Track C — Paste & check workflow refinements *(MVP3.2)*

- **Paste quality helper** — detect UI chrome (`Like`, `Reply`, `See translation`), very short paste, or non-EN/FR text; offer gentle inline tips before analysis.
- **Optional two-field input** — separate "Post text" and "Comments" textareas (both still manual paste).
- **Client-only session recap** — extend MVP2's check counter: last 1–3 result summaries in `sessionStorage` (band + timestamp + optional user label only — **never** raw pasted text in persistent storage).
- **"Copy support summary"** — one tap to copy a non-alarming summary for a trusted friend (no raw paste, no obsessive score detail).

### Track D — Browser extension (minimal, principle-safe) *(MVP3.3, gated)*

- Chrome/Edge extension: user **selects text** on any page → opens Comment Climate Check with text pre-filled in the composer.
- No automatic scraping, no DOM injection into Instagram/Facebook, no live monitoring.
- Same attestation checkbox and disclaimers as the web app.
- **Not in MVP3.3:** "Check before you dive into comments" overlay or platform-specific integrations — deferred to MVP4+.

### Track E — Support & safety depth *(MVP3.2)*

- **Situation prompts** on results (optional, one tap): *"I'm the person being targeted"* / *"I'm supporting someone"* / *"I'm not sure"* → adjusts suggested actions and tone (client-side routing into existing support templates).
- **"What you can do next" action cards** mapped to band + top category.
- **Offline access** to Support Guides Hub via service worker cache (static content only).
- Periodic link review checklist for founder (manual, no automated crawler in MVP3).

### Track F — Legal & public-launch readiness *(MVP3.1 parallel, founder-led)*

- Finalize Terms of Service + Privacy Policy (PIPEDA / Law 25 baseline).
- In-product links from landing + pre-results flow.
- Explicit data retention statement aligned with actual behavior (no raw text persisted).
- Closed-beta → open-beta graduation checklist.
- **Engineering note:** placeholder `/legal` routes or footer links can ship in MVP3.1; lawyer-reviewed copy is a founder deliverable, not blocked on code.

### Track G — Accessibility & UX refinements *(woven through all sub-releases)*

- **MVP3.1:** Progressive disclosure on severe/crisis results — summary and support first; category/signal details behind an explicit expand control to reduce re-traumatization.
- **MVP3.2+:** Stronger focus management on results navigation; improved mobile composer (sticky submit, character count, paste-from-clipboard button).
- **MVP3.3+:** First-check onboarding tooltip: *"Paste only what you want checked — we never fetch from social platforms."*
- Carry forward any remaining WCAG AA gaps from MVP2 Track C.

---

## 4. Suggested sequencing & build status

| Release | Tracks | Status |
|---|---|---|
| **MVP3.1** — Clarity core | A (segmentation), B (scoring_v2 + uncertainty), G (progressive disclosure on severe), F (legal placeholders, founder parallel) | **Shipped (code)** — Track F legal copy pending founder |
| **MVP3.2** — Workflow & support | C (paste helper, two-field input, session recap, copy summary), E (situation prompts, action cards), B (category-aware support expansion) | **Shipped (code)** |
| **MVP3.3** — Reach & convenience *(gated on 3.1–3.2 metrics)* | D (minimal browser extension), G (mobile composer polish, onboarding tooltip) | **Shipped (code)** |
| **MVP3.4** — Expansion *(only if validated)* | EN/FR content depth OR one new language (§7 Decision 1), E (offline guides hardening) | **Shipped (code)** — EN/FR depth (no third language); offline guides via SW v2 |

### MVP3.1 implementation checklist

- [x] `backend/app/segmentation.py` — split normalized paste into capped segments with fallback reasons
- [x] `POST /analyze` — parallel per-segment moderation; `segment_breakdown` in response
- [x] `scoring_v2` — near-boundary flag; version bump in API
- [x] Frontend — expandable segment breakdown UI ("Part X of Y" labels only)
- [x] Frontend — near-boundary uncertainty copy
- [x] Frontend — progressive disclosure for severe/crisis category details
- [x] Founder — in-product Terms + Privacy **draft placeholders** shipped (footer links)
- [ ] Founder — lawyer-reviewed ToS + Privacy Policy before public launch (Track F)

### MVP3.2 implementation checklist

- [x] Paste quality helper — UI chrome, short paste, non-EN/FR detection with inline tips
- [x] Optional two-field input — separate post & comments textareas (still paste-only)
- [x] Client-only session recap — last 3 checks in `sessionStorage` (band + time + label only)
- [x] "Copy support summary" — calm band-word summary for a trusted contact
- [x] Situation prompts — targeted / supporting / unsure (client-side, no backend tracking)
- [x] Action cards — mapped to situation + band + top category
- [x] Composer polish — paste-from-clipboard button, sticky submit bar on mobile

### MVP3.3 implementation checklist

- [x] Chrome/Edge MV3 extension — context menu “Check with Comment Climate Check” (select → `/check?text=…`)
- [x] Extension options — configurable app base URL (local vs production)
- [x] Frontend `/check` seed path + SPA rewrites for deep links
- [x] First-check onboarding tip (dismissible, `localStorage`)
- [x] Mobile composer polish — visible character count badge; results focus management
- [ ] Optional: publish to Chrome Web Store (founder decision; unpacked install is enough for beta)

### MVP3.4 implementation checklist

- [x] Full EN/FR support content — titles, paragraphs, actions, crisis resources, category openings
- [x] Bilingual result summaries from `/analyze` based on `locale`
- [x] French display labels for top categories in the UI
- [x] Locale preference persisted (`localStorage` + `document.documentElement.lang`)
- [x] Support Guides Hub expanded (Egale, Talk Suicide Canada) + last-reviewed stamp
- [x] Offline guides hardening — service worker `ccc-shell-v2` (SPA fallback + asset cache; API never cached)
- [x] Offline status banner + founder link-review checklist (`docs/GUIDES-LINK-REVIEW.md`)
- [ ] Third language — deferred (§7 Decision 1; not started without founder sign-off)

---

## 5. Cost impact of MVP3 (delta vs. MVP2)

| Item | Monthly cost |
|---|---|
| Track A — Segmentation (extra moderation calls) | $0 — OpenAI Moderation API free at MVP scale |
| Track B — scoring_v2 | $0 — logic-only |
| Track C — Workflow UX | $0 — frontend-only |
| Track D — Browser extension | $0 infra (+ ~$5 one-time Chrome developer registration if publishing) |
| Track E — Support depth | $0 — frontend/templates |
| Track F — Legal | Lawyer cost (one-time, founder) |
| Track G — A11y/UX | $0 — frontend-only |
| **Total MVP3 delta** | **$0/month infra** — stays within $20–30/month ceiling (Decision 7) |

---

## 6. Explicitly out of scope for MVP3

- User accounts / login / server-side persistent history (Decision 1).
- Any URL fetching, scraping, or Meta Graph API / oEmbed integration (Decision 5).
- Ads or tracking-based monetization.
- Custom Stripe/PayPal payment integration or paid subscription tiers.
- Native mobile app (Flutter) — revisit only if PWA + extension metrics show a mobile gap (§7).
- Full automated per-comment parsing with username extraction — segmentation uses neutral part labels only (Decision 6).
- Commenter-facing "nudge before you post" (Blueprint Phase 4).
- Research/NGO aggregate dashboards (Blueprint Phase 5).
- Languages beyond EN/FR unless explicitly approved under §7.

---

## 7. Deferred / needs explicit decision (not started without founder sign-off)

| # | Item | Notes |
|---|---|---|
| 1 | Third language (e.g., Spanish) | Viable if user base expands beyond Canada; adds copy + support content burden |
| 2 | Client-side session history depth | 3 results vs none — balance convenience vs sensitive content in browser memory |
| 3 | Browser extension (Track D) | Worth maintenance cost for solo founder? Gate on MVP3.2 repeat-usage metrics |
| 4 | oEmbed preview card (Blueprint Phase 2) | Display-only URL preview touches platform ToS — keep out unless lawyer approves |
| 5 | Meta Graph API (Blueprint Phase 3) | Too heavy for solo MVP3; defer to MVP4+ |
| 6 | Native Flutter app | Defer pending web/PWA usage data |

---

## 8. Success metrics for MVP3

Extends MVP2 §8 and Blueprint §9:

| Metric | Target signal |
|---|---|
| Segmentation fallback rate | <30% of multi-line pastes can't be split — if higher, UX/algorithm needs work |
| Segment breakdown expand rate | Users open breakdown on multi-segment pastes → feature is useful, not voyeuristic |
| Repeat checks per session | Increases vs MVP2 baseline (workflow improvements working) |
| Feedback accuracy themes | Fewer "wrong band" / "missed something" free-text comments after scoring_v2 |
| Thumbs-up ratio | Stable or improving after scoring_v2 ships |
| Misuse signals in feedback | No increase in voyeuristic-use comments after segmentation ships |
| Public launch readiness | ToS + Privacy Policy live; lawyer sign-off complete (Track F) |

---

## 9. Implementation notes for whoever builds this

- **Do not** persist raw pasted text, segment text, or user identifiers — segment breakdown is computed in-memory per request and returned in the response only; nothing new stored in `analyses` beyond existing aggregate fields.
- **Do not** surface commenter @handles in segment previews — normalization already masks handles as `[user]`; segment previews must use normalized text only.
- Cap segment moderation at **8 parts** per request; fall back to overall-only if natural split exceeds cap.
- Keep `scoring_version` in every `AnalyzeResponse` so clients and metrics can distinguish v1 vs v2 results.
- Follow bilingual (EN/FR) copy pattern in `frontend/src/App.tsx` (`t(en, fr)`) for all new UI strings.
- New backend modules follow existing patterns: pure functions in dedicated files, Pydantic schemas in `schemas.py`, orchestration in `main.py`.
- Crisis-tier and severe-result UX: donation block stays suppressed (MVP2 rule); Support Guides Hub link stays visible everywhere.

---

## 10. Changelog

| Date | Change |
|---|---|
| 2026-08-23 | Initial MVP3 roadmap locked. MVP3.1 development started (Track A, B, G). |
| 2026-08-23 | MVP3.1 code shipped: segmentation module, `segment_breakdown` API field, `scoring_v2` + `near_boundary`, results UI updates. |
| 2026-08-23 | MVP3.2 code shipped: paste quality helper, split input, session recap, situation prompts, action cards, copy summary, composer polish. |
| 2026-08-23 | MVP3.3 code shipped: Chrome/Edge extension (select → pre-fill), `/check` deep link, onboarding tip, character-count badge, results focus. |
| 2026-08-23 | MVP3.4 code shipped: full EN/FR support + summaries, locale persistence, expanded guides, offline SW v2, link-review checklist. |
| 2026-08-23 | MVP3 code complete: added Terms/Privacy draft placeholders; remaining founder items are lawyer review, optional store publish, third language. |

---

*This document is the locked reference for MVP3 scope. Any deviation should be a deliberate, logged decision in §10, not scope creep. Once MVP3 ships and validates, follow the same pattern — write `MVP4-ROADMAP.md` — rather than editing locked decisions retroactively.*
