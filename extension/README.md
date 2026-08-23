# Browser extension (MVP3 Track D)

Minimal Chrome / Edge extension that lets you **select text** on any page and open Comment Climate Check with that text pre-filled in the composer.

## What it does

- Right-click selected text → **Check with Comment Climate Check**
- Opens your web app at `/check?text=...`
- Same attestation, privacy, and non-legal framing as the web app

## What it never does

- No automatic scraping
- No content scripts injected into Instagram / Facebook / other sites
- No background monitoring of pages or accounts
- No storage of selected text inside the extension (text only travels in the URL query to the app you control)

## Load unpacked (local development)

1. Start the frontend (`npm run dev` in `frontend/`) so `http://localhost:5173` is up.
2. Open Chrome or Edge → `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this `extension/` folder.
5. Optional: open **Extension options** and confirm App base URL is `http://localhost:5173` (or your deployed frontend origin).

## Production

Set the extension’s App base URL to your live frontend origin (e.g. `https://your-domain.com`) before sharing the unpacked build or publishing to a store.

Chrome Web Store listing requires a one-time developer registration fee (~USD $5). Publishing is optional for MVP3 — unpacked install is enough for closed beta.
