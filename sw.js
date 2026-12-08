/* Network-first service worker for GitHub Pages.
   Live edits are picked up via version.json polling; this worker never caches version.json. */
const CACHE = 'zbll-trainer-pages-v6';
const PRECACHE = [
  './', './index.html', './style.css', './app.js', './data.js',
  './cube3d.js', './three.min.js',
  './reload.js', './migrate-config.js', './migrate.js', './manifest.webmanifest',
  './icon-192-v5.png', './icon-512-v5.png', './apple-touch-icon-v5.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  // Always go to the network for the version poll and any leftover server API paths
  if (path.endsWith('/version.json') || path.endsWith('version.json') || path.includes('/__')) return;
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req, { cache: 'no-store' });
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return fresh;
    } catch (err) {
      const cached = await caches.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const idx = await caches.match('./index.html') || await caches.match('./');
        if (idx) return idx;
      }
      throw err;
    }
  })());
});
