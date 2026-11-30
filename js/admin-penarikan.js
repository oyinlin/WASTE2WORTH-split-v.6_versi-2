/* ============================================
   ADMIN PENARIKAN v6 - Riwayat pencairan (hanya pantau)
   Pelanggan mencairkan sendiri ke e-wallet / m-banking.
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }
  if (user.role !== 'admin') { window.location.href = 'akses-ditolak.html'; return; }

  document.getElementById('userName').textContent = user.nama || 'Admin';
  document.getElementById('userAvatar').textContent = (user.nama || 'A').charAt(0).toUpperCase();

  // sidebar mobile
  const sidebar = document.getElementById('sidebar'), overlay = document.getElementById('sidebarOverlay');
  document.getElementById('topbarToggle')?.addEventListener('click', () => { sidebar.classList.add('active'); overlay?.classList.add('active'); });
  const tutup = () => { sidebar.classList.remove('active'); overlay?.classList.remove('active'); };
  document.getElementById('sidebarClose')?.addEventListener('click', tutup);
  overlay?.addEventListener('click', tutup);

  const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const $ = (id) => document.getElementById(id);
  let filter = 'all';

  const ambil = () => JSON.parse(localStorage.getItem('penarikan') || '[]')
    .filter(p => !['Gagal', 'Ditolak'].includes(p.status))
    .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

  function render() {
    const semua = ambil();
    $('sTotal').textContent = rp(semua.reduce((s, p) => s + p.jumlah, 0));
    $('sJumlah').textContent = semua.length;
    $('sWallet').textContent = semua.filter(p => p.metode !== 'Bank').length;
    $('sBank').textContent = semua.filter(p => p.metode === 'Bank').length;

    const q = $('cariTarik').value.trim().toLowerCase();
    const data = semua.filter(p =>
      (filter === 'all' || (filter === 'Bank' ? p.metode === 'Bank' : p.metode !== 'Bank')) &&
      (!q || (p.id || '').toLowerCase().includes(q) || (p.pelangganNama || p.namaPemilik || '').toLowerCase().includes(q)));

    const list = $('listPenarikan'); list.innerHTML = '';
    $('kosongTarik').style.display = data.length ? 'none' : 'block';
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    data.forEach(p => {
      const bank = p.metode === 'Bank';
      const pelanggan = (users.find(u => u.id === p.userId) || {}).nama || p.pelangganNama || '-';
      const card = document.createElement('div');
      card.className = 'admin-card status-selesai';
      card.innerHTML =
        '<div class="admin-card-header"><div><strong class="c-id"></strong><div class="admin-date"><i class="fas fa-calendar"></i> <span class="c-tgl"></span></div></div>' +
        '<span class="status-badge status-selesai"><i class="fas fa-check-circle"></i> Dana Sudah Cair</span></div>' +
        '<div class="admin-card-body"><div class="admin-info"><div class="admin-info-icon"><i class="fas fa-user"></i></div><div class="admin-info-content"><span class="label">Pelanggan</span><span class="value c-pel"></span></div></div>' +
        '<div class="admin-info"><div class="admin-info-icon"><i class="fas ' + (bank ? 'fa-university' : 'fa-mobile-alt') + '"></i></div><div class="admin-info-content"><span class="label">' + (bank ? 'M-Banking' : 'E-Wallet') + '</span><span class="value c-tuj"></span></div></div>' +
        '<div class="admin-info"><div class="admin-info-icon"><i class="fas fa-money-bill-wave"></i></div><div class="admin-info-content"><span class="label">Jumlah</span><span class="value c-jml"></span></div></div></div>';
      card.querySelector('.c-id').textContent = p.id;
      card.querySelector('.c-tgl').textContent = new Date(p.tanggalCair || p.tanggal).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
      card.querySelector('.c-pel').textContent = pelanggan;
      card.querySelector('.c-tuj').textContent = (bank ? p.bank + ' \u2022\u2022\u2022\u2022 ' + String(p.rekening).slice(-4) : p.wallet + ' \u2022\u2022\u2022\u2022 ' + String(p.noHp).slice(-4)) + ' a.n. ' + (p.namaPemilik || '-');
      card.querySelector('.c-jml').textContent = rp(p.jumlah);
      list.appendChild(card);
    });
  }

  document.querySelectorAll('.filter-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); filter = b.dataset.filter; render();
  }));
  $('cariTarik').addEventListener('input', render);
  window.addEventListener('storage', (e) => { if (e.key === 'penarikan') render(); });
  render();
});
