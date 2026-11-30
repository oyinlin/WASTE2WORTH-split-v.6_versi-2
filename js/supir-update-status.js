/* ============================================
   SUPIR UPDATE STATUS JS
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  const currentUser = Auth.getUser();
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  if (currentUser.role !== 'supir') {
    window.location.href = 'akses-ditolak.html';
    return;
  }

  document.getElementById('userName').textContent = currentUser.nama || 'Supir';
  document.getElementById('userAvatar').textContent = (currentUser.nama || 'S').charAt(0).toUpperCase();

  const urlParams = new URLSearchParams(window.location.search);
  const trxId = urlParams.get('id');

  if (!trxId) {
    document.getElementById('notFound').style.display = 'block';
    return;
  }

  const semuaPengajuan = JSON.parse(localStorage.getItem('pengajuan') || '[]');
  let trxIndex = semuaPengajuan.findIndex(t => t.id === trxId);

  if (trxIndex === -1) {
    document.getElementById('notFound').style.display = 'block';
    return;
  }

  const transaksi = semuaPengajuan[trxIndex];

  // Supir hanya boleh mengubah tugas yang ditugaskan kepadanya
  if (transaksi.supirId !== currentUser.id) {
    document.getElementById('notFound').style.display = 'block';
    return;
  }

  // Alur berurutan. "Selesai" dikonfirmasi admin setelah berat diverifikasi (bukan oleh supir).
  const URUTAN = ['Ditugaskan', 'Dijemput', 'Sedang Diperiksa', 'Selesai'];
  const SUPIR_BOLEH = ['Dijemput', 'Sedang Diperiksa'];
  const statusSaatIni = transaksi.status || 'Ditugaskan';
  let idxSaatIni = URUTAN.indexOf(statusSaatIni);
  if (['Dibayar', 'Dana Diterima'].includes(statusSaatIni)) idxSaatIni = URUTAN.length - 1;
  const idxBerikut = (idxSaatIni >= 0 && SUPIR_BOLEH.includes(URUTAN[idxSaatIni + 1])) ? idxSaatIni + 1 : -1;
  let selectedStatus = idxBerikut >= 0 ? URUTAN[idxBerikut] : statusSaatIni;

  document.getElementById('formUpdate').style.display = 'block';

  // Info transaksi
  document.getElementById('infoId').textContent = transaksi.id;
  document.getElementById('infoPelanggan').textContent = transaksi.pelangganNama || '-';
  document.getElementById('infoAlamat').textContent = transaksi.alamat || '-';

  // Jenis sampah yang dipilih pelanggan (satu pengajuan bisa berisi beberapa jenis)
  const itemsTrx = Array.isArray(transaksi.items) ? transaksi.items : [];
  (function () {
    const el = document.getElementById('infoJenis');
    el.textContent = '';
    if (!itemsTrx.length) { el.textContent = '-'; return; }
    itemsTrx.forEach(it => {
      const chip = document.createElement('span');
      chip.className = 'jenis-chip';
      chip.textContent = it.nama + ' \u2022 ' + it.berat + ' kg';
      el.appendChild(chip);
    });
  })();

  // Tautan cepat untuk supir: buka rute di Google Maps & telepon pelanggan
  (function () {
    const el = document.getElementById('infoAlamat');
    const kotak = document.createElement('div');
    if (transaksi.alamat) {
      const m = document.createElement('a');
      m.className = 'aksi-link'; m.target = '_blank'; m.rel = 'noopener';
      m.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(transaksi.alamat + ', Medan');
      m.innerHTML = '<i class="fas fa-map-marked-alt"></i> Buka di Maps';
      kotak.appendChild(m);
    }
    const tel = String(transaksi.telepon || '').replace(/[^0-9+]/g, '');
    if (tel) {
      const t = document.createElement('a');
      t.className = 'aksi-link'; t.href = 'tel:' + tel;
      t.innerHTML = '<i class="fas fa-phone"></i> Telepon pelanggan';
      kotak.appendChild(t);
    }
    el.appendChild(kotak);
  })();
  
  let estimasiBerat = 0;
  if (transaksi.items && Array.isArray(transaksi.items)) {
    estimasiBerat = transaksi.items.reduce((sum, i) => sum + (i.berat || 0), 0);
  }
  document.getElementById('infoEstimasiBerat').textContent = estimasiBerat.toFixed(1) + ' kg';
  document.getElementById('infoStatusSaat').textContent = transaksi.status || '-';

  const alasanKunci = {
    'Selesai': 'Dikonfirmasi oleh admin'
  };

  function tataLangkah() {
    document.querySelectorAll('.status-step').forEach(step => {
      const i = URUTAN.indexOf(step.dataset.status);
      step.classList.remove('done', 'locked', 'selected');
      step.querySelector('.status-step-tag')?.remove();
      let tag = '';
      if (i <= idxSaatIni) { step.classList.add('done'); tag = 'Sudah dilewati'; }
      else if (i !== idxBerikut) {
        step.classList.add('locked');
        tag = alasanKunci[step.dataset.status] || 'Menunggu langkah sebelumnya';
      }
      if (tag) {
        const t = document.createElement('span');
        t.className = 'status-step-tag';
        t.textContent = tag;
        step.querySelector('.status-step-content').appendChild(t);
      }
    });
  }

  function markActive() {
    document.querySelectorAll('.status-step').forEach(step => {
      step.classList.remove('selected');
      if (idxBerikut >= 0 && step.dataset.status === selectedStatus) step.classList.add('selected');
    });

    const beratBox = document.getElementById('beratBox');
    if (selectedStatus === 'Sedang Diperiksa' && idxBerikut >= 0) {
      beratBox.classList.add('show');
    } else {
      beratBox.classList.remove('show');
    }
  }

  // ----- Input berat aktual per jenis -----
  const listBerat = document.getElementById('itemBeratList');
  const totalEl = document.getElementById('totalBeratAktual');
  const fmtKg = (n) => (Math.round(n * 100) / 100).toString().replace('.', ',') + ' kg';
  function hitungTotalAktual() {
    let t = 0;
    listBerat.querySelectorAll('input').forEach(i => { const v = parseFloat(i.value); if (!isNaN(v) && v > 0) t += v; });
    totalEl.textContent = fmtKg(t);
    return t;
  }
  itemsTrx.forEach((it, idx) => {
    const row = document.createElement('div');
    row.className = 'item-berat-row';
    const sebelumnya = (transaksi.itemsAktual || [])[idx];
    row.innerHTML = '<div class="item-berat-nama"><strong></strong><small></small></div>' +
      '<div class="berat-input-wrapper"><input type="number" class="input-item-berat" min="0" max="1000" step="0.1" inputmode="decimal" placeholder="0"><span class="unit">kg</span></div>';
    row.querySelector('strong').textContent = it.nama;
    row.querySelector('small').textContent = 'Estimasi pelanggan: ' + it.berat + ' kg';
    const inp = row.querySelector('input');
    inp.dataset.idx = idx;
    if (sebelumnya && sebelumnya.beratAktual != null) inp.value = sebelumnya.beratAktual;
    inp.addEventListener('input', hitungTotalAktual);
    listBerat.appendChild(row);
  });
  hitungTotalAktual();

  tataLangkah();
  markActive();

  const btnSimpan = document.getElementById('btnSimpan');
  if (idxBerikut < 0) {
    btnSimpan.disabled = true;
    btnSimpan.style.opacity = '0.5';
    btnSimpan.style.cursor = 'not-allowed';
    Toast.show(
      statusSaatIni === 'Sedang Diperiksa'
        ? 'Berat sudah dilaporkan. Menunggu konfirmasi admin.'
        : 'Tidak ada langkah lanjutan untuk status ini.',
      'info', 4200);
  }

  document.querySelectorAll('.status-step').forEach(step => {
    step.addEventListener('click', () => {
      if (step.classList.contains('locked') || step.classList.contains('done')) {
        Toast.show(step.classList.contains('locked')
          ? 'Selesaikan langkah sebelumnya terlebih dahulu'
          : 'Langkah ini sudah dilewati', 'warning');
        return;
      }
      selectedStatus = step.dataset.status;
      markActive();
    });
  });

  document.getElementById('btnSimpan').addEventListener('click', () => {
    if (idxBerikut < 0 || selectedStatus !== URUTAN[idxBerikut]) return;
    // baca ulang data terbaru (admin bisa saja sudah mengubah status)
    const dataTerbaru = JSON.parse(localStorage.getItem('pengajuan') || '[]');
    const terbaru = dataTerbaru.find(t => t.id === trxId);
    if (terbaru) {
      semuaPengajuan.length = 0;
      dataTerbaru.forEach(t => semuaPengajuan.push(t));
      trxIndex = semuaPengajuan.findIndex(t => t.id === trxId);
    }
    if (!terbaru || terbaru.status !== statusSaatIni) {
      Toast.show('Status transaksi sudah berubah. Halaman dimuat ulang.', 'warning');
      setTimeout(() => window.location.reload(), 1200);
      return;
    }
    // Validasi berat per jenis kalau status "Sedang Diperiksa"
    if (selectedStatus === 'Sedang Diperiksa') {
      const err = document.getElementById('error-berat');
      const inputs = [...listBerat.querySelectorAll('input')];
      const nilai = [];
      for (const inp of inputs) {
        const raw = inp.value.trim();
        const v = parseFloat(raw);
        const nama = itemsTrx[Number(inp.dataset.idx)].nama;
        if (raw === '' || isNaN(v)) { err.textContent = 'Isi berat untuk "' + nama + '" (isi 0 jika tidak ada)'; inp.focus(); return; }
        if (v < 0 || v > 1000) { err.textContent = 'Berat "' + nama + '" harus antara 0 dan 1000 kg'; inp.focus(); return; }
        nilai.push(v);
      }
      const total = nilai.reduce((s, v) => s + v, 0);
      if (total <= 0) { err.textContent = 'Total berat harus lebih dari 0 kg'; return; }
      err.textContent = '';
      semuaPengajuan[trxIndex].itemsAktual = itemsTrx.map((it, i) => ({
        nama: it.nama, harga: it.harga || 0, beratEstimasi: it.berat, beratAktual: nilai[i]
      }));
      semuaPengajuan[trxIndex].beratAktual = Math.round(total * 100) / 100;
    }

    // Update status
    semuaPengajuan[trxIndex].status = selectedStatus;
    semuaPengajuan[trxIndex].tanggalUpdate = new Date().toISOString();

    // Simpan catatan
    const catatan = document.getElementById('catatan').value.trim();
    if (catatan) {
      semuaPengajuan[trxIndex].catatanSupir = catatan;
    }

    // Update waktu tiap status
    if (selectedStatus === 'Dijemput') {
      semuaPengajuan[trxIndex].tanggalDijemput = new Date().toISOString();
    } else if (selectedStatus === 'Sedang Diperiksa') {
      semuaPengajuan[trxIndex].tanggalDiperiksa = new Date().toISOString();
    } else if (selectedStatus === 'Selesai') {
      semuaPengajuan[trxIndex].tanggalSelesai = new Date().toISOString();
    }

    // Riwayat status (log lengkap)
    if (!semuaPengajuan[trxIndex].riwayatStatus) {
      semuaPengajuan[trxIndex].riwayatStatus = [];
    }
    semuaPengajuan[trxIndex].riwayatStatus.push({
      status: selectedStatus,
      waktu: new Date().toISOString(),
      oleh: currentUser.nama,
      keterangan: selectedStatus === 'Sedang Diperiksa' ? 'Berat aktual total: ' + semuaPengajuan[trxIndex].beratAktual + ' kg (' + (semuaPengajuan[trxIndex].itemsAktual || []).map(i => i.nama + ' ' + i.beratAktual + ' kg').join(', ') + ')' : ''
    });

    // Simpan
    localStorage.setItem('pengajuan', JSON.stringify(semuaPengajuan));

    // Tampilkan sukses
    document.getElementById('formUpdate').style.display = 'none';
    document.getElementById('successState').style.display = 'block';
  });

});