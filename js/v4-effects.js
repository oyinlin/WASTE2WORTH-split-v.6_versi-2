/* ============================================
   V4 EFFECTS - progress scroll, kembali ke atas,
   ripple tombol, reveal saat scroll, tautan lompat
   ============================================ */
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', () => {
    // ----- Tautan lompat ke konten (aksesibilitas keyboard) -----
    const utama = document.querySelector('main, .main-content, .auth-page, section');
    if (utama) {
      if (!utama.id) utama.id = 'konten-utama';
      const skip = document.createElement('a');
      skip.className = 'v4-skip'; skip.href = '#' + utama.id; skip.textContent = 'Lompat ke konten';
      document.body.insertBefore(skip, document.body.firstChild);
    }

    // ----- Progress scroll -----
    const bar = document.createElement('div');
    bar.className = 'v4-progress'; bar.innerHTML = '<span></span>';
    document.body.appendChild(bar);
    const fill = bar.firstChild;

    // ----- Tombol kembali ke atas -----
    const top = document.createElement('button');
    top.type = 'button'; top.className = 'v4-top'; top.setAttribute('aria-label', 'Kembali ke atas');
    top.innerHTML = '<i class="fas fa-arrow-up"></i>';
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
    document.body.appendChild(top);

    let ticking = false;
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY || document.documentElement.scrollTop;
      fill.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
      top.classList.toggle('show', y > 500);
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();

    // ----- Ripple pada tombol -----
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn');
      if (!btn || reduce) return;
      const r = btn.getBoundingClientRect();
      const d = Math.max(r.width, r.height);
      const s = document.createElement('span');
      s.className = 'v4-ripple';
      s.style.width = s.style.height = d + 'px';
      s.style.left = (e.clientX - r.left - d / 2) + 'px';
      s.style.top = (e.clientY - r.top - d / 2) + 'px';
      btn.appendChild(s);
      setTimeout(() => s.remove(), 650);
    });

    // ----- Reveal saat scroll (kartu di halaman non-beranda) -----
    if (reduce || !('IntersectionObserver' in window)) return;
    const isIndex = /(^|\/)(index\.html)?$/.test(location.pathname) && !location.pathname.includes('/pages/');
    if (isIndex) return; // beranda sudah punya animasinya sendiri
    const targets = document.querySelectorAll('.stat-card, .action-card, .riwayat-card, .update-card, .info-card, .dampak-card, .level-card, .chart-card');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach((el, i) => {
      el.classList.add('v4-reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
      io.observe(el);
    });
  });
})();
