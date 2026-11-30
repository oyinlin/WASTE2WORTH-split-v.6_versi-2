/* ============================================
   TARIK DANA JS - Final
   Auto Refresh + Status Update
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  const currentUser = Auth.getUser();
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  if (currentUser.role !== 'pelanggan') {
    window.location.href = 'akses-ditolak.html';
    return;
  }

  document.getElementById('userName').textContent = currentUser.nama || 'Pelanggan';
  document.getElementById('userAvatar').textContent = (currentUser.nama || 'P').charAt(0).toUpperCase();

  // ========== HITUNG SALDO ==========
  function hitungSaldo() {
    // sumber tunggal: pendapatan sampah + penukaran poin - penarikan (lihat Keuangan di common.js)
    return Keuangan.hitung(currentUser.id).saldo;
  }

  function updateSaldo() {
    const saldo = hitungSaldo();
    document.getElementById('saldoValue').textContent = 'Rp ' + saldo.toLocaleString('id-ID');
  }

  updateSaldo();

  // ========== TAB SWITCHER ==========
  document.querySelectorAll('.tab-btn-tarik').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn-tarik').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-tarik').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + tab).classList.add('active');

      if (tab === 'riwayat') {
        updateSaldo();
        renderRiwayat();
      }
    });
  });

  // ========== HELPER ==========
  function setError(id, msg) {
    const el = document.getElementById('error-' + id);
    if (el) el.textContent = msg;
  }

  function clearErrors(prefix) {
    const ids = prefix === 'rek' 
      ? ['bank', 'rekening', 'namaRek', 'jumlahRek']
      : ['wallet', 'noHp', 'namaWallet', 'jumlahWallet'];
    ids.forEach(id => setError(id, ''));
  }

  // ========== QUICK BUTTONS ==========
  document.querySelectorAll('.btn-quick').forEach(btn => {
    btn.addEventListener('click', () => {
      const amount = btn.dataset.amount;
      const input = document.getElementById('inputJumlahRek');
      if (amount === 'all') input.value = hitungSaldo();
      else input.value = amount;
    });
  });

  document.querySelectorAll('.btn-quick-wallet').forEach(btn => {
    btn.addEventListener('click', () => {
      const amount = btn.dataset.amount;
      const input = document.getElementById('inputJumlahWallet');
      if (amount === 'all') input.value = hitungSaldo();
      else input.value = amount;
    });
  });

  // ========== AJUKAN PENARIKAN REKENING ==========
  document.getElementById('btnTarikRek')?.addEventListener('click', () => {
    clearErrors('rek');

    const bank = document.querySelector('input[name="bank"]:checked')?.value;
    const rekening = document.getElementById('inputRekening').value.trim();
    const namaRek = document.getElementById('inputNamaRek').value.trim();
    const jumlah = parseInt(document.getElementById('inputJumlahRek').value);
    const saldo = hitungSaldo();

    let valid = true;

    if (!bank) { setError('bank', 'Pilih bank terlebih dahulu'); valid = false; }
    if (!rekening || rekening.length < 8) { setError('rekening', 'Nomor rekening minimal 8 digit'); valid = false; }
    if (!namaRek || namaRek.length < 3) { setError('namaRek', 'Nama minimal 3 karakter'); valid = false; }
    if (!jumlah || jumlah < 10000) { setError('jumlahRek', 'Minimal penarikan Rp 10.000'); valid = false; }
    else if (jumlah > saldo) { setError('jumlahRek', 'Saldo tidak cukup. Saldo kamu: Rp ' + saldo.toLocaleString('id-ID')); valid = false; }

    if (!valid) return;

    prosesPenarikan({
      metode: 'Bank',
      bank: bank,
      rekening: rekening,
      namaPemilik: namaRek,
      jumlah: jumlah
    });
  });

  // ========== AJUKAN PENARIKAN EWALLET ==========
  document.getElementById('btnTarikWallet')?.addEventListener('click', () => {
    clearErrors('wallet');

    const wallet = document.querySelector('input[name="wallet"]:checked')?.value;
    const noHp = document.getElementById('inputNoHp').value.trim();
    const namaWallet = document.getElementById('inputNamaWallet').value.trim();
    const jumlah = parseInt(document.getElementById('inputJumlahWallet').value);
    const saldo = hitungSaldo();

    let valid = true;

    if (!wallet) { setError('wallet', 'Pilih e-wallet terlebih dahulu'); valid = false; }
    
    const cleanHp = noHp.replace(/[\s-]/g, '');
    if (!cleanHp || !/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(cleanHp)) {
      setError('noHp', 'Format nomor HP tidak valid'); valid = false;
    }
    
    if (!namaWallet || namaWallet.length < 3) { setError('namaWallet', 'Nama minimal 3 karakter'); valid = false; }
    if (!jumlah || jumlah < 10000) { setError('jumlahWallet', 'Minimal penarikan Rp 10.000'); valid = false; }
    else if (jumlah > saldo) { setError('jumlahWallet', 'Saldo tidak cukup. Saldo kamu: Rp ' + saldo.toLocaleString('id-ID')); valid = false; }

    if (!valid) return;

    prosesPenarikan({
      metode: 'E-Wallet',
      wallet: wallet,
      noHp: noHp,
      namaPemilik: namaWallet,
      jumlah: jumlah
    });
  });

  // ========== PROSES PENARIKAN ==========
  function prosesPenarikan(data) {
    const penarikan = JSON.parse(localStorage.getItem('penarikan') || '[]');

    const newPenarikan = {
      id: 'WD-' + Date.now().toString().slice(-8),
      userId: currentUser.id,
      userNama: currentUser.nama,
      userTelepon: currentUser.telepon,
      metode: data.metode,
      bank: data.bank || null,
      rekening: data.rekening || null,
      wallet: data.wallet || null,
      noHp: data.noHp || null,
      namaPemilik: data.namaPemilik,
      jumlah: data.jumlah,
      // v6: tanpa konfirmasi admin, dana langsung cair ke e-wallet / m-banking pilihan pelanggan
      status: 'Dana Sudah Cair',
      tanggal: new Date().toISOString(),
      tanggalCair: new Date().toISOString()
    };

    penarikan.push(newPenarikan);
    localStorage.setItem('penarikan', JSON.stringify(penarikan));

    tampilkanPopupCair(newPenarikan);

    document.getElementById('inputRekening').value = '';
    document.getElementById('inputNamaRek').value = '';
    document.getElementById('inputJumlahRek').value = '';
    document.getElementById('inputNoHp').value = '';
    document.getElementById('inputNamaWallet').value = '';
    document.getElementById('inputJumlahWallet').value = '';
    document.querySelectorAll('input[name="bank"], input[name="wallet"]').forEach(r => r.checked = false);

    updateSaldo();
  }

  // ========== POP UP "DANA SUDAH CAIR" ==========
  function tampilkanPopupCair(p) {
    const isBank = p.metode === 'Bank';
    const tujuan = isBank
      ? 'M-Banking ' + p.bank + ' \u2022\u2022\u2022\u2022 ' + String(p.rekening).slice(-4)
      : p.wallet + ' \u2022\u2022\u2022\u2022 ' + String(p.noHp).slice(-4);
    const ov = document.createElement('div');
    ov.className = 'cair-overlay';
    ov.innerHTML =
      '<div class="cair-box" role="dialog" aria-modal="true" aria-labelledby="cairJudul">' +
        '<div class="cair-ceklis"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="none"/><path fill="none" d="M14 27l8 8 16-17"/></svg></div>' +
        '<h3 id="cairJudul">Dana Sudah Cair!</h3>' +
        '<div class="cair-jumlah"></div>' +
        '<dl class="cair-rincian"><div><dt>Tujuan</dt><dd class="d-tujuan"></dd></div><div><dt>Atas nama</dt><dd class="d-nama"></dd></div>' +
        '<div><dt>Waktu</dt><dd class="d-waktu"></dd></div><div><dt>No. referensi</dt><dd class="d-ref"></dd></div></dl>' +
        '<p class="cair-catatan">Mode demo: ini simulasi pencairan, tidak ada transfer uang sungguhan.</p>' +
        '<button type="button" class="btn btn-primary btn-block cair-ok">Selesai</button></div>';
    ov.querySelector('.cair-jumlah').textContent = 'Rp ' + p.jumlah.toLocaleString('id-ID');
    ov.querySelector('.d-tujuan').textContent = tujuan;
    ov.querySelector('.d-nama').textContent = p.namaPemilik;
    ov.querySelector('.d-waktu').textContent = new Date(p.tanggalCair).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    ov.querySelector('.d-ref').textContent = p.id;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('show'));
    const tutup = () => {
      ov.classList.remove('show'); setTimeout(() => ov.remove(), 250);
      document.querySelector('[data-tab="riwayat"]')?.click();
    };
    ov.querySelector('.cair-ok').addEventListener('click', tutup);
    ov.addEventListener('click', (e) => { if (e.target === ov) tutup(); });
    ov.querySelector('.cair-ok').focus();
  }

  // ========== RENDER RIWAYAT (SELALU FRESH) ==========
  function renderRiwayat() {
    const list = document.getElementById('riwayatList');
    const empty = document.getElementById('emptyRiwayat');
    if (!list) return;

    // Ambil data FRESH dari localStorage
    const penarikan = JSON.parse(localStorage.getItem('penarikan') || '[]')
      .filter(p => p.userId === currentUser.id)
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

    if (penarikan.length === 0) {
      empty.style.display = 'block';
      list.style.display = 'none';
      return;
    }

    empty.style.display = 'none';
    list.style.display = 'flex';
    list.innerHTML = '';

    penarikan.forEach(p => {
      const isBank = p.metode === 'Bank';
      
      // Status label + warna
      let statusLabel = p.status;
      let statusClass = 'menunggu';
      let statusIcon = 'fa-clock';
      
      if (p.status === 'Dana Sudah Cair') {
        statusClass = 'selesai';
        statusIcon = 'fa-check-circle';
      } else if (p.status === 'Menunggu') {
        statusClass = 'menunggu';
        statusIcon = 'fa-clock';
      } else if (p.status === 'Diproses') {
        statusClass = 'diproses';
        statusIcon = 'fa-spinner';
      } else if (p.status === 'Selesai') {
        statusClass = 'selesai';
        statusIcon = 'fa-check-circle';
      } else if (p.status === 'Gagal') {
        statusClass = 'gagal';
        statusIcon = 'fa-times-circle';
      }

      // Info keterangan tambahan
      let infoTambahan = '';
      if (p.status === 'Diproses' && p.tanggalDiproses) {
        infoTambahan = '<small style="color:#1976d2;display:block;margin-top:4px;"><i class="fas fa-info-circle"></i> Sedang diproses admin</small>';
      } else if (p.status === 'Selesai' && p.tanggalSelesai) {
        infoTambahan = '<small style="color:#2e7d32;display:block;margin-top:4px;"><i class="fas fa-check"></i> Dana sudah dikirim ke ' + (isBank ? 'rekening' : 'e-wallet') + ' kamu</small>';
      } else if (p.status === 'Dana Sudah Cair') {
        infoTambahan = '<small style="color:#2e7d32;display:block;margin-top:4px;"><i class="fas fa-check"></i> Dana sudah cair ke ' + (isBank ? 'M-Banking ' + p.bank : p.wallet) + '</small>';
      } else if (p.status === 'Gagal' && p.alasanGagal) {
        infoTambahan = '<small style="color:#f44336;display:block;margin-top:4px;"><i class="fas fa-times"></i> ' + p.alasanGagal + '</small>';
      }

      const item = document.createElement('div');
      item.className = 'riwayat-item';
      item.innerHTML = 
        '<div class="riwayat-icon ' + (isBank ? 'bank' : 'wallet') + '">' +
          '<i class="fas fa-' + (isBank ? 'university' : 'mobile-alt') + '"></i>' +
        '</div>' +
        '<div class="riwayat-content">' +
          '<h4>' + (isBank ? 'Transfer ' + p.bank : p.wallet) + '</h4>' +
          '<p>' + (isBank ? 'Rek: ' + p.rekening : 'HP: ' + p.noHp) + ' • ' + formatTanggal(p.tanggal) + '</p>' +
          infoTambahan +
        '</div>' +
        '<div class="riwayat-right">' +
          '<span class="riwayat-amount">Rp ' + p.jumlah.toLocaleString('id-ID') + '</span>' +
          '<span class="badge-status ' + statusClass + '">' +
            '<i class="fas ' + statusIcon + (statusClass === 'diproses' ? ' fa-spin' : '') + '"></i> ' + statusLabel +
          '</span>' +
        '</div>';

      list.appendChild(item);
    });
  }

  function formatTanggal(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML = '<i class="fas fa-' + (type === 'success' ? 'check-circle' : 'info-circle') + '"></i><span>' + message + '</span>';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  // ========== SIDEBAR ==========
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const topbarToggle = document.getElementById('topbarToggle');
  const sidebarClose = document.getElementById('sidebarClose');

  topbarToggle?.addEventListener('click', () => {
    sidebar.classList.add('active');
    sidebarOverlay.classList.add('active');
  });

  function closeSidebar() {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
  }

  sidebarClose?.addEventListener('click', closeSidebar);
  sidebarOverlay?.addEventListener('click', closeSidebar);

  // ========== INIT ==========
  renderRiwayat();

  // ⭐ AUTO REFRESH setiap 5 detik → biar status update otomatis
  setInterval(() => {
    updateSaldo();
    // Cek tab aktif, kalau riwayat sedang dibuka → refresh
    const tabRiwayat = document.getElementById('tab-riwayat');
    if (tabRiwayat && tabRiwayat.classList.contains('active')) {
      renderRiwayat();
    }
  }, 5000);

  // Refresh saat window dapat fokus (user balik dari tab lain)
  window.addEventListener('focus', () => {
    updateSaldo();
    const tabRiwayat = document.getElementById('tab-riwayat');
    if (tabRiwayat && tabRiwayat.classList.contains('active')) {
      renderRiwayat();
    }
  });

});

function logoutUser() {
  if (confirm('Yakin ingin keluar?')) {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
  }
}