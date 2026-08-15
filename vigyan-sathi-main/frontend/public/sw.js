const SHELL_CACHE = 'vigyansathi-shell-v10';
const IMMUTABLE_CACHE = 'vigyansathi-assets-v10';

const mimeFor = (url) => {
  const p = url.pathname.toLowerCase();
  if (p.endsWith('.js') || p.endsWith('.mjs')) return 'text/javascript';
  if (p.endsWith('.css')) return 'text/css';
  if (p.endsWith('.html')) return 'text/html';
  if (p.endsWith('.json')) return 'application/json';
  if (p.endsWith('.svg')) return 'image/svg+xml';
  if (p.endsWith('.png')) return 'image/png';
  if (p.endsWith('.webp')) return 'image/webp';
  if (p.endsWith('.woff2')) return 'font/woff2';
  if (p.endsWith('.woff')) return 'font/woff';
  if (p.endsWith('.ico')) return 'image/x-icon';
  return 'text/plain';
};

// Install: precache the app shell (index.html + entry assets) and every
// hashed /assets file listed in the build-time manifest. This makes the whole
// app — including dynamically-imported 3D / scanner chunks — work offline on
// the very first visit after a deploy, with no MIME-type failures.
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precacheShell());
});

async function cachePut(url, cache) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (res.ok) cache.put(url, res.clone());
  } catch { /* offline during install — ignore */ }
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);

  const shell = ['/index.html', '/manifest.json', '/favicon.svg', '/icons.svg'];
  await Promise.all(shell.map((u) => cachePut(u, cache)));

  try {
    const res = await fetch('/assets-manifest.json', { cache: 'no-cache' });
    if (res.ok) {
      const manifest = await res.json();
      cache.put('/assets-manifest.json', res.clone());
      const assetCache = await caches.open(IMMUTABLE_CACHE);
      await Promise.all((manifest.urls || []).map((u) => cachePut(u, assetCache)));
    }
  } catch { /* no manifest (e.g. local dev) — skip */ }
}

// Activate: drop only unknown caches. caches prefixed with "vigyansathi-"
// are kept so old builds' chunks can still serve as offline fallback.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== IMMUTABLE_CACHE && !k.startsWith('vigyansathi-'))
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function fallbackAcrossCaches(request, url) {
  const keys = await caches.keys();
  for (const k of keys) {
    const hit = await caches.match(request, { cacheName: k });
    if (hit) return hit;
  }
  // Never return an empty 200 for modules — that triggers the
  // "Expected a JavaScript module script but MIME type is text/plain" error.
  return new Response('', {
    status: 404,
    headers: { 'Content-Type': mimeFor(url) },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept: localhost, vite HMR, third-party origins (incl. analytics)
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
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, c));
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

  // Hashed static assets: cache-first, background refresh when online.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cache = await caches.open(IMMUTABLE_CACHE);
      const hit = await cache.match(request);
      if (hit) {
        fetch(request)
          .then((res) => { if (res.ok) cache.put(request, res.clone()); })
          .catch(() => {});
        return hit;
      }
      try {
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      } catch {
        return fallbackAcrossCaches(request, url);
      }
    })());
    return;
  }

  // Everything else same-origin (shell, navigation): network-first, cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const c = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(request, c));
        }
        return res;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;

          if (request.mode === 'navigate') {
            return caches.match('/index.html').then((idx) => idx || caches.match('/'));
          }

          return new Response('', {
            status: 404,
            headers: { 'Content-Type': mimeFor(url) },
          });
        })
      )
  );
});