/**
 * Minimal Chrome/Edge MV3 extension for Comment Climate Check (MVP3 Track D).
 *
 * Principle-safe: only opens the web app with user-selected text in the query
 * string. No DOM scraping, no content scripts, no platform monitoring.
 */

const DEFAULT_APP_BASE_URL = "http://localhost:5173";
const MENU_ID = "ccc-check-selection";
const MAX_TEXT_CHARS = 5000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Check with Comment Climate Check",
    contexts: ["selection"],
  });
});

async function getAppBaseUrl() {
  const stored = await chrome.storage.sync.get({ appBaseUrl: DEFAULT_APP_BASE_URL });
  const raw = (stored.appBaseUrl || DEFAULT_APP_BASE_URL).trim().replace(/\/+$/, "");
  return raw || DEFAULT_APP_BASE_URL;
}

function buildCheckUrl(baseUrl, selectedText) {
  const clipped = selectedText.trim().slice(0, MAX_TEXT_CHARS);
  const url = new URL("/check", `${baseUrl}/`);
  url.searchParams.set("text", clipped);
  return url.toString();
}

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ID) return;
  const selection = (info.selectionText || "").trim();
  if (!selection) return;

  const baseUrl = await getAppBaseUrl();
  const target = buildCheckUrl(baseUrl, selection);
  await chrome.tabs.create({ url: target });
});
