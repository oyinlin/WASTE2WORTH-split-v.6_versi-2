/* ============================================
   PWA v5 - daftar service worker & ajakan pasang aplikasi
   ============================================ */
(function () {
  const ROOT = window.SITE_ROOT || './';

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => { /* abaikan: situs tetap jalan tanpa offline */ });
    });
  }

  // Ajakan pasang aplikasi (hanya bila browser mengizinkan), tidak diulang selama 7 hari setelah ditutup
  let tunda = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); tunda = e;
    const ditutup = Number(localStorage.getItem('w2w_pwa_tutup') || 0);
    if (Date.now() - ditutup < 7 * 24 * 3600 * 1000) return;
    if (document.querySelector('.pwa-banner')) return;
    const b = document.createElement('div');
    b.className = 'pwa-banner'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Pasang aplikasi');
    b.innerHTML = '<img src="' + ROOT + 'gambar/ikon/icon-192.png" alt=""><div><strong>Pasang Waste2Worth</strong>Akses lebih cepat dari layar utama.</div>' +
      '<button type="button" class="pwa-pasang">Pasang</button><button type="button" class="pwa-tutup" aria-label="Tutup"><i class="fas fa-times"></i></button>';
    document.body.appendChild(b);
    b.querySelector('.pwa-pasang').addEventListener('click', async () => {
      b.remove(); if (!tunda) return;
      tunda.prompt(); await tunda.userChoice.catch(() => {}); tunda = null;
    });
    b.querySelector('.pwa-tutup').addEventListener('click', () => { localStorage.setItem('w2w_pwa_tutup', String(Date.now())); b.remove(); });
  });
  window.addEventListener('appinstalled', () => { document.querySelector('.pwa-banner')?.remove(); if (window.Toast) Toast.show('Waste2Worth terpasang di perangkatmu', 'success'); });
})();
