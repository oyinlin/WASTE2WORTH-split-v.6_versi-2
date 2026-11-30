/* ============================================
   DASHBOARD ADMIN JS
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ========== CEK LOGIN ==========
  const currentUser = Auth.getUser();
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  if (currentUser.role !== 'admin') {
    window.location.href = 'akses-ditolak.html';
    return;
  }

  // ========== TAMPILKAN DATA USER ==========
  const userName = currentUser.nama || 'Admin';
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

  // ========== AMBIL DATA ==========
  const semuaPengajuan = JSON.parse(localStorage.getItem('pengajuan') || '[]');
  const semuaUser = JSON.parse(localStorage.getItem('users') || '[]');

  // ========== HITUNG STATISTIK ==========
  let pending = 0;
  let proses = 0;
  let selesai = 0;
  let totalTransaksi = semuaPengajuan.length;
  let totalNilai = 0;
  let totalBerat = 0;

  semuaPengajuan.forEach(trx => {
    const status = (trx.status || '').toLowerCase();
    if (status.includes('tolak')) return;
    
    if (status.includes('menunggu') || status.includes('verifikasi')) pending++;
    else if (status.includes('tugas') || status.includes('dijemput') || 
             status.includes('diperiksa') || status.includes('proses')) proses++;
    else if (status.includes('selesai') || status.includes('dibayar') || 
             status.includes('diterima')) selesai++;

    totalNilai += trx.totalEstimasi || 0;

    if (trx.items && Array.isArray(trx.items)) {
      trx.items.forEach(item => {
        totalBerat += item.berat || 0;
      });
    }
  });

  // Tampilkan statistik
  // Aman bila elemen tertentu tidak ada di halaman (sebelumnya memicu error JS)
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('statPending', pending);
  setText('statProses', proses);
  setText('statSelesai', selesai);
  setText('statUser', semuaUser.length);
  setText('statTotalTransaksi', totalTransaksi);
  setText('statTotalNilai', formatRupiah(totalNilai));
  setText('statTotalBerat', totalBerat.toFixed(1) + ' kg');

  // ========== TAMPILKAN ANTRIAN VERIFIKASI ==========
  const pendingTrx = semuaPengajuan
    .filter(t => {
      const s = (t.status || '').toLowerCase();
      return s.includes('menunggu') || s.includes('verifikasi');
    })
    .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
    .slice(0, 5);

  if (pendingTrx.length > 0) {
    const emptyEl = document.getElementById('emptyVerifikasi');
    const wrapEl = document.getElementById('tableWrapper');
    const body = document.getElementById('bodyVerifikasi');
    if (!emptyEl || !wrapEl || !body) return;
    emptyEl.style.display = 'none';
    wrapEl.style.display = 'block';
    body.innerHTML = '';

    pendingTrx.forEach(trx => {
      const statusClass = getStatusClass(trx.status);
      const statusIcon = getStatusIcon(trx.status);

      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${trx.id || '-'}</strong></td>
        <td>${trx.pelangganNama || 'Pelanggan'}</td>
        <td>${trx.kecamatan || '-'}</td>
        <td><strong>${formatRupiah(trx.totalEstimasi || 0)}</strong></td>
        <td>
          <span class="status-badge ${statusClass}">
            <i class="fas ${statusIcon}"></i> ${trx.status || 'Menunggu'}
          </span>
        </td>
        <td>
          <a href="admin-verifikasi.html?id=${trx.id}" class="btn btn-primary btn-sm">
            <i class="fas fa-clipboard-check"></i> Validasi
          </a>
        </td>
      `;
      body.appendChild(row);
    });
  }

  // ========== TOGGLE SIDEBAR ==========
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

  // ========== HELPER ==========
  function formatRupiah(angka) {
    return 'Rp ' + Number(angka).toLocaleString('id-ID');
  }

  function getStatusClass(status) {
    if (!status) return 'status-menunggu';
    const s = status.toLowerCase();
    if (s.includes('tolak')) return 'status-ditolak';
    if (s.includes('menunggu') || s.includes('verifikasi')) return 'status-menunggu';
    if (s.includes('tugas') || s.includes('dijemput') || 
        s.includes('diperiksa') || s.includes('proses')) return 'status-diproses';
    if (s.includes('selesai') || s.includes('dibayar') || 
        s.includes('diterima')) return 'status-selesai';
    return 'status-menunggu';
  }

  function getStatusIcon(status) {
    if (!status) return 'fa-clock';
    const s = status.toLowerCase();
    if (s.includes('menunggu') || s.includes('verifikasi')) return 'fa-clock';
    if (s.includes('tugas') || s.includes('dijemput')) return 'fa-truck';
    if (s.includes('diperiksa')) return 'fa-search';
    if (s.includes('selesai') || s.includes('dibayar')) return 'fa-check-circle';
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


// ============================================
// ANALITIK ADMIN (v4): grafik canvas + ekspor CSV
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('chartTren')) return;

  const data = JSON.parse(localStorage.getItem('pengajuan') || '[]');
  const WARNA = ['#2e7d32', '#66bb6a', '#ff9800', '#1e88e5', '#8e24aa', '#e53935'];
  // warna grafik mengikuti tema (terang/gelap)
  const gelap = () => document.documentElement.getAttribute('data-theme') === 'dark';
  const C = () => gelap()
    ? { sumbu: '#9aa7a0', grid: '#35413b', nilai: '#e8efe9', track: '#2b3832', nama: '#cfd8d2', sub: '#9aa7a0' }
    : { sumbu: '#9e9e9e', grid: '#eeeeee', nilai: '#1a1a2e', track: '#f0f4f0', nama: '#424242', sub: '#9e9e9e' };

  // ----- util canvas HiDPI + animasi -----
  function siapkan(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || canvas.width;
    const h = parseInt(canvas.getAttribute('height'), 10) || canvas.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }
  function animasi(durasi, gambar) {
    const mulai = performance.now();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function frame(now) {
      const t = reduce ? 1 : Math.min(1, (now - mulai) / durasi);
      gambar(1 - Math.pow(1 - t, 3));
      if (t < 1) requestAnimationFrame(frame);
    })(performance.now());
  }
  function kosong(canvas, teks) {
    canvas.parentNode.querySelectorAll('.chart-empty').forEach(e => e.remove());
    const box = document.createElement('div');
    box.className = 'chart-empty'; box.textContent = teks;
    canvas.style.display = 'none'; canvas.parentNode.insertBefore(box, canvas);
  }
  const isiRect = (ctx, x, y, w, h, r) => {
    r = Math.min(r, w / 2, Math.abs(h));
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  };

  // ----- 1) Tren 7 hari -----
  function tren() {
    const canvas = document.getElementById('chartTren');
    const hari = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      hari.push({ d, label: d.toLocaleDateString('id-ID', { weekday: 'short' }), n: 0 });
    }
    data.forEach(t => {
      const tg = new Date(t.tanggal); tg.setHours(0, 0, 0, 0);
      const h = hari.find(x => x.d.getTime() === tg.getTime());
      if (h) h.n++;
    });
    if (!hari.some(h => h.n > 0)) { kosong(canvas, 'Belum ada pengajuan dalam 7 hari terakhir'); return; }
    const { ctx, w, h } = siapkan(canvas);
    const maks = Math.max(3, ...hari.map(x => x.n));
    const L = 34, B = 30, T = 14, lebar = (w - L) / hari.length, tinggi = h - B - T;
    animasi(800, (p) => {
      ctx.clearRect(0, 0, w, h);
      const c = C(); ctx.font = '11px Poppins, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = c.sumbu; ctx.strokeStyle = c.grid;
      for (let g = 0; g <= 3; g++) {
        const y = T + tinggi - (tinggi * g) / 3;
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w, y); ctx.stroke();
        ctx.fillText(Math.round((maks * g) / 3), L - 8, y + 4);
      }
      hari.forEach((x, i) => {
        const bw = Math.min(38, lebar * 0.55), bx = L + i * lebar + (lebar - bw) / 2;
        const bh = (x.n / maks) * tinggi * p;
        const grad = ctx.createLinearGradient(0, T + tinggi - bh, 0, T + tinggi);
        grad.addColorStop(0, '#66bb6a'); grad.addColorStop(1, '#2e7d32');
        ctx.fillStyle = grad; isiRect(ctx, bx, T + tinggi - bh, bw, bh, 8);
        ctx.fillStyle = c.sumbu; ctx.textAlign = 'center'; ctx.fillText(x.label, bx + bw / 2, h - 10);
        if (x.n > 0 && p > 0.8) { ctx.fillStyle = c.nilai; ctx.font = '600 12px Poppins, sans-serif'; ctx.fillText(x.n, bx + bw / 2, T + tinggi - bh - 6); ctx.font = '11px Poppins, sans-serif'; }
      });
    });
  }

  // ----- 2) Donut status -----
  function status() {
    const canvas = document.getElementById('chartStatus');
    const legend = document.getElementById('legendStatus');
    const g = { 'Menunggu verifikasi': 0, 'Dalam proses': 0, 'Selesai & dibayar': 0, 'Ditolak': 0 };
    data.forEach(t => {
      const s = (t.status || '').toLowerCase();
      if (s.includes('tolak')) g['Ditolak']++;
      else if (s.includes('menunggu') || s.includes('verifikasi')) g['Menunggu verifikasi']++;
      else if (s === 'selesai' || s.includes('dibayar') || s.includes('diterima')) g['Selesai & dibayar']++;
      else g['Dalam proses']++;
    });
    const warna = { 'Menunggu verifikasi': '#ff9800', 'Dalam proses': '#1e88e5', 'Selesai & dibayar': '#2e7d32', 'Ditolak': '#e53935' };
    const total = data.length;
    if (!total) { kosong(canvas, 'Belum ada data pengajuan'); return; }
    const { ctx, w, h } = siapkan(canvas);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 6, r = R * 0.62;
    animasi(900, (p) => {
      ctx.clearRect(0, 0, w, h);
      let a = -Math.PI / 2;
      Object.entries(g).forEach(([k, v]) => {
        if (!v) return;
        const sudut = (v / total) * Math.PI * 2 * p;
        ctx.beginPath(); ctx.arc(cx, cy, R, a, a + sudut); ctx.arc(cx, cy, r, a + sudut, a, true); ctx.closePath();
        ctx.fillStyle = warna[k]; ctx.fill(); a += sudut;
      });
      const c = C();
      ctx.fillStyle = c.nilai; ctx.textAlign = 'center'; ctx.font = '700 26px Poppins, sans-serif'; ctx.fillText(total, cx, cy + 6);
      ctx.font = '11px Poppins, sans-serif'; ctx.fillStyle = c.sub; ctx.fillText('pengajuan', cx, cy + 24);
    });
    legend.innerHTML = Object.entries(g).map(([k, v]) =>
      '<span><i style="background:' + warna[k] + '"></i>' + k + ': <strong>' + v + '</strong></span>').join('');
  }

  // ----- 3) Berat per jenis -----
  function jenis() {
    const canvas = document.getElementById('chartJenis');
    const per = {};
    data.filter(t => !/tolak/i.test(t.status || '')).forEach(t => (t.items || []).forEach(it => {
      per[it.nama] = (per[it.nama] || 0) + (Number(it.berat) || 0);
    }));
    const baris = Object.entries(per).sort((a, b) => b[1] - a[1]);
    if (!baris.length) { kosong(canvas, 'Belum ada data berat sampah'); return; }
    canvas.setAttribute('height', Math.max(120, baris.length * 38 + 20));
    const { ctx, w, h } = siapkan(canvas);
    const maks = baris[0][1], L = 120, R = 64, bh = 20;
    animasi(900, (p) => {
      ctx.clearRect(0, 0, w, h);
      baris.forEach(([nama, kg], i) => {
        const y = 10 + i * 38, panjang = ((w - L - R) * kg / maks) * p;
        const c = C();
        ctx.fillStyle = c.nama; ctx.font = '12px Poppins, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(nama, L - 12, y + 15);
        ctx.fillStyle = c.track; ctx.fillRect(L, y, w - L - R, bh);
        ctx.fillStyle = WARNA[i % WARNA.length]; ctx.fillRect(L, y, Math.max(2, panjang), bh);
        ctx.fillStyle = c.nilai; ctx.textAlign = 'left'; ctx.font = '600 12px Poppins, sans-serif';
        ctx.fillText((kg * p).toFixed(1).replace('.', ',') + ' kg', L + panjang + 8, y + 15);
      });
    });
  }

  // gambar semua grafik (dan gambar ulang bila tema berganti)
  const gambarSemua = () => {
    ['chartTren', 'chartStatus', 'chartJenis'].forEach(id => { const c = document.getElementById(id); c.style.display = ''; });
    tren(); status(); jenis();
  };
  gambarSemua();
  window.addEventListener('tema-berubah', gambarSemua);

  // ----- Ekspor CSV -----
  document.getElementById('btnCsv').addEventListener('click', () => {
    const semua = JSON.parse(localStorage.getItem('pengajuan') || '[]');
    if (!semua.length) { if (window.Toast) Toast.show('Belum ada data untuk diunduh', 'warning'); return; }
    // cegah CSV injection: sel yang diawali = + - @ diberi tanda petik
    const aman = (v) => {
      let s = v == null ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const kolom = ['ID', 'Tanggal', 'Pelanggan', 'Telepon', 'Kecamatan', 'Alamat', 'Jenis Sampah', 'Estimasi Berat (kg)', 'Berat Aktual (kg)', 'Estimasi Nilai (Rp)', 'Nilai Akhir (Rp)', 'Status', 'Supir', 'Alasan Penolakan'];
    const baris = semua.map(t => [
      t.id, t.tanggal ? new Date(t.tanggal).toLocaleString('id-ID') : '', t.pelangganNama, t.telepon, t.kecamatan, t.alamat,
      (t.items || []).map(i => i.nama + ' ' + i.berat + 'kg').join('; '), t.totalBerat, t.beratAktual, t.totalEstimasi, t.nilaiAkhir,
      t.status, t.supirNama, t.alasanPenolakan
    ].map(aman).join(','));
    const csv = '\uFEFF' + [kolom.map(aman).join(',')].concat(baris).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'laporan-waste2worth-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (window.Toast) Toast.show('Laporan CSV diunduh (' + semua.length + ' transaksi)', 'success');
  });
});

