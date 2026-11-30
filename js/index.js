/* ============================================
   INDEX JS - Khusus Beranda
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ========== COUNTER ANIMASI ==========
  const statElements = document.querySelectorAll('.stat-item h3[data-count]');

  const observerStats = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.count);
        animateCounter(el, target, 2000);
        observerStats.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  statElements.forEach(el => observerStats.observe(el));

  // ========== FADE IN ANIMASI ==========
  const animatedElements = document.querySelectorAll(
    '.feature-card, .step-card, .testimonial-card, .news-card'
  );

  const observerAnim = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }, index * 100);
        observerAnim.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  animatedElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observerAnim.observe(el);
  });

  // Catatan: penanda menu aktif & tombol Dashboard/Masuk ditangani oleh common.js
  // (satu sumber untuk semua halaman, tombol Keluar hanya ada di dashboard).

  // ========== FAQ ACCORDION (v4) ==========
  document.querySelectorAll('.faq-item').forEach(item => {
    const btn = item.querySelector('.faq-q');
    const jawab = item.querySelector('.faq-a');
    btn.addEventListener('click', () => {
      const buka = !item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(o => {
        if (o !== item) { o.classList.remove('open'); o.querySelector('.faq-a').style.maxHeight = null; o.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); }
      });
      item.classList.toggle('open', buka);
      btn.setAttribute('aria-expanded', buka);
      jawab.style.maxHeight = buka ? jawab.scrollHeight + 'px' : null;
    });
  });

  // ========== SETELAH LOGIN: tidak ada ajakan Daftar / Masuk lagi (v6) ==========
  (function () {
    const u = Auth.getUser();
    if (!u) return;
    const pelanggan = u.role === 'pelanggan';
    const tujuan = pelanggan ? 'pages/form-penjemputan.html' : Auth.dashboardUrl(u.role).replace(SITE_ROOT, '');

    // tombol di bagian atas (hero)
    const hero = document.getElementById('heroDaftar');
    if (hero) {
      hero.href = tujuan;
      hero.innerHTML = pelanggan ? '<i class="fas fa-truck"></i> Ajukan Penjemputan' : '<i class="fas fa-tachometer-alt"></i> Buka Dashboard';
    }

    // bagian di atas footer
    const judul = document.getElementById('ctaJudul');
    const teks = document.getElementById('ctaTeks');
    if (judul) judul.textContent = pelanggan ? 'Hi, ' + u.nama + '. Jemput sampahmu sekarang' : 'Hi, ' + u.nama + '. Lanjutkan tugasmu hari ini';
    if (teks) teks.textContent = pelanggan
      ? 'Pilah sampahmu, pilih jadwal, dan supir kami datang ke rumahmu. Dananya langsung masuk ke saldo W2W.'
      : 'Buka dashboard untuk melihat pekerjaan yang menunggu.';
    document.getElementById('ctaMasuk')?.remove();
    const daftar = document.getElementById('ctaDaftar');
    if (daftar) {
      daftar.href = tujuan;
      daftar.innerHTML = pelanggan ? '<i class="fas fa-truck"></i> Ajukan Penjemputan' : '<i class="fas fa-tachometer-alt"></i> Buka Dashboard';
    }
  })();


  // ========== ULASAN PELANGGAN (v6) ==========
  if (window.Ulasan) Ulasan.initBeranda();
  window.addEventListener('storage', (e) => { if (e.key === 'ulasan' && window.Ulasan) Ulasan.initBeranda(); });

});
