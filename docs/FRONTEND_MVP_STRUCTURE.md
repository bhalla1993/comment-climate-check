## FRONTEND_MVP_STRUCTURE.md – Comment Climate Check (MVP1)

### 1. Frontend Philosophy

**Calm tone**

- Use **soft, neutral colors** (avoid harsh reds or flashing animations, especially for high/severe states).
- UI copy should be **validating, non-judgmental, and non-alarmist** (e.g., “This may feel heavy” instead of “Danger!”).
- Avoid language that labels people; focus on **how content may feel** to the user.

**Psychological safety**

- Results are always paired with **supportive content**, never a bare score.
- Users are reminded they can **step away**, mute notifications, and seek human support.
- High/Severe states and self-harm signals always surface **crisis resources** clearly but calmly.
- No gamification or “score as trophy” affordances; the design discourages voyeurism.

**Mobile-first**

- Layouts designed first for **narrow viewports** (320–414px width), then scaled up.
- Large tap targets, single-column layouts, and minimal required inputs.
- Pasted-text textarea optimized for mobile: comfortable size, clear label, and helpful placeholder.

**PWA installability**

- The app should feel “app-like” on mobile:
  - Full-screen, no browser chrome when installed.
  - App icon and name clearly communicate supportive purpose.
- PWA install prompts are **gentle and optional**, surfaced only after the user's first successful analysis, not on first visit, and not repeated on later sessions once dismissed.

---

### 2. Page Structure

MVP1 uses a **simple three-page structure**, plus lightweight overlays.

**2.1 Landing page (`/`)**

- Hero section:
  - Short explanation of what Comment Climate Check does.
  - Emphasis on **supporting your wellbeing**, not judging others.
- Key value bullets:
  - “Estimate how emotionally heavy a thread might feel.”
  - “Get gentle support and coping suggestions.”
  - “We never scrape your social media — you paste what you want us to see.”
- Clear call-to-action (CTA): “Paste text to check comments” → navigates to Input page.
- Short FAQ/ethics block:
  - “Not a legal tool.”
  - “Not a moderation or reporting tool.”
  - “Not therapy or a crisis service.”

**2.2 Input page (`/check` or similar)**

- Core elements:
  - Optional “context label” input (short text, length-capped, with helper text discouraging naming specific people).
  - Required pasted-text textarea with descriptive label.
  - Optional region toggle: “Are you located in Canada?” (Yes / No / Prefer not to say) — used only to select appropriate crisis resources if needed; not stored as tracking data, not required to proceed.
  - Self-attestation checkbox: “This is my post, or I’m supporting someone directly affected by it.” (Required — submit stays disabled until checked; the backend independently enforces this too.)
  - Primary button: “Check comment climate.”
- UX details:
  - Disabled submit until required fields + attestation checked.
  - Short helper text under textarea:
    - e.g., “You can paste a post and a few comments you’d like us to consider.”

**2.3 Results page**

- Sections:
  - **Header summary**:
    - Severity band label and visual indicator (color band/scale; calm palette).
    - Short plain-language summary line.
    - If the API response's `crisis_tier` field is `true`, render a distinct (still calm, non-alarming) crisis-tier treatment regardless of the numeric band, ensuring crisis resources are impossible to miss.
  - **Score detail**:
    - Optional reveal for numeric score (e.g., “See more details”), not front-and-center.
    - Top contributing categories as chips (e.g., “Identity-based insults”, “Harassment/abuse”).
  - **“How we calculated this” explanation**:
    - A dedicated, clearly-labeled link or expandable section (e.g., within `ScoreDetails`) that explains, in plain language, how the band and categories were derived, and surfaces the `scoring_version` for transparency. This is a required element of the Results page, not optional polish.
  - **Support content block**:
    - Title, 1–3 short paragraphs, suggested actions.
    - Crisis resources if applicable, selected using the region preference captured on the Input page.
  - **Feedback UI**:
    - Thumbs up/down + optional text area for comments (collapsed by default).
  - **Secondary actions**:
    - “Check another text” link/button.
    - Optional privacy reminder (“We don’t store what you paste long term.”).

**2.4 Feedback UI**

- Positioned near the bottom of the Results page so it does not interrupt initial reading.
- Simple pattern:
  - Two icon buttons: 👍 “Helpful” | 👎 “Not quite right”.
  - Optional textarea that expands on click: “Anything you’d like to tell us?”.
- Clear UX:
  - On submit, replace with short thank-you message; no need to show server response details.

**2.5 PWA install prompt**

- Displayed after the user's **first** successful analysis only, on mobile browsers where PWA install is supported.
- Shown as a small, non-modal banner:
  - “Use this tool like an app? Add Comment Climate Check to your home screen.”
  - “Not now” / “Add” options, with “Not now” easily accessible.
