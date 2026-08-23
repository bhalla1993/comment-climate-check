## Comment Climate Check (MVP1)

A web-only, paste-only tool that estimates the emotional/hate impact of social media post text and comments the user chooses to paste, and responds with a supportive, mental-health-oriented result — never a legal judgment, never a scrape of the user's account.

This repository now contains both the **implementation** and the original **design documentation**.

### Repository structure

- `backend/` – FastAPI backend, scoring engine, OpenAI moderation adapter, and Postgres/SQLite persistence.
- `frontend/` – Vite + React single-page app (EN/FR), talking to the backend over HTTP.
- `docs/` – Product, architecture, and scoring design documents for MVP1.

---

## Getting started (local development)

### Prerequisites

- **Backend**
  - Python 3.11+ (tested with 3.12)
  - Optional: Postgres for production-like environments (SQLite is used by default for local dev).
- **Frontend**
  - Node.js 18+ (or 20+) and npm

You will run the backend and frontend as two separate processes.

### 1. Backend – FastAPI service

From the `backend/` directory:

1. **Create and activate a virtual environment** (recommended):

   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate  # Windows: .venv\Scripts\activate
   ```

2. **Install dependencies**:

   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment variables** (for local dev you can use `.env` in `backend/`):

   Required values:

   - `OPENAI_API_KEY` – API key used by the OpenAI Moderation API.
   - `ENVIRONMENT` – one of `dev`, `staging`, `prod` (defaults to `dev`).
   - `RELEASE_VERSION` – free-form version string for `/healthz` (e.g. `backend-1.0.0`).
   - `DATABASE_URL` – SQLAlchemy-style URL. Defaults to `sqlite:///./app.db` if not set.

   Optional (MVP2):

   - `METRICS_ACCESS_TOKEN` – bearer token required to call `GET /metrics/summary`. If unset, the founder dashboard endpoint is disabled (returns `503`). Generate a long random string (e.g. `openssl rand -hex 32`) and keep it secret.
   - `ALLOWED_ORIGINS` – comma-separated list of frontend origins allowed via CORS (e.g. `https://commentclimatecheck.com,https://www.commentclimatecheck.com`). Defaults to `*`, which is fine for local dev but **should be set explicitly in production**.

   Example `.env` for local SQLite:

   ```env
   OPENAI_API_KEY=your-openai-key
   ENVIRONMENT=dev
   RELEASE_VERSION=backend-1.0.0
   # DATABASE_URL=sqlite:///./app.db  # default
   METRICS_ACCESS_TOKEN=replace-with-a-long-random-string
   # ALLOWED_ORIGINS=https://your-frontend-domain.com  # tighten in production
   ```

4. **Run the API with Uvicorn**:

   ```bash
   uvicorn app.main:get_app --host 0.0.0.0 --port 8000 --reload
   ```

   This will:

   - Initialize the database (create `analyses` and `feedback` tables).
   - Expose the following endpoints:
     - `POST /analyze`
     - `POST /feedback`
     - `GET /healthz`
     - `GET /metrics/summary` (requires `Authorization: Bearer <METRICS_ACCESS_TOKEN>`; used by the founder dashboard)

5. **Quick health check**:

   - Open `http://localhost:8000/healthz` in a browser or:

     ```bash
     curl http://localhost:8000/healthz
     ```

   - You should see a JSON response with `status: "ok"` and `moderation_up: true` (once the first moderation call succeeds).

### 2. Frontend – Vite + React app

From the `frontend/` directory:

1. **Install dependencies**:

   ```bash
   cd frontend
   npm install
   ```

2. **Configure the backend API URL**:

   The frontend reads `VITE_API_BASE_URL` from environment variables. For local dev, create `frontend/.env.local`:

   ```env
   VITE_API_BASE_URL=http://localhost:8000
   # Optional (MVP2): shows a Ko-fi link next to GitHub Sponsors in the footer.
   # VITE_KOFI_URL=https://ko-fi.com/your-page
   ```

3. **Run the dev server**:

   ```bash
   npm run dev
   ```

   By default Vite serves the app on `http://localhost:5173`. The UI will call the backend at `VITE_API_BASE_URL` for:

   - `POST /analyze` – to get the severity band, score, and support content.
   - `POST /feedback` – to send optional feedback about how accurate/helpful the response was.

4. **Build for production**:

   ```bash
   npm run build
   npm run preview  # optional: serve the built bundle locally
   ```

   The production bundle is emitted to `frontend/dist/` and can be deployed to any static hosting (e.g. Vercel, Netlify, S3+CloudFront).

