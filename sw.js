// Service worker: keeps a copy of the page, styles and scripts so the app
// opens without internet. Exchange rates are not handled here: script.js saves
// the last rates (with their date) in localStorage.
//
// Strategy: network first, so a new version is picked up right away; when the
// network fails (offline), the saved copy is served. Copies are stored without
// the ?v= query, so one copy per file is kept and always the newest.

const CACHE = 'currency-app-v1';
const APP_FILES = ['./', 'index.html', 'styles.css', 'display.js', 'i18n.js', 'script.js'];
const NETWORK_TIMEOUT_MS = 5000;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(APP_FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cacheKey(request) {
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  return url.href;
}

// Give up on a slow network after a few seconds and use the saved copy instead.
function fetchWithTimeout(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS);
    fetch(request).then(
      response => { clearTimeout(timer); resolve(response); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  // Only the app's own files; the rates API is left to the page.
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = cacheKey(request);
    try {
      const response = await fetchWithTimeout(request);
      if (response.ok) cache.put(key, response.clone());
      return response;
    } catch (e) {
      const saved = await cache.match(key);
      if (saved) return saved;
      if (request.mode === 'navigate') {
        const page = await cache.match(new URL('./', self.registration.scope).href)
          || await cache.match(new URL('index.html', self.registration.scope).href);
        if (page) return page;
      }
      throw e;
    }
  })());
});
