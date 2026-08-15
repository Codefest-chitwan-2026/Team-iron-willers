import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Warm the service-worker cache with every build chunk so 3D labs + games
// (dynamically imported modules) are available offline. Best-effort + low
// priority so it never blocks first render.
function warmOfflineCache() {
  if (!('serviceWorker' in navigator)) return;

  const warm = () => {
    if (!navigator.onLine) return;
    fetch('/assets-manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => {
        if (!m || !Array.isArray(m.urls)) return;
        m.urls.forEach((u) => {
          fetch(u, { cache: 'no-cache' }).catch(() => {});
        });
      })
      .catch(() => {});
  };

  const waitForControl = () => {
    if (navigator.serviceWorker.controller) return Promise.resolve();
    return new Promise((resolve) => {
      navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
      setTimeout(resolve, 6000);
    });
  };

  if (document.readyState === 'complete') {
    waitForControl().then(warm);
  } else {
    window.addEventListener('load', () => waitForControl().then(warm));
  }
  window.addEventListener('online', () => waitForControl().then(warm));
}
warmOfflineCache();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
