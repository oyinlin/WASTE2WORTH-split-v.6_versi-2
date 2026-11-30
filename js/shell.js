/* ============================================
   SHELL v5 - Kerangka dashboard bersama (halaman baru)
   Sidebar sesuai peran, info pengguna, tombol sidebar mobile, keluar.
   ============================================ */
const Shell = (function () {
  const MENU = {
    admin: [
      ['dashboard-admin.html', 'fa-home', 'Dashboard'], ['admin-verifikasi.html', 'fa-clipboard-check', 'Verifikasi Transaksi'],
      ['admin-pembayaran.html', 'fa-money-bill-wave', 'Konfirmasi Pembayaran'], ['admin-penarikan.html', 'fa-hand-holding-usd', 'Riwayat Penarikan'],
      ['admin-harga.html', 'fa-tags', 'Kelola Harga'], ['admin-mitra.html', 'fa-handshake', 'Kelola Mitra'],
      ['admin-konten.html', 'fa-file-alt', 'Kelola Konten'], ['admin-ulasan.html', 'fa-star', 'Ulasan Pelanggan'], ['admin-pengguna.html', 'fa-users-cog', 'Pengguna & Data'],
      ['profil.html', 'fa-user-circle', 'Profil Saya']
    ],
    supir: [
      ['dashboard-supir.html', 'fa-home', 'Dashboard'], ['supir-jadwal.html', 'fa-truck', 'Jadwal Penjemputan'],
      ['supir-update-status.html', 'fa-edit', 'Update Status'], ['profil.html', 'fa-user-circle', 'Profil Saya']
    ],
    pelanggan: [
      ['dashboard-pelanggan.html', 'fa-home', 'Dashboard'], ['layanan.html', 'fa-map-marked-alt', 'Peta Bank Sampah'],
      ['kalkulator.html', 'fa-calculator', 'Kalkulator'], ['form-penjemputan.html', 'fa-truck', 'Ajukan Penjemputan'],
      ['riwayat.html', 'fa-history', 'Riwayat Transaksi'], ['tarik-dana.html', 'fa-wallet', 'Tarik Dana'],
      ['edukasi.html', 'fa-book-open', 'Edukasi'], ['katalog.html', 'fa-shopping-bag', 'Katalog Produk'],
      ['berita.html', 'fa-newspaper', 'Berita'], ['poin.html', 'fa-leaf', 'Poin Hijau'], ['profil.html', 'fa-user-circle', 'Profil Saya']
    ]
  };

  function init(opsi) {
    opsi = opsi || {};
    if (!Auth.requireRole(opsi.roles || ['admin', 'supir', 'pelanggan'])) return null;
    const user = Auth.getUser();

    const nav = document.getElementById('sidebarNav');
    const here = location.pathname.split('/').pop();
    if (nav) {
      nav.innerHTML = '';
      (MENU[user.role] || []).forEach(([href, icon, label]) => {
        const a = document.createElement('a');
        a.href = href; a.className = 'sidebar-link' + (href === here ? ' active' : '');
        a.innerHTML = '<i class="fas ' + icon + '"></i><span></span>';
        a.querySelector('span').textContent = label;
        nav.appendChild(a);
      });
    }

    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set('userName', user.nama || 'Pengguna');
    set('userRoleLabel', { admin: 'Admin', supir: 'Supir', pelanggan: 'Pelanggan' }[user.role]);
    set('userAvatar', (user.nama || 'U').charAt(0).toUpperCase());

    const sidebar = document.getElementById('sidebar');
    document.getElementById('topbarToggle')?.addEventListener('click', () => sidebar.classList.add('active'));
    document.getElementById('sidebarClose')?.addEventListener('click', () => sidebar.classList.remove('active'));
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 992 && sidebar.classList.contains('active') &&
          !sidebar.contains(e.target) && !e.target.closest('#topbarToggle')) sidebar.classList.remove('active');
    });
    return user;
  }

  window.logoutUser = function () {
    if (confirm('Yakin ingin keluar?')) Auth.logout();
  };
  return { init };
})();
