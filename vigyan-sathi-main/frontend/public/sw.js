const CACHE_NAME = 'vigyansathi-v8';

// Install: activate immediately
self.addEventListener('install', () => self.skipWaiting());

// Activate: purge old caches, claim clients
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept: localhost, vite HMR, third-party origins
  if (
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1' ||
    url.pathname.includes('@vite') ||
    url.origin !== self.location.origin
  ) {
    return; // don't call event.respondWith — browser handles natively
  }

  // API: network-first, cache fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const c = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, c));
          }
          return res;
        })
        .catch(() =>
          caches.match(request).then((cached) =>
            cached ||
            new Response(JSON.stringify({ error: 'Offline – API unavailable' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            })
          )
        )
    );
    return;
  }

  // All other same-origin requests: network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const c = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, c));
        }
        return res;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;

          // SPA navigation fallback
          if (request.mode === 'navigate') {
            return caches.match('/index.html').then((idx) => idx || caches.match('/'));
          }

          // For non-navigation assets with no cache: return an empty response
          // instead of re-fetching (which would throw again while offline).
          return new Response('', { status: 200 });
        })
      )
  );
});
