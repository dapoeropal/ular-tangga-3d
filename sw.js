// ============================================================================
// SERVICE WORKER AUTO-UPDATE (NETWORK-FIRST STRICT) UNTUK GITHUB PAGES
// ============================================================================
const CACHE_NAME = 'ular-tangga-3d-v5';
const ASSETS = ['./', './index.html', './manifest.json', './icon.png'];

// 1. Install: paksa ambil aset terbaru dari server (bukan dari HTTP cache)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })))
      )
    )
  );
  self.skipWaiting();
});

// 2. Activate: bersihkan semua cache versi lama lalu langsung kontrol halaman
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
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

// 3. Fetch (Network-First Strict): selalu cek file terbaru di GitHub saat online
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          // Jangan simpan URL dengan parameter ?upd= / ?cek= sebagai duplikat cache
          if (!url.searchParams.has('upd') && !url.searchParams.has('cek')) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});