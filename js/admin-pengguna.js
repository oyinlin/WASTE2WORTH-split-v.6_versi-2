/* ============================================
   ADMIN PENGGUNA & DATA v5
   - Daftar pengguna, cari/filter, aktifkan/nonaktifkan akun
   - Cadangkan & pulihkan data (JSON)
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
  const sesi = Shell.init({ roles: ['admin'] });
  if (!sesi) return;

  const $ = (id) => document.getElementById(id);
  const getUsers = () => JSON.parse(localStorage.getItem('users') || '[]');
  const saveUsers = (u) => localStorage.setItem('users', JSON.stringify(u));
  const tgl = (iso) => iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
  const ROLE = { admin: 'Admin', supir: 'Supir', pelanggan: 'Pelanggan' };

  function render() {
    const semua = getUsers();
    $('sTotal').textContent = semua.length;
    $('sPelanggan').textContent = semua.filter(u => u.role === 'pelanggan').length;
    $('sSupir').textContent = semua.filter(u => u.role === 'supir').length;
    $('sNonaktif').textContent = semua.filter(u => u.nonaktif).length;

    const q = $('cariUser').value.trim().toLowerCase(), role = $('filterRole').value;
    const hasil = semua.filter(u =>
      (!role || u.role === role) && (!q || (u.nama || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)));

    const body = $('bodyUser'); body.innerHTML = '';
    $('kosongUser').style.display = hasil.length ? 'none' : 'block';
    hasil.forEach(u => {
      const tr = document.createElement('tr');
      const saya = u.id === sesi.id;
      tr.innerHTML =
        '<td><div class="user-cell"><span class="mini-avatar"></span><div><strong class="u-nama"></strong><small class="u-email"></small></div></div></td>' +
        '<td><span class="role-chip role-' + u.role + '">' + (ROLE[u.role] || u.role) + '</span></td>' +
        '<td class="u-tel"></td><td>' + tgl(u.tanggalDaftar) + '</td>' +
        '<td><span class="status-badge ' + (u.nonaktif ? 'status-ditolak' : 'status-selesai') + '">' + (u.nonaktif ? 'Nonaktif' : 'Aktif') + '</span></td>' +
        '<td></td>';
      tr.querySelector('.mini-avatar').textContent = (u.nama || 'U').charAt(0).toUpperCase();
      tr.querySelector('.u-nama').textContent = u.nama + (saya ? ' (kamu)' : '');
      tr.querySelector('.u-email').textContent = u.email;
      tr.querySelector('.u-tel').textContent = u.telepon || '-';

      const aksi = tr.lastElementChild;
      if (saya) aksi.innerHTML = '<span class="muted">-</span>';
      else {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn-mini ' + (u.nonaktif ? 'btn-mini-ok' : 'btn-mini-danger');
        b.innerHTML = u.nonaktif ? '<i class="fas fa-user-check"></i> Aktifkan' : '<i class="fas fa-user-slash"></i> Nonaktifkan';
        b.addEventListener('click', () => toggle(u.id));
        aksi.appendChild(b);
      }
      body.appendChild(tr);
    });
  }

  function toggle(id) {
    const semua = getUsers();
    const i = semua.findIndex(u => u.id === id);
    if (i < 0) return;
    const u = semua[i];
    if (!u.nonaktif && u.role === 'admin' && semua.filter(x => x.role === 'admin' && !x.nonaktif).length <= 1) {
      Toast.show('Tidak bisa menonaktifkan admin aktif terakhir', 'error'); return;
    }
    if (!u.nonaktif && u.role === 'supir' && semua.filter(x => x.role === 'supir' && !x.nonaktif).length <= 2) {
      Toast.show('Minimal harus ada 2 supir aktif. Tambah supir baru dulu sebelum menonaktifkan.', 'error', 4200); return;
    }
    if (!u.nonaktif && !confirm('Nonaktifkan akun ' + u.nama + '? Pengguna tidak bisa masuk sampai diaktifkan lagi.')) return;
    u.nonaktif = !u.nonaktif;
    saveUsers(semua);
    Toast.show('Akun ' + u.nama + (u.nonaktif ? ' dinonaktifkan' : ' diaktifkan'), u.nonaktif ? 'warning' : 'success');
    render();
  }

  // ----- Tambah supir baru -----
  $('btnTambahSupir').addEventListener('click', () => {
    const box = Reader.buat('reader-form');
    box.innerHTML =
      '<h2 class="reader-judul">Tambah Supir</h2>' +
      '<div class="form-supir">' +
      '<label>Nama lengkap<input type="text" id="sNamaBaru" maxlength="60" class="form-control"></label>' +
      '<label>Email<input type="email" id="sEmailBaru" class="form-control" autocomplete="off"></label>' +
      '<label>Nomor HP<input type="tel" id="sHpBaru" class="form-control" placeholder="08xx-xxxx-xxxx"></label>' +
      '<label>Password awal<input type="password" id="sPassBaru" class="form-control" placeholder="Minimal 6 karakter" autocomplete="new-password"></label>' +
      '<span class="error-message" id="sErr"></span>' +
      '<button type="button" class="btn btn-primary btn-block" id="sSimpan"><i class="fas fa-save"></i> Simpan Supir</button></div>';
    box.querySelector('#sSimpan').addEventListener('click', async () => {
      const nama = box.querySelector('#sNamaBaru').value.trim();
      const email = box.querySelector('#sEmailBaru').value.trim().toLowerCase();
      const hp = box.querySelector('#sHpBaru').value.trim();
      const pw = box.querySelector('#sPassBaru').value;
      const err = box.querySelector('#sErr');
      err.textContent = '';
      if (nama.length < 3) { err.textContent = 'Nama minimal 3 karakter'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Format email tidak valid'; return; }
      if (!/^(\+62|62|0)8[0-9\s-]{7,14}$/.test(hp)) { err.textContent = 'Nomor HP tidak valid'; return; }
      if (pw.length < 6) { err.textContent = 'Password minimal 6 karakter'; return; }
      const semua = getUsers();
      if (semua.some(u => (u.email || '').toLowerCase() === email)) { err.textContent = 'Email sudah terdaftar'; return; }
      semua.push({ id: 'USR-' + Date.now().toString().slice(-8), nama, email, telepon: hp, alamat: 'Medan', password: await Auth.hash(pw), role: 'supir', statusAktif: true, tanggalDaftar: new Date().toISOString() });
      saveUsers(semua);
      Reader.tutup();
      Toast.show('Supir ' + nama + ' ditambahkan', 'success');
      render();
    });
  });

  $('cariUser').addEventListener('input', render);
  $('filterRole').addEventListener('change', render);
  render();

  // ----- Cadangkan -----
  const KUNCI = ['users', 'pengajuan', 'penarikan', 'hargaSampah', 'mitraBankSampah', 'beritaList', 'edukasiList', 'katalogProduk', 'ulasan', 'penukaranPoin'];
  $('btnBackup').addEventListener('click', () => {
    const paket = { app: 'waste2worth', versi: 5, dibuat: new Date().toISOString(), data: {} };
    KUNCI.forEach(k => { const v = localStorage.getItem(k); if (v) { try { paket.data[k] = JSON.parse(v); } catch (e) { /* lewati */ } } });
    const url = URL.createObjectURL(new Blob([JSON.stringify(paket, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'cadangan-waste2worth-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    Toast.show('Cadangan diunduh', 'success');
  });

  // ----- Pulihkan (validasi ketat, hanya kunci yang diizinkan) -----
  $('fileRestore').addEventListener('change', () => {
    const err = $('error-restore'); err.textContent = '';
    const file = $('fileRestore').files[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { err.textContent = 'Ukuran file terlalu besar (maks. 20 MB)'; return; }
    const r = new FileReader();
    r.onload = () => {
      let paket;
      try { paket = JSON.parse(r.result); } catch (e) { err.textContent = 'File bukan JSON yang valid'; return; }
      if (!paket || paket.app !== 'waste2worth' || typeof paket.data !== 'object') { err.textContent = 'Ini bukan file cadangan Waste2Worth'; return; }
      const dipakai = KUNCI.filter(k => Array.isArray(paket.data[k]));
      if (!dipakai.length || !Array.isArray(paket.data.users) || !paket.data.users.some(u => u && u.role === 'admin')) {
        err.textContent = 'Cadangan tidak lengkap (harus memuat pengguna dan minimal satu admin)'; return;
      }
      if (!confirm('Pulihkan data dari file ini? Data saat ini pada ' + dipakai.length + ' kategori akan DIGANTI.')) { $('fileRestore').value = ''; return; }
      dipakai.forEach(k => localStorage.setItem(k, JSON.stringify(paket.data[k])));
      // sesi saat ini tetap, tetapi pastikan akunnya masih ada
      const ada = paket.data.users.find(u => u.id === sesi.id);
      if (!ada) localStorage.removeItem('currentUser');
      Toast.show('Data berhasil dipulihkan', 'success');
      setTimeout(() => location.reload(), 900);
    };
    r.readAsText(file);
  });
});
