/* ============================================
   FORM PENJEMPUTAN JS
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

  // ========== PREFILL DATA USER ==========
  document.getElementById('nama').value = currentUser.nama || '';
  document.getElementById('telepon').value = currentUser.telepon || '';
  document.getElementById('alamat').value = currentUser.alamat || '';

  // ========== DAFTAR SAMPAH (dari kalkulator atau ditambah langsung di sini) ==========
  const daftarSampah = JSON.parse(localStorage.getItem('daftarSampah') || '[]');
  const kecamatanTerpilih = localStorage.getItem('kecamatanTerpilih') || '';
  if (kecamatanTerpilih) document.getElementById('kecamatan').value = kecamatanTerpilih;

  const simpanDaftar = () => localStorage.setItem('daftarSampah', JSON.stringify(daftarSampah));

  // pilihan jenis memakai harga dari admin (atau harga bawaan)
  function isiPilihanJenis() {
    const admin = JSON.parse(localStorage.getItem('hargaSampah') || '[]');
    const harga = admin.length ? admin : [
      { nama: 'Plastik', harga: 5000 }, { nama: 'Kardus', harga: 4000 }, { nama: 'Kertas', harga: 3000 },
      { nama: 'Logam', harga: 10000 }, { nama: 'Kaleng', harga: 7000 }, { nama: 'Botol Plastik', harga: 6000 }
    ];
    const sel = document.getElementById('pilihJenis');
    harga.forEach(h => {
      const o = document.createElement('option');
      o.value = h.nama; o.dataset.harga = h.harga;
      o.textContent = h.nama + ' (Rp ' + Number(h.harga).toLocaleString('id-ID') + '/kg)';
      sel.appendChild(o);
    });
  }
  isiPilihanJenis();

  document.getElementById('btnTambahJenis').addEventListener('click', () => {
    const sel = document.getElementById('pilihJenis');
    const inp = document.getElementById('pilihBerat');
    const err = document.getElementById('error-tambahJenis');
    const nama = sel.value;
    const berat = parseFloat(inp.value);
    err.textContent = '';
    if (!nama) { err.textContent = 'Pilih jenis sampah terlebih dahulu'; return; }
    if (inp.value.trim() === '' || isNaN(berat) || berat < 1) { err.textContent = 'Berat minimal 1 kg'; return; }
    if (berat > 1000) { err.textContent = 'Berat maksimal 1000 kg per jenis'; return; }
    const harga = Number(sel.selectedOptions[0].dataset.harga) || 0;
    const ada = daftarSampah.find(i => i.nama === nama);
    if (ada) {
      if (ada.berat + berat > 1000) { err.textContent = 'Total berat ' + nama + ' maksimal 1000 kg'; return; }
      ada.berat = Math.round((ada.berat + berat) * 10) / 10;
    } else daftarSampah.push({ nama, berat, harga });
    simpanDaftar();
    sel.value = ''; inp.value = '';
    renderDaftarSampah(daftarSampah);
  });

  // ========== RENDER DAFTAR SAMPAH ==========
  function renderDaftarSampah(items) {
    const kosong = items.length === 0;
    document.getElementById('emptySampah').style.display = kosong ? 'block' : 'none';
    document.getElementById('daftarSampahBox').style.display = kosong ? 'none' : 'block';

    const tbody = document.getElementById('bodySampah');
    tbody.innerHTML = '';
    let total = 0;

    items.forEach((item, idx) => {
      const subtotal = item.berat * item.harga;
      total += subtotal;
      const row = document.createElement('tr');
      row.innerHTML = '<td><strong></strong></td><td></td><td><strong></strong></td>' +
        '<td><button type="button" class="btn-hapus-item" aria-label="Hapus"><i class="fas fa-trash"></i></button></td>';
      row.children[0].firstChild.textContent = item.nama;
      row.children[1].textContent = item.berat + ' kg';
      row.children[2].firstChild.textContent = 'Rp ' + subtotal.toLocaleString('id-ID');
      row.querySelector('.btn-hapus-item').addEventListener('click', () => {
        daftarSampah.splice(idx, 1); simpanDaftar(); renderDaftarSampah(daftarSampah);
      });
      tbody.appendChild(row);
    });

    document.getElementById('totalEstimasi').textContent = 'Rp ' + total.toLocaleString('id-ID');
  }
  renderDaftarSampah(daftarSampah);

  // ========== SET MIN DATE ==========
  const tanggalInput = document.getElementById('tanggal');
  const today = new Date();
  today.setDate(today.getDate() + 1); // Minimal besok
  // pakai tanggal lokal (toISOString memakai UTC dan bisa meleset sehari)
  const pad = (n) => String(n).padStart(2, '0');
  const minDate = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
  const batas = new Date(); batas.setDate(batas.getDate() + 30);
  const maxDate = batas.getFullYear() + '-' + pad(batas.getMonth() + 1) + '-' + pad(batas.getDate());
  tanggalInput.setAttribute('min', minDate);
  tanggalInput.setAttribute('max', maxDate);

  // ========== UNGGAH FOTO SAMPAH (opsional) ==========
  let fotoData = null;
  const fotoInput = document.getElementById('foto');
  const fotoPreview = document.getElementById('fotoPreview');
  const fotoImg = document.getElementById('fotoImg');
  const fotoError = document.getElementById('error-foto');

  function resetFoto() {
    fotoData = null;
    if (fotoInput) fotoInput.value = '';
    if (fotoPreview) fotoPreview.style.display = 'none';
  }

  fotoInput?.addEventListener('change', () => {
    fotoError.textContent = '';
    const file = fotoInput.files[0];
    if (!file) { resetFoto(); return; }
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      fotoError.textContent = 'Format foto harus JPG, PNG, atau WEBP';
      resetFoto(); return;
    }
    if (file.size > 5 * 1024 * 1024) {
      fotoError.textContent = 'Ukuran foto maksimal 5 MB';
      resetFoto(); return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // perkecil agar hemat penyimpanan browser
        const skala = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * skala);
        c.height = Math.round(img.height * skala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        fotoData = c.toDataURL('image/jpeg', 0.72);
        fotoImg.src = fotoData;
        fotoPreview.style.display = 'flex';
      };
      img.onerror = () => { fotoError.textContent = 'Foto tidak dapat dibaca'; resetFoto(); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  document.getElementById('fotoHapus')?.addEventListener('click', resetFoto);

  // ========== HELPER ==========
  function setError(fieldId, message) {
    const el = document.getElementById('error-' + fieldId);
    if (el) el.textContent = message;
  }

  function clearErrors() {
    ['nama', 'telepon', 'kecamatan', 'alamat', 'tanggal', 'jam'].forEach(id => setError(id, ''));
  }

  // ========== VALIDASI ==========
  const validators = {
    nama: (val) => {
      if (!val) return 'Nama penerima wajib diisi';
      if (val.length < 3) return 'Nama minimal 3 karakter';
      if (!/^[a-zA-Z\s.'-]+$/.test(val)) return 'Nama hanya boleh huruf';
      return '';
    },
    telepon: (val) => {
      if (!val) return 'Nomor HP wajib diisi';
      const clean = val.replace(/[\s-]/g, '');
      if (!/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(clean)) {
        return 'Format nomor HP tidak valid';
      }
      return '';
    },
    kecamatan: (val) => {
      if (!val) return 'Kecamatan wajib dipilih';
      return '';
    },
    alamat: (val) => {
      if (!val) return 'Alamat wajib diisi';
      if (val.length < 10) return 'Alamat minimal 10 karakter';
      if (!/[a-zA-Z]/.test(val)) return 'Alamat harus berisi huruf';
      return '';
    },
    tanggal: (val) => {
      if (!val) return 'Tanggal wajib diisi';
      // bandingkan sebagai teks YYYY-MM-DD (aman di semua zona waktu)
      if (val < minDate) return 'Penjemputan tidak bisa di hari yang sama. Pilih mulai besok (minimal H-1)';
      if (val > maxDate) return 'Penjemputan maksimal 30 hari ke depan';
      return '';
    },
    jam: (val) => {
      if (!val) return 'Jam wajib dipilih';
      return '';
    }
  };

  // ========== REAL-TIME VALIDATION ==========
  Object.keys(validators).forEach(fieldId => {
    const input = document.getElementById(fieldId);
    if (!input) return;
    
    input.addEventListener('blur', () => {
      const error = validators[fieldId](input.value.trim());
      setError(fieldId, error);
    });
    
    input.addEventListener('input', () => {
      if (document.getElementById('error-' + fieldId).textContent) {
        const error = validators[fieldId](input.value.trim());
        setError(fieldId, error);
      }
    });
  });

  // ========== SUBMIT ==========
  const form = document.getElementById('formPenjemputan');
  const btnSubmit = document.getElementById('btnSubmit');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();

    // Cek apakah ada sampah
    if (daftarSampah.length === 0) {
      showToast('Tambahkan minimal satu jenis sampah terlebih dahulu', 'error');
      document.getElementById('pilihJenis').focus();
      return;
    }

    const data = {
      nama: document.getElementById('nama').value.trim(),
      telepon: document.getElementById('telepon').value.trim(),
      kecamatan: document.getElementById('kecamatan').value,
      alamat: document.getElementById('alamat').value.trim(),
      catatan: document.getElementById('catatan').value.trim(),
      tanggal: document.getElementById('tanggal').value,
      jam: document.getElementById('jam').value
    };

    // Validasi semua field
    let isValid = true;
    Object.keys(validators).forEach(fieldId => {
      const error = validators[fieldId](data[fieldId] || '');
      if (error) {
        setError(fieldId, error);
        isValid = false;
      }
    });

    if (!isValid) {
      const firstError = document.querySelector('.error-message:not(:empty)');
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // Loading state
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memproses...';

    // Simulasi kirim ke server
    setTimeout(() => {
      // Buat ID transaksi
      const trxId = 'TRX-' + Date.now().toString().slice(-8);
      
      // Buat objek pengajuan
      const pengajuan = {
        id: trxId,
        userId: currentUser.id,
        pelangganNama: data.nama,
        telepon: data.telepon,
        kecamatan: data.kecamatan,
        alamat: data.alamat,
        catatan: data.catatan,
        foto: fotoData,
        tanggalJemput: data.tanggal,
        jamJemput: data.jam,
        items: daftarSampah,
        totalEstimasi: daftarSampah.reduce((sum, item) => sum + (item.berat * item.harga), 0),
        totalBerat: daftarSampah.reduce((sum, item) => sum + item.berat, 0),
        status: 'Menunggu Verifikasi',
        tanggal: new Date().toISOString()
      };

      // Simpan ke localStorage
      const semuaPengajuan = JSON.parse(localStorage.getItem('pengajuan') || '[]');
      semuaPengajuan.push(pengajuan);
      localStorage.setItem('pengajuan', JSON.stringify(semuaPengajuan));

      // Hapus data kalkulator (karena sudah dipakai)
      localStorage.removeItem('daftarSampah');
      localStorage.removeItem('kecamatanTerpilih');

      // Update step progress
      document.querySelectorAll('.step')[2].classList.add('active');

      // Notifikasi sukses
      showToast('Pengajuan berhasil! Admin akan memverifikasi.', 'success');

      // Redirect ke riwayat
      setTimeout(() => {
        window.location.href = 'riwayat.html';
      }, 1800);

    }, 1200);
  });

  // ========== TOAST ==========
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML = 
      '<i class="fas fa-' + (type === 'success' ? 'check-circle' : 'exclamation-circle') + '"></i>' +
      '<span>' + message + '</span>';
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'slideIn 0.4s ease reverse';
      setTimeout(() => toast.remove(), 400);
    }, 3000);
  }

});