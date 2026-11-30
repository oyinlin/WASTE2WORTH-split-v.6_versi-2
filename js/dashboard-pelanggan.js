/* ============================================
   DASHBOARD PELANGGAN JS
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ========== CEK LOGIN ==========
  const currentUser = Auth.getUser();
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  if (currentUser.role !== 'pelanggan') {
    window.location.href = 'akses-ditolak.html';
    return;
  }

  // ========== TAMPILKAN DATA USER ==========
  const userName = currentUser.nama || 'Pelanggan';
  const initial = userName.charAt(0).toUpperCase();

  document.getElementById('userName').textContent = userName;
  document.getElementById('welcomeName').textContent = userName.split(' ')[0];
  document.getElementById('userAvatar').textContent = initial;

  // ========== TANGGAL HARI INI ==========
  const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
                 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const now = new Date();
  const tanggalStr = `${hari[now.getDay()]}, ${now.getDate()} ${bulan[now.getMonth()]} ${now.getFullYear()}`;
  document.getElementById('tanggalHariIni').textContent = tanggalStr;

  // ========== AMBIL DATA TRANSAKSI ==========
  const semuaPengajuan = JSON.parse(localStorage.getItem('pengajuan') || '[]');
  const transaksiUser = semuaPengajuan.filter(t => t.userId === currentUser.id);

  // ========== HITUNG STATISTIK ==========
  let totalBerat = 0;
  let totalPendapatan = 0;
  let transaksiAktif = 0;
  let transaksiSelesai = 0;

  transaksiUser.forEach(trx => {
    // Hitung total berat
    if (trx.items && Array.isArray(trx.items)) {
      trx.items.forEach(item => {
        totalBerat += item.berat || 0;
      });
    }
    
    // Hitung pendapatan (kalau sudah dibayar)
    // Pendapatan = nilai yang benar-benar sudah dibayar (nilai akhir setelah berat dikonfirmasi)
    if (trx.status === 'Dibayar' || trx.status === 'Dana Diterima') {
      totalPendapatan += trx.nilaiDibayar || trx.nilaiAkhir || trx.totalEstimasi || 0;
    }
    if (trx.status === 'Selesai' || trx.status === 'Dibayar' || trx.status === 'Dana Diterima') {
      transaksiSelesai++;
    }
    
    // Transaksi aktif (belum selesai)
    if (trx.status !== 'Selesai' && trx.status !== 'Dibayar' && trx.status !== 'Dana Diterima' && trx.status !== 'Ditolak') {
      transaksiAktif++;
    }
  });

  document.getElementById('totalSetoran').textContent = totalBerat.toFixed(1) + ' kg';
  document.getElementById('totalPendapatan').textContent = formatRupiah(totalPendapatan);

  // ========== DAMPAK & LEVEL (sumber: Keuangan di common.js) ==========
  (function () {
    const k = Keuangan.hitung(currentUser.id);
    const el = (id) => document.getElementById(id);
    if (!el('levelNama')) return;
    el('levelNama').textContent = k.level.nama;
    el('levelEmoji').textContent = k.level.emoji;
    const persen = k.levelBerikut ? Math.min(100, ((k.poinDiperoleh - k.level.min) / (k.levelBerikut.min - k.level.min)) * 100) : 100;
    setTimeout(() => { el('levelBar').style.width = persen + '%'; }, 250);
    el('levelNote').textContent = k.levelBerikut
      ? k.poinDiperoleh.toLocaleString('id-ID') + ' poin diperoleh. Tinggal ' + (k.levelBerikut.min - k.poinDiperoleh).toLocaleString('id-ID') + ' poin lagi menuju ' + k.levelBerikut.nama + ' ' + k.levelBerikut.emoji
      : k.poinDiperoleh.toLocaleString('id-ID') + ' poin. Kamu sudah di level tertinggi, luar biasa!';
    const ids = Keuangan.LEVEL.map(l => l.nama);
    document.querySelectorAll('#levelBadges span').forEach(b => b.classList.toggle('on', Number(b.dataset.lv) <= k.levelIdx));
    const co2 = k.berat * 1.5;
    el('dampakCo2').textContent = co2.toFixed(1).replace('.', ',') + ' kg';
    el('dampakPohon').textContent = (co2 / 21).toFixed(1).replace('.', ',');
    el('dampakBotol').textContent = Math.round(k.berat * 1000 / 25).toLocaleString('id-ID');
  })();

  // ========== POIN HIJAU (klik untuk lihat aturan & tukar) ==========
  const poinInfo = Keuangan.hitung(currentUser.id);
  const welcomeContent = document.querySelector('.welcome-content');
  if (welcomeContent && !document.getElementById('poinChip')) {
    const chip = document.createElement('a');
    chip.id = 'poinChip';
    chip.className = 'poin-chip';
    chip.href = 'poin.html';
    chip.innerHTML = '<i class="fas fa-leaf"></i><span><strong>' + poinInfo.poinSaldo.toLocaleString('id-ID') + ' Poin Hijau</strong>' +
      '<small>Lihat cara dapat poin & tukar hadiah</small></span>';
    welcomeContent.insertBefore(chip, welcomeContent.querySelector('.welcome-actions'));
  }
  document.getElementById('transaksiAktif').textContent = transaksiAktif;
  document.getElementById('transaksiSelesai').textContent = transaksiSelesai;

  // ========== TAMPILKAN 5 TRANSAKSI TERBARU ==========
  const sortedTrx = transaksiUser
    .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
    .slice(0, 5);

  if (sortedTrx.length > 0) {
    document.getElementById('emptyRiwayat').style.display = 'none';
    document.getElementById('tableWrapper').style.display = 'block';

    const body = document.getElementById('bodyRiwayat');
    body.innerHTML = '';

    sortedTrx.forEach(trx => {
      // Hitung jenis dan berat
      let jenisList = '-';
      let beratTotal = 0;
      
      if (trx.items && Array.isArray(trx.items)) {
        jenisList = trx.items.map(i => i.nama).join(', ');
        beratTotal = trx.items.reduce((sum, i) => sum + (i.berat || 0), 0);
      }

      // Status badge
      const statusClass = getStatusClass(trx.status);
      const statusIcon = getStatusIcon(trx.status);

      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${trx.id || '-'}</strong></td>
        <td>${formatTanggal(trx.tanggal)}</td>
        <td>${jenisList}</td>
        <td>${beratTotal.toFixed(1)} kg</td>
        <td>
          <span class="status-badge ${statusClass}">
            <i class="fas ${statusIcon}"></i> ${trx.status || 'Menunggu'}
          </span>
        </td>
        <td><strong>${formatRupiah(trx.totalEstimasi || 0)}</strong></td>
      `;
      body.appendChild(row);
    });
  }

  // ========== TOGGLE SIDEBAR (MOBILE) ==========
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const topbarToggle = document.getElementById('topbarToggle');
  const sidebarClose = document.getElementById('sidebarClose');

  function openSidebar() {
    sidebar.classList.add('active');
    sidebarOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  topbarToggle?.addEventListener('click', openSidebar);
  sidebarClose?.addEventListener('click', closeSidebar);
  sidebarOverlay?.addEventListener('click', closeSidebar);

  // ========== HELPER FUNCTIONS ==========
  function formatRupiah(angka) {
    return 'Rp ' + Number(angka).toLocaleString('id-ID');
  }

  function formatTanggal(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function getStatusClass(status) {
    if (!status) return 'status-menunggu';
    const s = status.toLowerCase();
    if (s.includes('tolak')) return 'status-ditolak';
    if (s.includes('menunggu') || s.includes('verifikasi')) return 'status-menunggu';
    if (s.includes('proses') || s.includes('dijemput') || s.includes('ditugaskan') || s.includes('diperiksa')) return 'status-diproses';
    if (s.includes('selesai') || s.includes('dibayar') || s.includes('diterima')) return 'status-selesai';
    return 'status-menunggu';
  }

  function getStatusIcon(status) {
    if (!status) return 'fa-clock';
    const s = status.toLowerCase();
    if (s.includes('tolak')) return 'fa-times-circle';
    if (s.includes('menunggu') || s.includes('verifikasi')) return 'fa-clock';
    if (s.includes('diperiksa')) return 'fa-weight-hanging';
    if (s.includes('proses') || s.includes('dijemput') || s.includes('ditugaskan')) return 'fa-truck';
    if (s.includes('selesai') || s.includes('dibayar') || s.includes('diterima')) return 'fa-check-circle';
    return 'fa-clock';
  }

});

// ========== LOGOUT ==========
function logoutUser() {
  if (confirm('Yakin ingin keluar?')) {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
  }
}