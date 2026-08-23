// App-shell + guides offline support for Comment Climate Check (MVP3.4).
// Goals:
// - Keep the PWA installable
// - Let the static shell and Support Guides Hub open offline after a prior visit
// - NEVER cache API responses (/analyze, /feedback, /metrics, /healthz)
// - NEVER cache pasted user text (API bodies are not intercepted for caching)
const CACHE_NAME = "ccc-shell-v2";
const APP_SHELL = ["/", "/index.html", "/favicon.svg", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => {
        // Best-effort: don't block install if a shell asset is unavailable.
      }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isApiPath(pathname) {
  return (
    pathname.startsWith("/analyze") ||
    pathname.startsWith("/feedback") ||
    pathname.startsWith("/metrics") ||
    pathname.startsWith("/healthz") ||
    pathname.startsWith("/api")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // Never cache backend/API traffic.
  if (isApiPath(url.pathname)) {
    return;
  }

  // Navigations (and SPA deep links like /check): network first, fall back to shell.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match("/index.html").then((cached) => cached || caches.match("/"))),
    );
    return;
  }

  // Static assets (JS/CSS/icons): cache-first, then network and store.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request)
        .then((response) => {
          if (response && response.ok && (url.pathname.startsWith("/assets/") || url.pathname.endsWith(".svg") || url.pathname.endsWith(".webmanifest") || url.pathname.endsWith(".js") || url.pathname.endsWith(".css"))) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
    }),
  );
});
