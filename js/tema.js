/* ============================================
   TEMA v5 - Terang / Gelap
   Pilihan disimpan di localStorage ('w2w_tema'); bila belum memilih,
   mengikuti pengaturan sistem. Skrip kecil di <head> mencegah kilatan putih.
   ============================================ */
const Tema = (function () {
  const KEY = 'w2w_tema';
  const sistemGelap = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const aktif = () => localStorage.getItem(KEY) || (sistemGelap() ? 'dark' : 'light');

  function terapkan(t) {
    const sebelum = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
    if (sebelum !== document.documentElement.getAttribute('data-theme')) window.dispatchEvent(new Event('tema-berubah'));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#151c18' : '#2e7d32');
    document.querySelectorAll('.theme-toggle').forEach(b => {
      const gelap = t === 'dark';
      b.setAttribute('aria-pressed', gelap);
      b.setAttribute('aria-label', gelap ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
      b.title = gelap ? 'Mode terang' : 'Mode gelap';
      b.innerHTML = '<i class="fas ' + (gelap ? 'fa-sun' : 'fa-moon') + '"></i>';
    });
  }

  function set(t) { try { localStorage.setItem(KEY, t); } catch (e) { /* abaikan */ } terapkan(t); }
  function toggle() { set(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }

  function pasangTombol() {
    if (document.querySelector('.theme-toggle')) return;
    const mk = () => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'theme-toggle';
      b.addEventListener('click', toggle);
      return b;
    };
    const navContainer = document.querySelector('.nav-container');
    const topbarUser = document.querySelector('.topbar-user');
    if (navContainer) {
      const hamburger = navContainer.querySelector('#navToggle, .nav-toggle');
      navContainer.insertBefore(mk(), hamburger || null);
    } else if (topbarUser) {
      topbarUser.insertBefore(mk(), topbarUser.firstChild);
    }
  }

  document.addEventListener('DOMContentLoaded', () => { pasangTombol(); terapkan(aktif()); });
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const ikuti = () => { if (!localStorage.getItem(KEY)) terapkan(aktif()); };
    mq.addEventListener ? mq.addEventListener('change', ikuti) : mq.addListener && mq.addListener(ikuti);
  }
  window.addEventListener('storage', (e) => { if (e.key === KEY) terapkan(aktif()); });

  return { set, toggle, aktif };
})();
