/* ============================================
   NOTIF JS (v.2) - Lonceng notifikasi per peran
   Admin   : pengajuan baru, berat perlu konfirmasi, siap dibayar, penarikan
   Supir   : tugas baru dari admin
   Pelanggan: perubahan status transaksi & penarikan
   Data dibaca dari localStorage, otomatis refresh (polling + event storage
   sehingga antar-tab/antar-peran di browser yang sama langsung terasa).
   ============================================ */
(function () {
  const user = (window.Auth && Auth.getUser()) || null;
  if (!user) return;

  const PAGES = (window.SITE_ROOT || '../') + 'pages/';
  const READ_KEY = 'w2w_notif_read_' + user.id;

  const json = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
  const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const lower = (s) => (s || '').toLowerCase();

  function lastTime(trx) {
    const h = trx.riwayatStatus;
    return (h && h.length && h[h.length - 1].waktu) || trx.tanggalUpdate || trx.tanggal;
  }

  function ago(iso) {
    if (!iso) return '';
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'Baru saja';
    if (m < 60) return m + ' menit lalu';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' jam lalu';
    return Math.floor(h / 24) + ' hari lalu';
  }

  function build() {
    const pengajuan = json('pengajuan');
    const penarikan = json('penarikan');
    const out = [];

    if (user.role === 'admin') {
      pengajuan.forEach(t => {
        const s = lower(t.status);
        if (s.includes('menunggu') || s.includes('verifikasi')) {
          out.push({ id: 'v:' + t.id, icon: 'fa-clipboard-check', tone: 'orange',
            title: 'Pengajuan baru perlu divalidasi',
            desc: t.id + ' • ' + (t.pelangganNama || 'Pelanggan') + ' • ' + rupiah(t.totalEstimasi),
            href: PAGES + 'admin-verifikasi.html?id=' + encodeURIComponent(t.id), time: t.tanggal });
        } else if (s.includes('diperiksa')) {
          out.push({ id: 'b:' + t.id, icon: 'fa-weight-hanging', tone: 'purple',
            title: 'Supir melaporkan berat aktual',
            desc: t.id + ' • ' + (t.supirNama || 'Supir') + ' • ' + (t.beratAktual || '-') + ' kg, konfirmasi sekarang',
            href: PAGES + 'admin-pembayaran.html?id=' + encodeURIComponent(t.id), time: lastTime(t) });
        } else if (s === 'selesai') {
          out.push({ id: 'p:' + t.id, icon: 'fa-money-bill-wave', tone: 'green',
            title: 'Transaksi siap dibayar',
            desc: t.id + ' • ' + (t.pelangganNama || 'Pelanggan') + ' • ' + rupiah(t.nilaiAkhir || t.totalEstimasi),
            href: PAGES + 'admin-pembayaran.html?id=' + encodeURIComponent(t.id), time: lastTime(t) });
        }
      });
      // v6: penarikan tidak perlu konfirmasi admin; yang perlu tindakan admin: moderasi ulasan
      json('ulasan').filter(u => u.status === 'Menunggu' && !u.demo).forEach(u => {
        out.push({ id: 'r:' + u.id, icon: 'fa-star', tone: 'orange',
          title: 'Ulasan baru perlu dimoderasi',
          desc: (u.userNama || 'Pelanggan') + ' \u2022 ' + u.rating + ' bintang' + ((u.media || []).length ? ' \u2022 ' + u.media.length + ' media' : ''),
          href: PAGES + 'admin-ulasan.html', time: u.tanggal });
      });
    }

    if (user.role === 'supir') {
      pengajuan.forEach(t => {
        if (t.supirId === user.id && t.status === 'Ditugaskan') {
          out.push({ id: 't:' + t.id, icon: 'fa-truck', tone: 'orange',
            title: 'Tugas penjemputan baru',
            desc: t.id + ' • ' + (t.pelangganNama || 'Pelanggan') + ' • ' + (t.alamat || '-'),
            href: PAGES + 'supir-update-status.html?id=' + encodeURIComponent(t.id), time: t.tanggalDitugaskan || lastTime(t) });
        }
      });
    }

    if (user.role === 'pelanggan') {
      const map = {
        'Ditugaskan': ['fa-user-check', 'blue', 'Pengajuan divalidasi, supir ditugaskan'],
        'Dijemput': ['fa-truck', 'blue', 'Sampahmu sudah dijemput'],
        'Sedang Diperiksa': ['fa-weight-hanging', 'purple', 'Sampahmu sedang ditimbang'],
        'Selesai': ['fa-check-circle', 'green', 'Berat dikonfirmasi, menunggu pembayaran'],
        'Dibayar': ['fa-money-bill-wave', 'green', 'Pembayaran diproses'],
        'Dana Diterima': ['fa-hand-holding-usd', 'green', 'Dana masuk ke saldomu'],
        'Ditolak': ['fa-times-circle', 'red', 'Pengajuan ditolak admin']
      };
      pengajuan.filter(t => t.userId === user.id).forEach(t => {
        const m = map[t.status];
        if (!m) return;
        out.push({ id: 's:' + t.id + ':' + t.status, icon: m[0], tone: m[1], title: m[2],
          desc: t.id + (t.status === 'Ditolak' && t.alasanPenolakan ? ' • ' + t.alasanPenolakan : ''),
          href: PAGES + 'detail-transaksi.html?id=' + encodeURIComponent(t.id), time: lastTime(t) });
      });
      penarikan.filter(p => p.userId === user.id).forEach(p => {
        if (p.status === 'Menunggu') return;
        const tone = p.status === 'Gagal' ? 'red' : 'blue';
        out.push({ id: 'w:' + p.id + ':' + p.status, icon: 'fa-wallet', tone,
          title: 'Penarikan ' + p.status.toLowerCase(), desc: p.id + ' • ' + rupiah(p.jumlah),
          href: PAGES + 'tarik-dana.html', time: p.tanggalUpdate || p.tanggal });
      });
    }

    out.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    return out.slice(0, 30);
  }

  // ---------- UI ----------
  const host = document.querySelector('.topbar-user');
  if (!host) return;

  const wrap = document.createElement('div');
  wrap.className = 'notif-wrap';
  wrap.innerHTML =
    '<button type="button" class="notif-bell" id="notifBell" aria-label="Notifikasi"><i class="fas fa-bell"></i>' +
    '<span class="notif-badge" id="notifBadge">0</span></button>' +
    '<div class="notif-panel" id="notifPanel">' +
      '<div class="notif-head"><h4>Notifikasi</h4>' +
      '<button type="button" class="notif-readall" id="notifReadAll">Tandai semua dibaca</button></div>' +
      '<ul class="notif-list" id="notifList"></ul></div>';
  host.insertBefore(wrap, host.firstChild);

  const bell = wrap.querySelector('#notifBell');
  const badge = wrap.querySelector('#notifBadge');
  const list = wrap.querySelector('#notifList');

  const readSet = () => new Set(json(READ_KEY));
  const saveRead = (set) => localStorage.setItem(READ_KEY, JSON.stringify([...set].slice(-300)));

  let seen = null; // id yang sudah pernah dirender (untuk deteksi notif baru)

  function render() {
    const items = build();
    const read = readSet();
    const unread = items.filter(i => !read.has(i.id));

    badge.textContent = unread.length > 9 ? '9+' : unread.length;
    badge.classList.toggle('show', unread.length > 0);

    if (seen) {
      const fresh = unread.filter(i => !seen.has(i.id));
      if (fresh.length) {
        bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring');
        if (window.Toast) Toast.show(fresh[0].title + (fresh.length > 1 ? ' (+' + (fresh.length - 1) + ' lagi)' : ''), 'info');
      }
    }
    seen = new Set(items.map(i => i.id));

    list.innerHTML = '';
    if (!items.length) {
      list.innerHTML = '<li class="notif-empty"><i class="fas fa-bell-slash"></i>Belum ada notifikasi</li>';
      return;
    }
    items.forEach(i => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'notif-item' + (read.has(i.id) ? '' : ' unread');
      a.href = i.href;
      a.innerHTML =
        '<div class="notif-icon tone-' + i.tone + '"><i class="fas ' + i.icon + '"></i></div>' +
        '<div class="notif-body"><span class="notif-title"></span><span class="notif-desc"></span>' +
        '<span class="notif-time">' + ago(i.time) + '</span></div>' +
        (read.has(i.id) ? '' : '<span class="notif-dot"></span>');
      a.querySelector('.notif-title').textContent = i.title;
      a.querySelector('.notif-desc').textContent = i.desc;
      a.addEventListener('click', () => { const r = readSet(); r.add(i.id); saveRead(r); });
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  bell.addEventListener('click', (e) => { e.stopPropagation(); wrap.classList.toggle('open'); });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) wrap.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') wrap.classList.remove('open'); });
  wrap.querySelector('#notifReadAll').addEventListener('click', () => {
    const r = readSet(); build().forEach(i => r.add(i.id)); saveRead(r); render();
  });

  window.addEventListener('storage', (e) => { if (!e.key || e.key === 'pengajuan' || e.key === 'penarikan') render(); });
  setInterval(render, 4000);
  render();
})();
