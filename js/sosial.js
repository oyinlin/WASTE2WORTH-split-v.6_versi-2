/* ============================================
   SOSIAL v6 - Masuk / Daftar dengan Google & Facebook (MODE DEMO)
   Karena situs ini tanpa server dan belum punya Client ID OAuth, alurnya
   disimulasikan: pengguna mengisi nama & email akun sosialnya.
   Aturan keamanan:
   - hanya untuk akun PELANGGAN (admin & supir tidak bisa lewat jalur ini)
   - email yang sudah terdaftar dengan password TIDAK boleh disambungkan
     (simulasi tidak dapat membuktikan kepemilikan email)
   Untuk OAuth sungguhan, ganti fungsi `lanjut()` dengan Google Identity Services / Facebook SDK.
   ============================================ */
(function () {
  const PROVIDER = {
    google: { nama: 'Google', ikon: 'fab fa-google', warna: '#ea4335' },
    facebook: { nama: 'Facebook', ikon: 'fab fa-facebook-f', warna: '#1877f2' }
  };
  let overlay = null, aktif = null;

  const baca = () => { try { return JSON.parse(localStorage.getItem('users')) || []; } catch (e) { return []; } };

  function tutup() {
    if (!overlay) return;
    const el = overlay; overlay = null; el.classList.remove('show'); setTimeout(() => el.remove(), 250);
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') tutup(); }

  function buka(kunci) {
    aktif = PROVIDER[kunci]; aktif.kunci = kunci;
    overlay = document.createElement('div');
    overlay.className = 'sosial-overlay';
    overlay.innerHTML =
      '<div class="sosial-box" role="dialog" aria-modal="true" aria-labelledby="sosialJudul">' +
        '<button type="button" class="sosial-x" aria-label="Tutup"><i class="fas fa-times"></i></button>' +
        '<div class="sosial-ikon"><i></i></div>' +
        '<h3 id="sosialJudul"></h3>' +
        '<p class="sosial-demo"><i class="fas fa-flask"></i> Mode demo: belum tersambung ke layanan sungguhan. Isi data akun sosialmu untuk mencoba alurnya.</p>' +
        '<div class="form-group"><label for="sosialNama">Nama</label><input type="text" id="sosialNama" class="form-control" maxlength="60" autocomplete="name"></div>' +
        '<div class="form-group"><label for="sosialEmail">Email</label><input type="email" id="sosialEmail" class="form-control" autocomplete="email" placeholder="nama@email.com"></div>' +
        '<span class="error-message" id="sosialError"></span>' +
        '<button type="button" class="btn btn-primary btn-block" id="sosialLanjut">Lanjutkan</button>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.sosial-ikon i').className = aktif.ikon;
    overlay.querySelector('.sosial-ikon').style.background = aktif.warna;
    overlay.querySelector('h3').textContent = 'Lanjutkan dengan ' + aktif.nama;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) tutup(); });
    overlay.querySelector('.sosial-x').addEventListener('click', tutup);
    overlay.querySelector('#sosialLanjut').addEventListener('click', lanjut);
    overlay.addEventListener('keydown', (e) => { if (e.key === 'Enter') lanjut(); });
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { overlay.classList.add('show'); overlay.querySelector('#sosialNama').focus(); });
  }

  function lanjut() {
    const err = overlay.querySelector('#sosialError');
    const nama = overlay.querySelector('#sosialNama').value.trim();
    const email = overlay.querySelector('#sosialEmail').value.trim().toLowerCase();
    err.textContent = '';
    if (nama.length < 3) { err.textContent = 'Nama minimal 3 karakter'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Format email tidak valid'; return; }

    const users = baca();
    let user = users.find(u => (u.email || '').toLowerCase() === email);

    if (user) {
      if (user.provider !== aktif.kunci) {
        err.textContent = user.provider
          ? 'Email ini terdaftar lewat ' + (PROVIDER[user.provider] || {}).nama + '. Gunakan tombol itu.'
          : 'Email ini sudah terdaftar dengan password. Masuk dengan email dan password.';
        return;
      }
      if (user.role !== 'pelanggan') { err.textContent = 'Jalur ini hanya untuk akun pelanggan'; return; }
    } else {
      user = {
        id: 'USR-' + Date.now().toString().slice(-8),
        nama, email, telepon: '', alamat: '',
        password: 'social$' + aktif.kunci,          // tidak bisa dipakai login dengan password
        role: 'pelanggan', provider: aktif.kunci,
        tanggalDaftar: new Date().toISOString()
      };
      users.push(user);
      localStorage.setItem('users', JSON.stringify(users));
    }
    if (user.nonaktif) { err.textContent = 'Akun ini dinonaktifkan oleh admin'; return; }

    localStorage.setItem('currentUser', JSON.stringify({
      id: user.id, nama: user.nama, email: user.email, role: user.role,
      telepon: user.telepon, alamat: user.alamat, foto: user.foto,
      sesi: 'sementara', loginAt: Date.now(), provider: aktif.kunci
    }));
    localStorage.setItem('w2w_detak', String(Date.now()));
    tutup();
    if (window.Toast) Toast.show('Berhasil masuk dengan ' + aktif.nama + '. Lengkapi nomor HP & alamat di Profil.', 'success', 3500);
    setTimeout(() => { window.location.href = Auth.dashboardUrl('pelanggan'); }, 900);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.btn-social').forEach(b => {
      b.removeAttribute('onclick');
      const kunci = b.classList.contains('google') ? 'google' : 'facebook';
      b.addEventListener('click', () => buka(kunci));
    });
  });
})();
