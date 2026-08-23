const DEFAULT_APP_BASE_URL = "http://localhost:5173";

const input = document.getElementById("appBaseUrl");
const status = document.getElementById("status");

chrome.storage.sync.get({ appBaseUrl: DEFAULT_APP_BASE_URL }, (stored) => {
  input.value = stored.appBaseUrl || DEFAULT_APP_BASE_URL;
});

document.getElementById("save").addEventListener("click", () => {
  const cleaned = (input.value || "").trim().replace(/\/+$/, "") || DEFAULT_APP_BASE_URL;
  chrome.storage.sync.set({ appBaseUrl: cleaned }, () => {
    status.textContent = "Saved.";
    input.value = cleaned;
  });
});