---

## Design docs (MVP1)

The design documents remain the source of truth for scope and constraints. Read them in this order:

1. [`docs/MVP-BLUEPRINT.md`](docs/MVP-BLUEPRINT.md) — **master scope document.** Product vision, locked principles, legal/ethical constraints, MVP1 feature scope (in/out), UX flow, architecture overview, cost, risks, and roadmap. If anything below seems to conflict with this file, this file wins.
2. [`docs/BACKEND_API_PLANNING.md`](docs/BACKEND_API_PLANNING.md) — FastAPI endpoint contracts (`/analyze`, `/feedback`, `/healthz`), request/response schemas, moderation adapter design, database schema, deployment plan.
3. [`docs/SCORING_ENGINE_DESIGN.md`](docs/SCORING_ENGINE_DESIGN.md) — how the Hate/Impact Score (`scoring_v1`) is calculated from OpenAI Moderation output, severity bands, crisis-tier logic, and testing strategy.
4. [`docs/FRONTEND_MVP_STRUCTURE.md`](docs/FRONTEND_MVP_STRUCTURE.md) — Vite + React page/component structure, state management, API integration, accessibility, i18n (EN/FR), and PWA configuration.
5. [`docs/MVP1-ALIGNMENT-REVIEW.md`](docs/MVP1-ALIGNMENT-REVIEW.md) — cross-document review confirming the above four docs are consistent with each other and with the master blueprint. Verdict: **Ready to Build.**
6. [`docs/MVP2-ROADMAP.md`](docs/MVP2-ROADMAP.md) — **MVP2 scope document.** Locked decisions, feature tracks (UX polish, feature depth, accessibility, operational maturity, sustainability/monetization, PWA polish), sequencing, cost impact, and what stays explicitly out of scope. Start here for any MVP2 work.
7. [`docs/MVP3-ROADMAP.md`](docs/MVP3-ROADMAP.md) — **MVP3 scope document.** Clarity & workflow phase: per-segment breakdown, scoring_v2, paste workflow refinements, browser extension (gated), support depth, and legal launch readiness. Start here for any MVP3 work.
8. [`docs/GUIDES-LINK-REVIEW.md`](docs/GUIDES-LINK-REVIEW.md) — Founder checklist for periodically reviewing Support Guides Hub links.

### Browser extension (optional, MVP3)

A minimal Chrome/Edge extension lives in [`extension/`](extension/). It adds a context-menu action: select text → open the web app with that text pre-filled. See [`extension/README.md`](extension/README.md) for load-unpacked instructions. It never scrapes pages or injects into social apps.

---

## Non-negotiable constraints (see blueprint §1 for full list)

- **Paste-only.** No URL fetching, no scraping, no Meta/Instagram/Facebook API calls of any kind in MVP1.
- **No accounts, no tracking.** Every request is stateless; no sessions, no behavioral profiling.
- **Non-legal, non-political.** Never claim to detect "hate crimes" or anything illegal — this is an AI-estimated emotional-risk signal only.
- **Victim-focused.** Never expose, rank, or shame commenters. Every result pairs a score with supportive content.
- **Privacy by design.** Raw pasted text is never persisted to disk; only score, band, categories, and similar non-identifying metadata are stored.

---

## Tech stack (MVP1)

| Layer | Choice |
|---|---|
| Backend | Python, FastAPI |
| AI moderation | OpenAI Moderation API (`omni-moderation-latest`) |
| Database | SQLite (local dev) / Postgres (managed, small tier for production) |
| Frontend | Vite + React, installable PWA, web-only (no native app in MVP1) |
| Backend hosting | Railway or Render (or any ASGI-capable host) |
| Frontend hosting | Vercel or Netlify (or any static host) |

---

## Implementation notes

- The backend enforces:
  - Maximum pasted text length (`max_pasted_chars`, currently 5000).
  - Attestation that the user is reading their own post or supporting someone directly affected.
  - No persistence of raw pasted text; only scores and non-identifying metadata are stored in `analyses` and `feedback` tables.
- The scoring engine is implemented as `scoring_v1` and exposed as `SCORING_VERSION` in API responses, so clients can understand how results were generated.
- The frontend is bilingual (EN/FR) and intentionally emphasizes support, privacy, and non-legal framing in all copy.

Any new feature idea not already listed in `MVP-BLUEPRINT.md` §4.1 belongs in §10 (Roadmap) as a future phase — not in MVP1.