- The dismissal choice (“Not now” or “Add”) is remembered via local storage so the prompt does not reappear on subsequent analyses or visits.
- Never blocks core flows (input/result).

---

### 3. Component Architecture (React + Vite)

MVP1 can use a **shallow component tree**; no need for heavy abstraction.

**3.1 High-level layout**

- `AppShell`:
  - Top-level layout (header/logo, main content area, footer).
  - Provides language toggle, basic navigation, and global styles.
- Route components:
  - `LandingPage`
  - `CheckPage` (Input)
  - `ResultsPage`

**3.2 Input components**

- `TextInputLabel` (for optional context label; enforces the backend's 200-character cap and shows helper text discouraging naming specific people).
- `PastedTextArea`:
  - Multi-line text area with character count (enforcing the backend's 5,000-character limit) and helper text.
- `RegionToggle`:
  - Optional Yes/No/Prefer-not-to-say control for the `region` field, with a short explanation that it's only used to pick relevant crisis resources.
- `AttestationCheckbox`:
  - Boolean toggle with clear, short explanation.
- `PrimaryButton`:
  - Shared styled button for primary actions (e.g., “Check comment climate”).

**3.3 Result components**

- `SeverityHeader`:
  - Displays severity band label + visual indicator.
  - Optionally includes short summary line.
- `ScoreDetails`:
  - Collapsible section for numeric score and explanation of what it means.
  - Includes the **“How we calculated this”** explanation content, referencing `scoring_version` and `top_categories`, so the transparency element from the Blueprint's locked UX flow has a concrete home in the component tree.
- `TopCategoriesChips`:
  - Renders top categories as accessible chips/pills with text labels.

**3.4 Support content block**

- `SupportContentBlock`:
  - Receives title, paragraphs, suggested actions, crisis resources.
  - Renders:
    - Section title.
    - 1–3 paragraphs.
    - Bulleted list of suggested actions.
    - Highlighted crisis resources if present (distinct but calm styling).

**3.5 Severity band visual system**

- Define a small, fixed set of visual variants keyed by band:
  - `low`: soft green/blue tone.
  - `moderate`: calm yellow/amber tone.
  - `high`: muted orange/red (not neon or flashing).
  - `severe`: stronger but still non-panicky red tone.
- Variants used consistently across:
  - `SeverityHeader` background/indicator.
  - Accent border on the support block.
  - Small pill/badge near band label.

---

### 4. State Management Strategy

- **Local component state only** for MVP1:
  - Input form values (label, pasted text, attestation).
  - API request status (idle/loading/success/error).
  - Latest analysis result (kept in `CheckPage` or `ResultsPage` state and/or via URL navigation state).
  - Language selection (can be top-level state or simple context).
- No global store (Redux, Zustand, etc.) needed for MVP1.
- Simple navigation pattern:
  - After successful `/analyze`, navigate to Results page with result data passed via state or via a dedicated client-side store (simple hook or context).

---

### 5. API Integration Layer

Create a minimal **API client module** to encapsulate HTTP calls (even though you are not writing real code here, the structure is conceptual).

**5.1 `POST /analyze`**

- Called from Input page on form submit.
- Request body:
  - `pasted_text` (validated client-side to be ≤ 5,000 characters before submit)
  - `label`
  - `locale` (selected or auto-detected)
  - `region` (from the optional `RegionToggle`, may be omitted)
  - `attestation` object (submit is disabled until checked; the backend independently re-validates this)
- UI behavior:
  - Disable submit while loading.
  - Show a non-intrusive loading indicator (e.g., spinner or “Checking comment climate…” text).
  - On success: navigate to Results page with returned data.
  - On failure: show error message with a retry option.

**5.2 `POST /feedback`**

- Called from Results page when user submits feedback.
- Request body:
  - `analysis_id`
  - `helpful`
  - `comment` (if provided)
- UI behavior:
  - On submit, optimistically show “Thanks for your feedback” and mute further input.
  - Errors should not block the user from using the rest of the page; at worst, log silently and avoid repetitive prompts.

---

### 6. Error Handling & UX Microcopy

**Types of errors:**

- Validation errors (frontend): empty paste, no attestation, text too long.
- API errors: network issues, server errors, moderation service downtime.

**Guidelines:**

- Messages should be:
  - Short.
  - Clear.
  - Non-blaming.
- Examples:
  - Validation: “Please paste some text before we can check it.”
  - Length: “This is longer than we can safely process at once. Try pasting a smaller part of the thread.”
  - Network/server: “We couldn’t complete the check right now. Your internet connection or our service might be having a moment. You can try again in a little while.”
- Never imply that the user did something wrong by asking for help or by sharing their experience.

---

### 7. Accessibility & Inclusive Design

- **Semantic structure**:
  - Use proper headings, landmarks (`main`, `header`, `footer`), and list elements for support content.
- **Keyboard navigation**:
  - All interactive elements reachable via keyboard.
  - Visible focus states.
- **Color contrast**:
  - Severity colors meet WCAG AA contrast requirements against backgrounds and text.
- **ARIA & labeling**:
  - Inputs have `aria-label` or visible labels.
  - Severity band indicators have textual equivalents (not color-only).
- **Cognitive load**:
  - Short sentences.
  - Clear grouping.
  - Avoid dense walls of text.
- **Trauma sensitivity**:
  - Avoid graphic descriptions or explicit slurs in UI text; if examples are ever needed in future, keep them opt-in and clearly marked.

---

### 8. Multi-Language Support (English + French)

- Use a simple **i18n layer** with message keys:
  - e.g., `copy.landing.title`, `copy.input.placeholder`, `copy.results.summary.high_identity`.
- Provide translations for:
  - All static UI text.
  - Error messages.
  - Support content templates (title, paragraphs, suggested actions, crisis resources text).
- Language selection:
  - Top-level toggle (e.g., EN / FR) visible in the header.
  - Store choice in local state and browser storage (e.g., localStorage) for future visits.
- Fallback:
  - If a key is missing in FR, fall back to EN for that key, while logging internally for fix.

---

### 9. PWA Configuration

MVP1 PWA requirements:

- **Web App Manifest**:
  - `name`, `short_name`, `icons`, `start_url`, `display: "standalone"`, `theme_color`, `background_color`.
- **Service worker**:
  - Basic offline support (cache shell + static assets).
  - No aggressive caching of API responses (especially not storing sensitive result data).
- **Installability**:
  - Ensure Lighthouse PWA checks pass (manifest linked, HTTPS, service worker, etc.).
- **Privacy**:
  - Do not cache user-pasted content in storage beyond what the browser naturally holds in form fields during a session.

---

### 10. Deployment Plan (Vercel/Netlify)

- **Platform**: Vercel or Netlify free tier.
- **Build**:
  - Standard Vite build command (configured in project settings).
- **Environment configuration**:
  - Single `API_BASE_URL` environment variable pointing to the FastAPI backend.
  - Use environment-specific values for staging vs production (optional).
- **Routing**:
  - Configure SPA fallback to `index.html` for client-side routes (`/`, `/check`, `/results`).
- **Security headers**:
  - Basic Content Security Policy (CSP) restricting external scripts and iframes.
  - HTTPS enforced by platform.

---

### 11. Risks & Mitigations

| Risk | Description | Mitigation |
|---|---|---|
| Pasting friction | Users find copying and pasting multiple comments awkward on mobile | Clear instructions; mobile-first textarea; future phases may add Web Share Target or other conveniences |
| Misinterpretation of bands | Users may overread a “High” score as legal judgment | Copy and UI always frame results as emotional risk, not legal; provide “How this works” explanation |
| Overwhelming UI | Too much text or complexity on Results page | Keep layout simple, use collapsible sections for details and explanations |
| Accessibility gaps | Non-compliant colors or missing labels | Run accessibility checks (manual + automated), fix before beta |
| PWA confusion | Users think PWA is a full offline app | Make no offline guarantees; copy focuses on convenience (“Add to home screen”) rather than offline claims |

---

### 12. Future Extensibility (Phase 2+)

The frontend architecture should allow for gradual growth without rewrites:

- **Additional pages**:
  - “How it works” page with more detailed explanations.
  - “Resources” page for mental health and digital safety content.
- **Saved history (with accounts)**:
  - Later, if user accounts are added, existing components can be wrapped in authenticated layouts without major refactors.
- **Browser extension / share flows**:
  - Design components to be portable so they can be reused inside an extension UI or embedded view.
- **More languages**:
  - The existing i18n key-based system can be expanded to additional locales beyond EN/FR.
- **Richer visualizations**:
  - Charts or timelines in future versions can be added to the Results page as optional sections, without changing the core band + support layout.

This document is intended to guide the initial React + Vite implementation of the Comment Climate Check frontend for MVP1, aligned with the overarching MVP blueprint and backend API planning documents.

---

### Revision Note

Updated per `MVP1-ALIGNMENT-REVIEW.md`: restored the "How we calculated this" transparency element (now part of `ScoreDetails`) that had been dropped from the page structure, added an optional `RegionToggle` component and request field to support locale-appropriate crisis resources, added `crisis_tier`-aware rendering in the Results header, tightened the PWA install prompt to trigger only after the first successful analysis with a remembered dismissal, and reflected the backend's 5,000-character input limit and server-side attestation enforcement.

