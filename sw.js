// ============================================================================
// SERVICE WORKER AUTO-UPDATE (NETWORK-FIRST STRICT) UNTUK GITHUB PAGES
// ============================================================================
const CACHE_NAME = 'ular-tangga-3d-v91';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './data.js',
  './world.js',
  './characters.js',
  './game.js',
  './ui-battle.js',
  './battle-ctr.js',
  './fx-gameplay.js',
  './gameplay-extras.js',
  './battle-shop.js',
  './arena-race.js',
  './characters-upgrade.js',
  './characters-polish.js',
  './mabar.js',
  './manifest.json',
  './icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' }))))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          if (!url.searchParams.has('upd') && !url.searchParams.has('cek')) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
