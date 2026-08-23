const DEFAULT_APP_BASE_URL = "http://localhost:5173";

async function getAppBaseUrl() {
  const stored = await chrome.storage.sync.get({ appBaseUrl: DEFAULT_APP_BASE_URL });
  return (stored.appBaseUrl || DEFAULT_APP_BASE_URL).trim().replace(/\/+$/, "") || DEFAULT_APP_BASE_URL;
}

document.getElementById("open-app").addEventListener("click", async () => {
  const baseUrl = await getAppBaseUrl();
  await chrome.tabs.create({ url: baseUrl });
  window.close();
});

document.getElementById("open-options").addEventListener("click", async () => {
  await chrome.runtime.openOptionsPage();
});
