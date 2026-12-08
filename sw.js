// ============================================================================
// SERVICE WORKER AUTO-UPDATE (NETWORK-FIRST) UNTUK GITHUB PAGES
// ============================================================================
const CACHE_NAME = 'ular-tangga-3d-v4';
const ASSETS = ['./', './index.html', './manifest.json', './icon.png'];

// 1. Install: simpan aset inti dan langsung aktif tanpa menunggu tab lama ditutup
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// 2. Activate: bersihkan cache versi lama dan ambil alih kontrol halaman segera
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 3. Fetch (Network-First): selalu cek versi terbaru di GitHub dulu saat online.
//    Jika berhasil, cache otomatis diperbarui; jika offline, baru pakai cache.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  // Terapkan Network-First khusus untuk file game di domain GitHub Pages sendiri
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});