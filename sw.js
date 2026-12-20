// =========================================================================
// SW.JS — SERVICE WORKER ULAR TANGGA 3D (NETWORK-FIRST + AUTO CLEAN CACHE)
// =========================================================================
const CACHE_NAME = 'ular-tangga-3d-v137';
const ASSETS = [
  './',
  './index.html',
  './monopoli.html',
  './monopoli-data.js',
  './monopoli-chars.js',
  './monopoli-world.js',
  './monopoli-game.js',
  './monopoli-mabar.js',
  './style.css',
  './data.js',
  './world.js',
  './characters.js',
  './game.js',
  './ui-battle.js',
  './battle-ctr.js',
  './arena-mechanics.js',
  './fx-gameplay.js',
  './arena-race.js',
  './characters-upgrade.js',
  './characters-polish.js',
  './transformers-upgrade.js',
  './heroes-upgrade.js',
  './gameplay-extras.js',
  './battle-shop.js',
  './comfort-cam.js',
  './dice-arenas.js',
  './mabar.js',
  './tekken-battle-perf.js',
  './track-shapes.js',
  './acrobatic-moves.js',
  './justice-league.js',
  './perf-booster.js',
  './manifest.json',
  './icon.png'
];

// 1. Install: simpan semua aset secara aman & langsung aktifkan SW baru
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        ASSETS.map((url) =>
          fetch(url, { cache: 'no-cache' })
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      )
    )
  );
});

// 2. Activate: hapus seluruh cache versi lama & ambil alih halaman aktif
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 3. Fetch: Network-First untuk file lokal (update cepat, tetap jalan offline)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Biarkan Firebase, CDN (Three.js/Tailwind/Font), & request cek versi lewat langsung
  if (url.origin !== self.location.origin || url.searchParams.has('cek')) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          const cleanUrl = url.pathname;
          caches.open(CACHE_NAME).then((cache) => cache.put(cleanUrl, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'Offline' });
        })
      )
  );
});
