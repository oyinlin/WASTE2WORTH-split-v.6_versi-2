/* ============================================
   PROFIL v5 - Ubah data diri & ganti password (semua peran)
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
  const sesi = Shell.init();
  if (!sesi) return;

  const users = () => JSON.parse(localStorage.getItem('users') || '[]');
  const cari = () => users().find(u => u.id === sesi.id);
  const akun = cari();
  if (!akun) { Toast.show('Data akun tidak ditemukan. Silakan masuk ulang.', 'error'); return; }

  const $ = (id) => document.getElementById(id);
  const setErr = (id, msg) => { $('error-' + id).textContent = msg || ''; };
  const tampil = (u) => {
    $('profilAvatar').textContent = (u.nama || 'U').charAt(0).toUpperCase();
    $('profilNama').textContent = u.nama;
    $('profilRole').textContent = { admin: 'Admin', supir: 'Supir', pelanggan: 'Pelanggan' }[u.role] || u.role;
    $('profilEmail').textContent = u.email;
    $('profilDaftar').textContent = 'Bergabung ' + (u.tanggalDaftar ? new Date(u.tanggalDaftar).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-');
  };
  tampil(akun);
  $('pNama').value = akun.nama || '';
  $('pEmail').value = akun.email || '';
  const akunSosial = !!akun.provider;     // akun Google/Facebook tidak punya password lokal
  if (akunSosial) {
    $('pEmail').disabled = true;
    $('pEmail').title = 'Email akun ' + akun.provider + ' tidak dapat diubah di sini';
    $('formPassword').style.display = 'none';
  }
  $('pEmail').addEventListener('input', () => {
    $('grupEmailPass').style.display = $('pEmail').value.trim().toLowerCase() !== (cari().email || '').toLowerCase() ? '' : 'none';
  });

  // ----- Foto profil -----
  const tampilFoto = () => {
    const u = cari() || akun;
    const av = $('profilAvatar');
    if (u.foto) { av.textContent = ''; av.style.backgroundImage = 'url("' + u.foto + '")'; av.style.backgroundSize = 'cover'; av.style.backgroundPosition = 'center'; }
    else { av.style.backgroundImage = ''; av.textContent = (u.nama || 'U').charAt(0).toUpperCase(); }
    $('btnHapusFoto').style.display = u.foto ? '' : 'none';
    Avatar.apply();
  };
  const simpanFoto = (dataUrl) => {
    const semua = users(); const i = semua.findIndex(u => u.id === sesi.id);
    if (i < 0) return;
    if (dataUrl) semua[i].foto = dataUrl; else delete semua[i].foto;
    localStorage.setItem('users', JSON.stringify(semua));
    const cur = Auth.getUser() || {};
    if (dataUrl) cur.foto = dataUrl; else delete cur.foto;
    localStorage.setItem('currentUser', JSON.stringify(cur));
    tampilFoto();
  };
  $('inputFoto').addEventListener('change', async () => {
    setErr('foto', '');
    const f = $('inputFoto').files[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setErr('foto', 'Format harus JPG, PNG, atau WEBP'); return; }
    if (f.size > 5 * 1024 * 1024) { setErr('foto', 'Ukuran foto maksimal 5 MB'); return; }
    try { simpanFoto(await Avatar.kecilkan(f, 256)); Toast.show('Foto profil diperbarui', 'success'); }
    catch (e) { setErr('foto', e.message); }
    $('inputFoto').value = '';
  });
  $('btnHapusFoto').addEventListener('click', () => { simpanFoto(null); Toast.show('Foto profil dihapus', 'info'); });
  tampilFoto();
  $('pTelepon').value = akun.telepon || '';
  $('pAlamat').value = akun.alamat || '';

  // Poin hijau untuk pelanggan
  if (akun.role === 'pelanggan') {
    const k = Keuangan.hitung(akun.id);
    $('profilPoin').textContent = k.poinSaldo.toLocaleString('id-ID') + ' Poin Hijau \u2022 ' + k.level.nama;
    $('profilSaldoWrap').style.display = '';
  }

  // ----- Simpan data diri -----
  $('formProfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    ['pNama', 'pEmail', 'pEmailPass', 'pTelepon', 'pAlamat'].forEach(i => setErr(i, ''));
    const nama = $('pNama').value.trim(), tel = $('pTelepon').value.trim(), alamat = $('pAlamat').value.trim();
    const emailBaru = $('pEmail').value.trim().toLowerCase();
    let ok = true;
    const emailBerubah = !akunSosial && emailBaru !== (cari().email || '').toLowerCase();
    if (!akunSosial) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBaru)) { setErr('pEmail', 'Format email tidak valid'); ok = false; }
      else if (emailBerubah && users().some(u => u.id !== sesi.id && (u.email || '').toLowerCase() === emailBaru)) { setErr('pEmail', 'Email sudah dipakai akun lain'); ok = false; }
    }
    if (emailBerubah && ok) {
      const lama = users().find(u => u.id === sesi.id);
      if (!$('pEmailPass').value) { setErr('pEmailPass', 'Masukkan password saat ini untuk mengganti email'); ok = false; }
      else if (!(await Auth.verify($('pEmailPass').value, lama.password))) { setErr('pEmailPass', 'Password salah'); ok = false; }
    }
    if (nama.length < 3) { setErr('pNama', 'Nama minimal 3 karakter'); ok = false; }
    if (!/^(\+62|62|0)8[0-9\s-]{7,14}$/.test(tel)) { setErr('pTelepon', 'Nomor HP tidak valid (contoh 0812-3456-7890)'); ok = false; }
    if (alamat.length < 10) { setErr('pAlamat', 'Alamat minimal 10 karakter'); ok = false; }
    if (!ok) return;

    const semua = users();
    const i = semua.findIndex(u => u.id === sesi.id);
    if (i < 0) return;
    semua[i].nama = nama; semua[i].telepon = tel; semua[i].alamat = alamat;
    if (emailBerubah) semua[i].email = emailBaru;
    localStorage.setItem('users', JSON.stringify(semua));

    const cur = Auth.getUser() || {};
    Object.assign(cur, { nama, telepon: tel, alamat });
    if (emailBerubah) { cur.email = emailBaru; $('pEmailPass').value = ''; $('grupEmailPass').style.display = 'none'; }
    localStorage.setItem('currentUser', JSON.stringify(cur));
    tampil(semua[i]);
    $('userName').textContent = nama;
    if (!semua[i].foto) $('userAvatar').textContent = nama.charAt(0).toUpperCase();
    $('profilAvatar').textContent = semua[i].foto ? '' : nama.charAt(0).toUpperCase();
    Toast.show('Profil berhasil diperbarui', 'success');
  });

  // ----- Ganti password -----
  $('formPassword').addEventListener('submit', async (e) => {
    e.preventDefault();
    ['pLama', 'pBaru', 'pKonf'].forEach(i => setErr(i, ''));
    const lama = $('pLama').value, baru = $('pBaru').value, konf = $('pKonf').value;
    let ok = true;
    if (!lama) { setErr('pLama', 'Password saat ini wajib diisi'); ok = false; }
    if (baru.length < 6) { setErr('pBaru', 'Password baru minimal 6 karakter'); ok = false; }
    else if (baru === lama) { setErr('pBaru', 'Password baru harus berbeda dari yang lama'); ok = false; }
    if (konf !== baru) { setErr('pKonf', 'Konfirmasi password tidak sama'); ok = false; }
    if (!ok) return;

    const semua = users();
    const i = semua.findIndex(u => u.id === sesi.id);
    if (i < 0 || !(await Auth.verify(lama, semua[i].password))) { setErr('pLama', 'Password saat ini salah'); return; }
    semua[i].password = await Auth.hash(baru);
    localStorage.setItem('users', JSON.stringify(semua));
    $('formPassword').reset();
    Toast.show('Password berhasil diganti', 'success');
  });
});
