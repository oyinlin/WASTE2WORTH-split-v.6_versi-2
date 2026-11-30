/* ============================================
   DETAIL TRANSAKSI JS - Final
   Auto Update Status + Tombol Tarik Dana
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ========== CEK LOGIN ==========
  const currentUser = Auth.getUser();
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  // ========== AMBIL ID DARI URL ==========
  const urlParams = new URLSearchParams(window.location.search);
  const trxId = urlParams.get('id');

  if (!trxId) {
    showNotFound();
    return;
  }

  // ========== CARI TRANSAKSI ==========
  const semuaPengajuan = JSON.parse(localStorage.getItem('pengajuan') || '[]');
  const transaksi = semuaPengajuan.find(t => 
    t.id === trxId && t.userId === currentUser.id
  );

  if (!transaksi) {
    showNotFound();
    return;
  }

  // ========== AUTO UPDATE: "Dibayar" → "Dana Diterima" ==========
  // Kalau status "Dibayar", otomatis ubah jadi "Dana Diterima" biar saldo langsung masuk
  if (transaksi.status === 'Dibayar') {
    const index = semuaPengajuan.findIndex(t => t.id === trxId);
    if (index !== -1) {
      semuaPengajuan[index].status = 'Dana Diterima';
      semuaPengajuan[index].tanggalDiterima = new Date().toISOString();
      localStorage.setItem('pengajuan', JSON.stringify(semuaPengajuan));
      transaksi.status = 'Dana Diterima';
    }
  }

  // ========== RENDER ==========
  renderDetail(transaksi);

  // ========== FUNGSI RENDER ==========
  function renderDetail(trx) {
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('contentState').style.display = 'block';

    // Header
    document.getElementById('trxId').textContent = trx.id || '-';
    document.getElementById('trxTanggal').textContent = 'Tanggal: ' + formatTanggalLengkap(trx.tanggal);

    // Status badge
    const statusBadge = document.getElementById('statusBadge');
    const statusClass = getStatusClass(trx.status);
    const statusIcon = getStatusIcon(trx.status);
    statusBadge.className = 'status-badge status-' + statusClass;
    statusBadge.innerHTML = '<i class="fas ' + statusIcon + '"></i> ' + (trx.status || 'Menunggu');

    // Info Pelanggan
    document.getElementById('infoNama').textContent = trx.pelangganNama || '-';
    document.getElementById('infoTelepon').textContent = trx.telepon || '-';
    document.getElementById('infoKecamatan').textContent = formatKecamatan(trx.kecamatan);
    document.getElementById('infoAlamat').textContent = trx.alamat || '-';
    
    if (trx.catatan) {
      document.getElementById('rowCatatan').style.display = 'flex';
      document.getElementById('infoCatatan').textContent = trx.catatan;
    }

    // Jadwal
    document.getElementById('infoTanggalJemput').textContent = trx.tanggalJemput ? formatTanggalLengkap(trx.tanggalJemput) : '-';
    document.getElementById('infoJamJemput').textContent = trx.jamJemput || '-';

    // Daftar Sampah
    const bodyDetail = document.getElementById('bodyDetailSampah');
    bodyDetail.innerHTML = '';
    let total = 0;

    if (trx.items && Array.isArray(trx.items)) {
      trx.items.forEach((item, idx) => {
        const subtotal = item.berat * item.harga;
        total += subtotal;
        // v6: bila supir sudah menimbang, tampilkan berat aktual tiap jenis
        const akt = (trx.itemsAktual || [])[idx];
        const beratTeks = akt && akt.beratAktual != null && akt.beratAktual !== item.berat
          ? item.berat + ' kg <small style="color:#2e7d32;display:block;">aktual ' + akt.beratAktual + ' kg</small>'
          : item.berat + ' kg' + (akt ? ' <small style="color:#2e7d32;display:block;">aktual sama</small>' : '');

        const row = document.createElement('tr');
        row.innerHTML = 
          '<td><strong>' + item.nama + '</strong></td>' +
          '<td>' + beratTeks + '</td>' +
          '<td>Rp ' + item.harga.toLocaleString('id-ID') + '</td>' +
          '<td><strong>Rp ' + subtotal.toLocaleString('id-ID') + '</strong></td>';
        bodyDetail.appendChild(row);
      });
    }

    document.getElementById('totalEstimasi').textContent = 'Rp ' + total.toLocaleString('id-ID');
    document.getElementById('totalBayar').textContent = 'Rp ' + (trx.nilaiAkhir || trx.totalEstimasi || total).toLocaleString('id-ID');

    // Status Pembayaran
    const statusBayar = document.getElementById('statusBayar');
    const isPaid = trx.status === 'Dibayar' || trx.status === 'Dana Diterima';
    
    if (isPaid) {
      statusBayar.className = 'payment-status paid';
      statusBayar.innerHTML = '<i class="fas fa-check-circle"></i> Sudah Dibayar';
    } else {
      statusBayar.className = 'payment-status';
      statusBayar.innerHTML = '<i class="fas fa-hourglass-half"></i> Belum Dibayar';
    }

    // Tampilkan tombol tarik dana kalau status "Dana Diterima" atau "Dibayar"
    if (trx.status === 'Dana Diterima' || trx.status === 'Dibayar') {
      document.getElementById('konfirmasiDanaBox').style.display = 'block';
    }

    // Ulasan layanan (hanya setelah dana diterima, satu ulasan per transaksi)
    if (trx.status === 'Dana Diterima' || trx.status === 'Dibayar') setupUlasan(trx);

    // Timeline
    if ((trx.status || '') === 'Ditolak') {
      renderDitolak(trx);
    } else {
      renderTimeline(trx.status);
    }
  }

  // ========== CETAK STRUK (v4) ==========
  document.getElementById('btnStruk')?.addEventListener('click', () => window.print());

  // ========== ULASAN LAYANAN (bintang + komentar + foto/video) ==========
  function setupUlasan(trx) {
    const box = document.getElementById('ulasanBox');
    if (!box) return;
    box.style.display = 'block';
    const bintang = [...box.querySelectorAll('#ulasanBintang button')];
    const kirim = document.getElementById('btnKirimUlasan');
    const terkirim = document.getElementById('ulasanTerkirim');
    const komentarEl = document.getElementById('ulasanKomentar');
    const mediaBox = document.getElementById('ulasanMedia');
    const aksiMedia = document.getElementById('ulasanMediaAksi');
    const fileEl = document.getElementById('ulasanFile');
    const err = document.getElementById('error-ulasan');
    let nilai = 0;
    const antrian = [];                  // { blob, tipe, url }
    const warnai = (n) => bintang.forEach((b, i) => b.classList.toggle('on', i < n));

    const ulasanAda = JSON.parse(localStorage.getItem('ulasan') || '[]').find(u => u.trxId === trx.id && u.userId === currentUser.id);
    if (ulasanAda) {
      warnai(ulasanAda.rating);
      komentarEl.value = ulasanAda.komentar || '';
      komentarEl.disabled = true;
      bintang.forEach(b => b.disabled = true);
      aksiMedia.style.display = 'none';
      kirim.style.display = 'none';
      terkirim.style.display = 'block';
      terkirim.textContent = ({
        'Menunggu': 'Terima kasih! Ulasanmu sedang ditinjau admin sebelum tampil di beranda.',
        'Disetujui': 'Ulasanmu sudah tampil di beranda. Terima kasih! (+25 Poin Hijau)',
        'Ditolak': 'Ulasanmu tidak ditampilkan oleh admin.'
      })[ulasanAda.status] || 'Terima kasih, ulasanmu sudah terkirim.';
      if ((ulasanAda.media || []).length) Ulasan.lampirMedia(mediaBox, ulasanAda.media, 0);
      return;
    }

    bintang.forEach(b => {
      b.addEventListener('mouseenter', () => warnai(Number(b.dataset.n)));
      b.addEventListener('mouseleave', () => warnai(nilai));
      b.addEventListener('click', () => { nilai = Number(b.dataset.n); warnai(nilai); err.textContent = ''; });
    });

    const gambarAntrian = () => {
      mediaBox.innerHTML = '';
      antrian.forEach((m, i) => {
        const w = document.createElement('div'); w.className = 'ulasan-media-item';
        if (m.tipe === 'video') { const v = document.createElement('video'); v.src = m.url; v.muted = true; w.appendChild(v); }
        else { const im = document.createElement('img'); im.src = m.url; im.alt = 'Foto ulasan'; w.appendChild(im); }
        const x = document.createElement('button'); x.type = 'button'; x.className = 'ulasan-media-x'; x.setAttribute('aria-label', 'Hapus'); x.innerHTML = '<i class="fas fa-times"></i>';
        x.addEventListener('click', () => { URL.revokeObjectURL(m.url); antrian.splice(i, 1); gambarAntrian(); });
        w.appendChild(x); mediaBox.appendChild(w);
      });
    };

    fileEl.addEventListener('change', async () => {
      err.textContent = '';
      for (const f of [...fileEl.files]) {
        const video = /^video\//.test(f.type), foto = /^image\/(jpeg|png|webp)$/.test(f.type);
        if (!video && !foto) { err.textContent = 'Format harus JPG, PNG, WEBP, MP4, WEBM, atau MOV'; continue; }
        if (video) {
          if (antrian.some(m => m.tipe === 'video')) { err.textContent = 'Maksimal 1 video'; continue; }
          if (f.size > 20 * 1024 * 1024) { err.textContent = 'Ukuran video maksimal 20 MB'; continue; }
          antrian.push({ blob: f, tipe: 'video', url: URL.createObjectURL(f) });
        } else {
          if (antrian.filter(m => m.tipe === 'image').length >= 3) { err.textContent = 'Maksimal 3 foto'; continue; }
          if (f.size > 5 * 1024 * 1024) { err.textContent = 'Ukuran foto maksimal 5 MB'; continue; }
          try { const b = await MediaStore.perkecilFoto(f, 1280); antrian.push({ blob: b, tipe: 'image', url: URL.createObjectURL(b) }); }
          catch (e) { err.textContent = e.message; }
        }
      }
      fileEl.value = ''; gambarAntrian();
    });

    kirim.addEventListener('click', async () => {
      if (!nilai) { err.textContent = 'Pilih jumlah bintang terlebih dahulu'; return; }
      const semua = JSON.parse(localStorage.getItem('ulasan') || '[]');
      if (semua.some(u => u.trxId === trx.id && u.userId === currentUser.id)) return;
      kirim.disabled = true; kirim.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengirim...';
      const media = [];
      try {
        for (const m of antrian) media.push({ id: await MediaStore.put(m.blob, m.tipe), tipe: m.tipe, mime: m.blob.type });
      } catch (e) {
        err.textContent = 'Media gagal disimpan: ' + e.message;
        kirim.disabled = false; kirim.innerHTML = '<i class="fas fa-paper-plane"></i> Kirim Ulasan'; return;
      }
      const bagian = String(currentUser.nama || 'Pelanggan').trim().split(/\s+/);
      semua.push({
        id: 'RV-' + Date.now().toString().slice(-8),
        trxId: trx.id, userId: currentUser.id,
        userNama: bagian[0] + (bagian[1] ? ' ' + bagian[1].charAt(0).toUpperCase() + '.' : ''),
        rating: nilai, komentar: komentarEl.value.trim(),
        jenis: (trx.items || []).map(i => i.nama).join(', '),
        tanggal: new Date().toISOString(), status: 'Menunggu', media
      });
      localStorage.setItem('ulasan', JSON.stringify(semua));
      komentarEl.disabled = true; bintang.forEach(b => b.disabled = true);
      aksiMedia.style.display = 'none'; kirim.style.display = 'none';
      terkirim.style.display = 'block';
      terkirim.textContent = 'Terima kasih! Ulasanmu sedang ditinjau admin sebelum tampil di beranda.';
      if (window.Toast) Toast.show('Ulasan terkirim dan menunggu persetujuan admin', 'success', 3800);
    });
  }

  // ========== PENGAJUAN DITOLAK ==========
  function renderDitolak(trx) {
    const timeline = document.getElementById('timeline');
    timeline.innerHTML = '';
    const item = document.createElement('div');
    item.className = 'timeline-item current';
    item.innerHTML =
      '<div class="timeline-dot" style="background:#e53935;border-color:#e53935;color:#fff;"><i class="fas fa-times"></i></div>' +
      '<div class="timeline-content"><h4>Pengajuan Ditolak</h4><p></p></div>';
    item.querySelector('p').textContent = 'Alasan admin: ' + (trx.alasanPenolakan || '-') + '. Kamu bisa mengajukan ulang dengan data yang sesuai.';
    timeline.appendChild(item);
  }

  // ========== TIMELINE ==========
  function renderTimeline(currentStatus) {
    const steps = [
      { key: 'Menunggu', title: 'Menunggu Verifikasi', desc: 'Pengajuan kamu sedang diverifikasi admin', icon: 'fa-clock' },
      { key: 'Ditugaskan', title: 'Ditugaskan ke Supir', desc: 'Admin sudah menugaskan supir untuk jemput', icon: 'fa-user-check' },
      { key: 'Dijemput', title: 'Dalam Penjemputan', desc: 'Supir sedang menuju lokasimu', icon: 'fa-truck' },
      { key: 'Diperiksa', title: 'Sedang Diperiksa', desc: 'Sampah sedang ditimbang oleh supir', icon: 'fa-weight-hanging' },
      { key: 'Selesai', title: 'Selesai', desc: 'Sampah sudah diterima bank sampah', icon: 'fa-check-circle' },
      { key: 'Dibayar', title: 'Dibayar', desc: 'Dana sudah ditransfer ke saldomu', icon: 'fa-money-bill-wave' },
      { key: 'Diterima', title: 'Dana Diterima', desc: 'Dana sudah masuk ke saldo kamu', icon: 'fa-hand-holding-usd' }
    ];

    let currentIndex = 0;
    const s = (currentStatus || '').toLowerCase();
    
    if (s.includes('menunggu') || s.includes('verifikasi')) currentIndex = 0;
    else if (s.includes('tugas')) currentIndex = 1;
    else if (s.includes('dijemput')) currentIndex = 2;
    else if (s.includes('diperiksa')) currentIndex = 3;
    else if (s.includes('selesai')) currentIndex = 4;
    else if (s.includes('dibayar')) currentIndex = 5;
    else if (s.includes('diterima')) currentIndex = 6;

    const timeline = document.getElementById('timeline');
    timeline.innerHTML = '';

    steps.forEach((step, index) => {
      const item = document.createElement('div');
      item.className = 'timeline-item';

      const selesaiSemua = currentIndex === steps.length - 1;
      if (index < currentIndex || (selesaiSemua && index === currentIndex)) {
        item.classList.add('done');
      } else if (index === currentIndex) {
        item.classList.add('current');
      }

      const dotIcon = (index < currentIndex || (selesaiSemua && index === currentIndex)) ? 'fa-check' : step.icon;

      item.innerHTML = 
        '<div class="timeline-dot"><i class="fas ' + dotIcon + '"></i></div>' +
        '<div class="timeline-content">' +
          '<h4>' + step.title + '</h4>' +
          '<p>' + step.desc + '</p>' +
        '</div>';

      timeline.appendChild(item);
    });
  }

  // ========== FUNGSI NOT FOUND ==========
  function showNotFound() {
    const loading = document.getElementById('loadingState');
    const notFound = document.getElementById('notFoundState');
    if (loading) loading.style.display = 'none';
    if (notFound) notFound.style.display = 'block';
  }

  // ========== HELPER ==========
  function formatTanggalLengkap(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  function formatKecamatan(kec) {
    if (!kec) return '-';
    return kec.split('-').map(w => 
      w.charAt(0).toUpperCase() + w.slice(1)
    ).join(' ');
  }

  function getStatusClass(status) {
    if (!status) return 'menunggu';
    const s = status.toLowerCase();
    if (s.includes('tolak')) return 'ditolak';
    if (s.includes('menunggu') || s.includes('verifikasi')) return 'menunggu';
    if (s.includes('tugas') || s.includes('dijemput') || s.includes('diperiksa') || s.includes('proses')) return 'diproses';
    if (s.includes('selesai') || s.includes('dibayar') || s.includes('diterima')) return 'selesai';
    return 'menunggu';
  }

  function getStatusIcon(status) {
    if (!status) return 'fa-clock';
    const s = status.toLowerCase();
    if (s.includes('tolak')) return 'fa-times-circle';
    if (s.includes('menunggu') || s.includes('verifikasi')) return 'fa-clock';
    if (s.includes('tugas')) return 'fa-user-check';
    if (s.includes('dijemput')) return 'fa-truck';
    if (s.includes('diperiksa')) return 'fa-weight-hanging';
    if (s.includes('dibayar')) return 'fa-money-bill-wave';
    if (s.includes('diterima')) return 'fa-hand-holding-usd';
    if (s.includes('selesai')) return 'fa-check-circle';
    return 'fa-clock';
  }

});