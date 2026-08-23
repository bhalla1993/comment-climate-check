import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

import "./styles.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Minimal app-shell caching for PWA installability. Failures here are
// non-fatal — the app works fully without offline support.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Ignore: offline caching is a nice-to-have, not a requirement.
    });
  });
}

