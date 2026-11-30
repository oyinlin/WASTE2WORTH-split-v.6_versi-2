/* ============================================
   SERVICE WORKER v5 - Waste2Worth
   - Halaman, CSS, JS : jaringan dulu (selalu terbaru), cadangan dari cache saat offline
   - Gambar & font    : cache dulu (hemat data)
   - Video & non-GET  : tidak disentuh
   Ubah VERSI setiap rilis agar cache lama dibersihkan.
   ============================================ */
const VERSI = 'w2w-v6-1';
const INTI = [
  './', './index.html', './offline.html', './manifest.webmanifest',
  './css/common.css', './css/nav.css', './css/v4.css', './css/v5.css', './css/v6.css', './css/dark.css',
  './js/common.js', './js/v4-effects.js', './js/tema.js',
  './gambar/favicon.svg', './gambar/ikon/icon-192.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then(c => Promise.allSettled(INTI.map(u => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const simpan = (req, res) => {
  if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
    const salinan = res.clone();
    caches.open(VERSI).then(c => c.put(req, salinan));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;
  if (/\.(mp4|webm|mov)$/i.test(url.pathname) || req.headers.has('range')) return;

  const samaAsal = url.origin === self.location.origin;
  const gambarFont = req.destination === 'image' || req.destination === 'font' ||
    /fonts\.(gstatic|googleapis)\.com|cdnjs\.cloudflare\.com/.test(url.hostname);

  // Navigasi halaman: jaringan dulu, lalu cache, lalu halaman offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => simpan(req, res))
        .catch(() => caches.match(req).then(r => r || caches.match('./offline.html')))
    );
    return;
  }

  if (gambarFont) {
    e.respondWith(
      caches.match(req).then(r => r || fetch(req).then(res => simpan(req, res)).catch(() => r))
    );
    return;
  }

  if (samaAsal) {
    e.respondWith(fetch(req).then(res => simpan(req, res)).catch(() => caches.match(req)));
  }
});
