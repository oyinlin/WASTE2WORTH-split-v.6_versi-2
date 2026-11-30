/* ============================================
   LOGIN JS - Logika Login Multi-Peran
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ========== SEED DATA DEMO (jika belum ada) ==========
  seedDemoUsers();

  const form = document.getElementById('formLogin');
  const btnLogin = document.getElementById('btnLogin');

  // ========== TOGGLE PASSWORD ==========
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      const icon = btn.querySelector('i');

      if (input.type === 'password') {
        input.type = 'text';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
      } else {
        input.type = 'password';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
      }
    });
  });

  // ========== SET ERROR ==========
  function setError(fieldId, message) {
    const el = document.getElementById('error-' + fieldId);
    if (el) el.textContent = message;
  }

  function clearErrors() {
    ['email', 'password', 'login'].forEach(id => setError(id, ''));
  }

  // ========== SUBMIT LOGIN ==========
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();

    const email = document.getElementById('email').value.trim().toLowerCase();
    const password = document.getElementById('password').value;
    const remember = document.getElementById('remember').checked;

    // Validasi
    let isValid = true;

    if (!email) {
      setError('email', 'Email wajib diisi');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('email', 'Format email tidak valid');
      isValid = false;
    }

    if (!password) {
      setError('password', 'Password wajib diisi');
      isValid = false;
    }

    if (!isValid) return;

    // Loading state
    btnLogin.disabled = true;
    btnLogin.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memproses...';

    // Simulasi autentikasi (nanti ganti dengan fetch API)
    setTimeout(async () => {
      const gagalLogin = () => {
        btnLogin.disabled = false;
        btnLogin.innerHTML = '<i class="fas fa-sign-in-alt"></i> Masuk';
      };

      // ----- Penguncian sementara setelah 5 kali salah (per email) -----
      const kunci = JSON.parse(localStorage.getItem('w2w_login_gagal') || '{}');
      const catat = kunci[email] || { n: 0, sampai: 0 };
      if (catat.sampai > Date.now()) {
        setError('login', 'Terlalu banyak percobaan. Coba lagi dalam ' + Math.ceil((catat.sampai - Date.now()) / 1000) + ' detik.');
        gagalLogin();
        return;
      }

      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const idx = users.findIndex(u => u.email.toLowerCase() === email);
      const user = idx >= 0 ? users[idx] : null;
      const cocok = user ? await Auth.verify(password, user.password) : false;

      if (!user || !cocok) {
        catat.n = (catat.sampai && catat.sampai <= Date.now() ? 0 : catat.n) + 1;
        if (catat.n >= 5) { catat.sampai = Date.now() + 60 * 1000; catat.n = 0; }
        kunci[email] = catat;
        localStorage.setItem('w2w_login_gagal', JSON.stringify(kunci));
        setError('login', catat.sampai > Date.now()
          ? 'Terlalu banyak percobaan. Akun dikunci 1 menit.'
          : 'Email atau password salah');
        gagalLogin();
        return;
      }

      if (user.nonaktif) {
        setError('login', 'Akun ini dinonaktifkan oleh admin. Hubungi info@waste2worth.id.');
        gagalLogin();
        return;
      }

      // berhasil: hapus catatan gagal & upgrade hash lama (base64) ke SHA-256
      delete kunci[email];
      localStorage.setItem('w2w_login_gagal', JSON.stringify(kunci));
      if (Auth.isLegacy(user.password) && window.crypto && crypto.subtle) {
        users[idx].password = await Auth.hash(password);
        localStorage.setItem('users', JSON.stringify(users));
      }

      // Simpan session
      const session = {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
        telepon: user.telepon,
        alamat: user.alamat,
        sesi: remember ? 'ingat' : 'sementara',
        loginAt: Date.now()
      };

      localStorage.setItem('currentUser', JSON.stringify(session));
      localStorage.setItem('w2w_detak', String(Date.now()));

      if (remember) {
        localStorage.setItem('rememberEmail', email);
      } else {
        localStorage.removeItem('rememberEmail');
      }

      // Redirect sesuai peran
      let redirectUrl = 'dashboard-pelanggan.html';
      if (user.role === 'supir') redirectUrl = 'dashboard-supir.html';
      if (user.role === 'admin') redirectUrl = 'dashboard-admin.html';

      showToast('Selamat datang, ' + user.nama + '!', 'success');

      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 800);

    }, 1000);
  });

  // ========== SUDAH LOGIN (sesi "Ingat saya" masih berlaku) -> langsung ke dashboard ==========
  const sesiAktif = Auth.getUser();
  if (sesiAktif) {
    window.location.replace(Auth.dashboardUrl(sesiAktif.role));
    return;
  }

  // ========== AUTO-FILL EMAIL ==========
  const rememberedEmail = localStorage.getItem('rememberEmail');
  if (rememberedEmail) {
    document.getElementById('email').value = rememberedEmail;
    document.getElementById('remember').checked = true;
  }

  // ========== ENTER UNTUK SUBMIT ==========
  document.getElementById('password')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') form.requestSubmit();
  });

  // ========== LUPA PASSWORD ==========
  const lupaModal = document.getElementById('lupaModal');
  const tutupLupa = () => lupaModal.classList.remove('show');
  document.getElementById('linkLupa')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('lupaEmail').value = document.getElementById('email').value;
    ['lupaEmail', 'lupaPass'].forEach(id => setError(id, ''));
    lupaModal.classList.add('show');
  });
  document.getElementById('lupaClose')?.addEventListener('click', tutupLupa);
  lupaModal?.addEventListener('click', (e) => { if (e.target === lupaModal) tutupLupa(); });
  document.getElementById('btnLupa')?.addEventListener('click', async () => {
    const em = document.getElementById('lupaEmail').value.trim().toLowerCase();
    const pw = document.getElementById('lupaPass').value;
    ['lupaEmail', 'lupaPass'].forEach(id => setError(id, ''));
    let ok = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setError('lupaEmail', 'Format email tidak valid'); ok = false; }
    if (pw.length < 6) { setError('lupaPass', 'Password minimal 6 karakter'); ok = false; }
    if (!ok) return;
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const idx = users.findIndex(u => u.email.toLowerCase() === em);
    if (idx === -1) { setError('lupaEmail', 'Email tidak terdaftar'); return; }
    users[idx].password = await Auth.hash(pw);
    localStorage.setItem('users', JSON.stringify(users));
    tutupLupa();
    document.getElementById('email').value = em;
    document.getElementById('password').value = '';
    Toast.show('Password berhasil diganti. Silakan masuk.', 'success');
  });

  // ========== TOAST ==========
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.innerHTML = '<i class="fas fa-' + (type === 'success' ? 'check-circle' : 'info-circle') + '"></i> <span>' + message + '</span>';
    toast.style.cssText = 'position: fixed; top: 30px; right: 30px; background: ' + (type === 'success' ? '#4caf50' : '#2196f3') + '; color: white; padding: 16px 24px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.2); display: flex; align-items: center; gap: 12px; font-weight: 600; z-index: 9999;';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

});

/* ============================================
   SEED DEMO USERS - untuk testing
   ============================================ */
function seedDemoUsers() {
  // data demo kini disiapkan oleh common.js (di semua halaman); fungsi ini dipertahankan agar kompatibel
}
