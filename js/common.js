/* ============================================
   COMMON JS - Waste2Worth
   ============================================ */

// ========== ROOT SITUS (anti 404 di GitHub Pages) ==========
// Semua redirect dihitung dari lokasi file common.js, jadi tetap benar
// baik dibuka dari index.html (root) maupun dari folder pages/, dan
// baik di localhost maupun di https://user.github.io/nama-repo/
const SITE_ROOT = (() => {
  const src = document.currentScript && document.currentScript.src;
  if (src) return src.replace(/js\/common\.js(\?.*)?$/, '');
  return new URL('../', window.location.href).href;
})();
window.SITE_ROOT = SITE_ROOT;

// ========== MASA BERLAKU SESI ("Ingat saya") ==========
// - Dicentang   : sesi "ingat", tetap masuk 30 hari
// - Tidak       : sesi "sementara", berakhir saat browser ditutup
//   (ditandai detak jantung tab; bila tidak ada detak > 20 detik berarti browser sudah ditutup)
(function () {
  const HARI30 = 30 * 24 * 60 * 60 * 1000;
  const BATAS_DETAK = 20 * 1000;
  let user = null;
  try { user = JSON.parse(localStorage.getItem('currentUser')); } catch (e) { user = null; }
  if (!user) return;

  const kadaluarsa =
    (user.sesi === 'ingat' && user.loginAt && Date.now() - user.loginAt > HARI30) ||
    (user.sesi === 'sementara' &&
      Date.now() - Number(localStorage.getItem('w2w_detak') || 0) > BATAS_DETAK);

  if (kadaluarsa) {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('w2w_detak');
    return;
  }

  if (user.sesi === 'sementara') {
    const detak = () => localStorage.setItem('w2w_detak', String(Date.now()));
    detak();
    setInterval(detak, 5000);
  }
})();

document.addEventListener('DOMContentLoaded', () => {

  // ========== NAVBAR SCROLL ==========
  const navbar = document.getElementById('navbar');
  const scrollTopBtn = document.getElementById('scrollTop');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar?.classList.add('scrolled');
      scrollTopBtn?.classList.add('show');
    } else {
      navbar?.classList.remove('scrolled');
      scrollTopBtn?.classList.remove('show');
    }
  });

  // ========== MOBILE MENU ==========
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  navToggle?.addEventListener('click', () => {
    navMenu?.classList.toggle('active');
    const icon = navToggle.querySelector('i');
    if (navMenu?.classList.contains('active')) {
      icon.classList.replace('fa-bars', 'fa-times');
    } else {
      icon.classList.replace('fa-times', 'fa-bars');
    }
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navMenu?.classList.remove('active');
      const icon = navToggle?.querySelector('i');
      if (icon) {
        icon.classList.remove('fa-times');
        icon.classList.add('fa-bars');
      }
    });
  });

  // ========== SCROLL TO TOP ==========
  scrollTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ========== SMOOTH SCROLL ==========
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const offset = 80;
        const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    });
  });

});

// ========== AUTH HELPERS ==========
const Auth = {
  // ----- Password: SHA-256 + salt acak (WebCrypto). Fallback base64 bila crypto tidak tersedia -----
  // Catatan: ini tetap penyimpanan di browser (demo). Produksi wajib hash di server.
  async hash(pw) {
    if (window.crypto && crypto.subtle) {
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, '0')).join('');
      return 'sha256$' + salt + '$' + await this._sha(salt + pw);
    }
    return btoa(pw);
  },
  async _sha(txt) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  },
  isLegacy(stored) { return typeof stored === 'string' && !stored.startsWith('sha256$'); },
  async verify(pw, stored) {
    if (typeof stored !== 'string') return false;
    if (stored.startsWith('sha256$')) {
      if (!(window.crypto && crypto.subtle)) return false;
      const [, salt, hex] = stored.split('$');
      return (await this._sha(salt + pw)) === hex;
    }
    try { return atob(stored) === pw; } catch (e) { return false; }
  },

  getUser() {
    try {
      return JSON.parse(localStorage.getItem('currentUser'));
    } catch {
      return null;
    }
  },
  setUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
  },
  logout() {
    localStorage.removeItem('currentUser');
    window.location.href = SITE_ROOT + 'pages/login.html';
  },
  dashboardUrl(role) {
    const r = role || (this.getUser() || {}).role;
    if (r === 'supir') return SITE_ROOT + 'pages/dashboard-supir.html';
    if (r === 'admin') return SITE_ROOT + 'pages/dashboard-admin.html';
    return SITE_ROOT + 'pages/dashboard-pelanggan.html';
  },
  isLoggedIn() {
    return this.getUser() !== null;
  },
  hasRole(roles) {
    const user = this.getUser();
    if (!user) return false;
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    return allowedRoles.includes(user.role);
  },
  requireRole(roles) {
    const user = this.getUser();
    if (!user) {
      window.location.href = SITE_ROOT + 'pages/login.html';
      return false;
    }
    if (roles && !this.hasRole(roles)) {
      window.location.href = SITE_ROOT + 'pages/akses-ditolak.html';
      return false;
    }
    return true;
  }
};

// ========== FORMAT HELPERS ==========
const Format = {
  rupiah(angka) {
    return 'Rp ' + Number(angka).toLocaleString('id-ID');
  },
  number(angka) {
    return Number(angka).toLocaleString('id-ID');
  },
  tanggal(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
};

// ========== COUNTER ANIMASI ==========
function animateCounter(element, target, duration = 2000) {
  const start = 0;
  const increment = target / (duration / 16);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      element.textContent = Format.number(target);
      clearInterval(timer);
    } else {
      element.textContent = Format.number(Math.floor(current));
    }
  }, 16);
}

// ========== EXPORT KE WINDOW ==========
window.Auth = Auth;
window.Format = Format;
window.animateCounter = animateCounter;

// ============================================
// FUNGSI BUKA & TUTUP MODAL AUTH
// ============================================
function openModal(type) {
  const modal = document.getElementById('authModal');
  
  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('show');
    document.body.classList.add('modal-open');
    
    if (typeof switchAuthTab === 'function' && type) {
      switchAuthTab(type);
    }
  }
}

function closeModal() {
  const modal = document.getElementById('authModal');
  
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('show');
    document.body.classList.remove('modal-open');
  }
}

window.addEventListener('click', function(event) {
  const modal = document.getElementById('authModal');
  if (event.target === modal) {
    closeModal();
  }
});

// ============================================
// TOAST GLOBAL (pengganti alert bawaan browser)
// ============================================
const Toast = {
  show(message, type = 'info', duration = 3200) {
    let wrap = document.getElementById('toastWrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'toastWrap';
      wrap.className = 'toast-wrap';
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }
    const icons = {
      success: 'fa-check-circle',
      error: 'fa-exclamation-circle',
      warning: 'fa-exclamation-triangle',
      info: 'fa-info-circle'
    };
    const el = document.createElement('div');
    el.className = 'w2w-toast w2w-toast-' + type;
    const icon = document.createElement('i');
    icon.className = 'fas ' + (icons[type] || icons.info);
    const text = document.createElement('span');
    text.textContent = message;
    el.appendChild(icon);
    el.appendChild(text);
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 350);
    }, duration);
  }
};
window.Toast = Toast;

// ============================================
// NAVBAR PUBLIK: penanda halaman aktif + tombol sesuai status login
// Satu jalur keluar saja: tombol "Keluar" hanya ada di dashboard.
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  const navMenu = document.getElementById('navMenu');
  if (!navMenu) return; // halaman tanpa menu (login/register/dashboard)

  // ----- Penanda halaman aktif -----
  const alias = { 'detail-transaksi.html': 'riwayat.html' };
  let current = window.location.pathname.split('/').pop() || 'index.html';
  current = alias[current] || current;

  navMenu.querySelectorAll('.nav-link').forEach(link => {
    const target = (link.getAttribute('href') || '').split('#')[0].split('?')[0].split('/').pop();
    const isActive = target === current;
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  // ----- Tombol aksi sesuai status login -----
  const user = Auth.getUser();
  const actions = document.querySelector('.nav-actions');

  const guestHtml =
    '<a href="' + SITE_ROOT + 'pages/login.html" class="btn btn-outline">Masuk</a>' +
    '<a href="' + SITE_ROOT + 'pages/register.html" class="btn btn-primary">Daftar</a>';
  const userHtml =
    '<a href="' + Auth.dashboardUrl(user && user.role) + '" class="btn btn-primary">' +
    '<i class="fas fa-tachometer-alt"></i> Dashboard</a>';

  if (actions) actions.innerHTML = user ? userHtml : guestHtml;

  // Versi mobile: tombol ikut masuk ke dalam menu hamburger
  navMenu.querySelectorAll('.mobile-only-actions').forEach(li => li.remove());
  const mobileLi = document.createElement('li');
  mobileLi.className = 'mobile-only-actions';
  mobileLi.innerHTML = user
    ? '<a href="' + Auth.dashboardUrl(user.role) + '" class="btn btn-primary btn-block"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
    : '<a href="' + SITE_ROOT + 'pages/login.html" class="btn btn-outline btn-block">Masuk</a>' +
      '<a href="' + SITE_ROOT + 'pages/register.html" class="btn btn-primary btn-block">Daftar</a>';
  navMenu.appendChild(mobileLi);

  // ----- Tutup menu mobile: klik di luar / tombol Esc -----
  const navToggle = document.getElementById('navToggle');
  const closeMenu = () => {
    navMenu.classList.remove('active');
    const icon = navToggle && navToggle.querySelector('i');
    if (icon) { icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); }
    navToggle && navToggle.setAttribute('aria-expanded', 'false');
  };
  document.addEventListener('click', (e) => {
    if (!navMenu.classList.contains('active')) return;
    if (navMenu.contains(e.target) || (navToggle && navToggle.contains(e.target))) return;
    closeMenu();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  navToggle && navToggle.setAttribute('aria-label', 'Buka menu');
});


// ============================================
// v6 - DATA DEMO (pengguna & ulasan contoh), dipastikan ada di SEMUA halaman
// ============================================
(function seedDemo() {
  const baca = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const users = baca('users', []);
  const now = new Date().toISOString();
  const tambah = [];

  if (!users.some(u => u.email === 'pelanggan@demo.com')) {
    tambah.push(
      { id: 'USR-DEMO-001', nama: 'Budi Santoso', email: 'pelanggan@demo.com', telepon: '0812-3456-7890', alamat: 'Jl. Gatot Subroto No. 123, Medan Barat', password: btoa('123456'), role: 'pelanggan', tanggalDaftar: now },
      { id: 'USR-DEMO-002', nama: 'Pak Supir Demo', email: 'supir@demo.com', telepon: '0813-4567-8901', alamat: 'Jl. Sudirman No. 45, Medan', password: btoa('123456'), role: 'supir', tanggalDaftar: now, statusAktif: true },
      { id: 'USR-DEMO-003', nama: 'Admin Waste2Worth', email: 'admin@demo.com', telepon: '0814-5678-9012', alamat: 'Kantor Waste2Worth, Medan', password: btoa('123456'), role: 'admin', tanggalDaftar: now }
    );
  }
  // Minimal 2 supir
  const jumlahSupir = users.concat(tambah).filter(u => u.role === 'supir').length;
  if (jumlahSupir < 2 && !users.some(u => u.email === 'supir2@demo.com')) {
    tambah.push({ id: 'USR-DEMO-004', nama: 'Pak Joko Supir', email: 'supir2@demo.com', telepon: '0815-6789-0123', alamat: 'Jl. Gatot Subroto No. 88, Medan', password: btoa('123456'), role: 'supir', tanggalDaftar: now, statusAktif: true });
  }
  if (tambah.length) localStorage.setItem('users', JSON.stringify(users.concat(tambah)));

  // Ulasan contoh (hanya sekali, bila belum pernah ada data ulasan). Ditandai demo:true agar admin bisa menghapusnya.
  if (localStorage.getItem('ulasan') === null) {
    const hari = (n) => new Date(Date.now() - n * 86400000).toISOString();
    localStorage.setItem('ulasan', JSON.stringify([
      { id: 'RV-DEMO1', trxId: 'DEMO-1', userId: 'demo', userNama: 'Rina S.', rating: 5, komentar: 'Supirnya ramah dan tepat waktu. Dana langsung masuk saldo, tinggal cairkan ke e-wallet.', jenis: 'Plastik, Kardus', tanggal: hari(3), status: 'Disetujui', media: [], demo: true },
      { id: 'RV-DEMO2', trxId: 'DEMO-2', userId: 'demo', userNama: 'Bagas P.', rating: 5, komentar: 'Praktis banget, sampah botol di rumah jadi ada nilainya. Timbangannya jelas per jenis.', jenis: 'Botol Plastik', tanggal: hari(6), status: 'Disetujui', media: [], demo: true },
      { id: 'RV-DEMO3', trxId: 'DEMO-3', userId: 'demo', userNama: 'Lestari N.', rating: 4, komentar: 'Prosesnya cepat. Semoga jam penjemputan bisa lebih banyak pilihan.', jenis: 'Kertas', tanggal: hari(9), status: 'Disetujui', media: [], demo: true },
      { id: 'RV-DEMO4', trxId: 'DEMO-4', userId: 'demo', userNama: 'Dimas A.', rating: 5, komentar: 'Poin hijaunya seru, bisa ditukar saldo. Recommended!', jenis: 'Logam, Kaleng', tanggal: hari(12), status: 'Disetujui', media: [], demo: true }
    ]));
  } else {
    // ulasan lama (v5) belum punya status -> menunggu moderasi admin
    const u = baca('ulasan', []);
    if (u.some(x => !x.status)) { u.forEach(x => { if (!x.status) x.status = 'Menunggu'; }); localStorage.setItem('ulasan', JSON.stringify(u)); }
  }

  // Penarikan versi lama (menunggu konfirmasi admin) -> sekarang langsung cair
  const pen = baca('penarikan', []);
  if (pen.some(p => p.status === 'Menunggu' || p.status === 'Diproses' || p.status === 'Selesai')) {
    pen.forEach(p => { if (['Menunggu', 'Diproses', 'Selesai'].includes(p.status)) p.status = 'Dana Sudah Cair'; });
    localStorage.setItem('penarikan', JSON.stringify(pen));
  }
})();

// ============================================
// v6 - KEUANGAN & POIN (satu sumber perhitungan untuk semua halaman)
//  Poin dihitung dari: 10 poin per kg sampah yang SUDAH DIBAYAR (berat aktual hasil timbang
//  supir & dikonfirmasi admin) + 25 poin untuk setiap ulasan yang disetujui admin.
//  Syarat: transaksi berstatus Dibayar / Dana Diterima (bukan yang ditolak / belum dibayar).
//  Poin ditukar menjadi saldo W2W atau donasi tanam pohon. 1 poin ~ Rp 10.
// ============================================
const Keuangan = {
  POIN_PER_KG: 10,
  POIN_ULASAN: 25,
  HADIAH: [
    { id: 'saldo-5', nama: 'Saldo Rp 5.000', poin: 500, rupiah: 5000, ikon: 'fa-wallet', ket: 'Masuk langsung ke saldo W2W' },
    { id: 'saldo-11', nama: 'Saldo Rp 11.000', poin: 1000, rupiah: 11000, ikon: 'fa-wallet', ket: 'Bonus Rp 1.000' },
    { id: 'saldo-30', nama: 'Saldo Rp 30.000', poin: 2500, rupiah: 30000, ikon: 'fa-sack-dollar', ket: 'Bonus Rp 5.000' },
    { id: 'pohon', nama: 'Tanam 1 Pohon', poin: 300, rupiah: 0, ikon: 'fa-tree', ket: 'Donasi pohon atas namamu + sertifikat digital' }
  ],
  LEVEL: [
    { nama: 'Bibit', emoji: '🌱', min: 0 }, { nama: 'Tunas', emoji: '🌿', min: 100 },
    { nama: 'Pohon', emoji: '🌳', min: 500 }, { nama: 'Hutan', emoji: '🌲', min: 1500 }
  ],
  _j(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } },
  _terbayar(t) { return t.status === 'Dibayar' || t.status === 'Dana Diterima'; },

  hitung(uid) {
    const trx = this._j('pengajuan').filter(t => t.userId === uid);
    let pendapatan = 0, berat = 0;
    trx.forEach(t => {
      if (this._terbayar(t)) {
        pendapatan += t.nilaiDibayar || t.nilaiAkhir || t.totalEstimasi || 0;
        berat += t.beratAktual || t.totalBerat || 0;
      }
    });
    const ulasan = this._j('ulasan').filter(u => u.userId === uid && u.status === 'Disetujui' && !u.demo).length;
    const poinSetoran = Math.floor(berat * this.POIN_PER_KG);
    const poinUlasan = ulasan * this.POIN_ULASAN;
    const poinDiperoleh = poinSetoran + poinUlasan;
    const tukar = this._j('penukaranPoin').filter(x => x.userId === uid);
    const poinDitukar = tukar.reduce((s, x) => s + x.poin, 0);
    const bonusSaldo = tukar.reduce((s, x) => s + (x.rupiah || 0), 0);
    const ditarik = this._j('penarikan').filter(p => p.userId === uid && !['Gagal', 'Ditolak'].includes(p.status)).reduce((s, p) => s + p.jumlah, 0);
    let lv = 0; this.LEVEL.forEach((l, i) => { if (poinDiperoleh >= l.min) lv = i; });
    return {
      pendapatan, berat, ulasan, poinSetoran, poinUlasan, poinDiperoleh, poinDitukar,
      poinSaldo: Math.max(0, poinDiperoleh - poinDitukar), bonusSaldo, ditarik,
      saldo: Math.max(0, pendapatan + bonusSaldo - ditarik),
      level: this.LEVEL[lv], levelIdx: lv, levelBerikut: this.LEVEL[lv + 1] || null,
      pohon: tukar.filter(x => x.hadiahId === 'pohon').length
    };
  },

  tukar(uid, hadiahId) {
    const h = this.HADIAH.find(x => x.id === hadiahId);
    if (!h) return { ok: false, pesan: 'Hadiah tidak ditemukan' };
    const k = this.hitung(uid);
    if (k.poinSaldo < h.poin) return { ok: false, pesan: 'Poin belum cukup. Kurang ' + (h.poin - k.poinSaldo).toLocaleString('id-ID') + ' poin.' };
    const semua = this._j('penukaranPoin');
    const rec = { id: 'PT-' + Date.now().toString().slice(-8), userId: uid, hadiahId: h.id, namaHadiah: h.nama, poin: h.poin, rupiah: h.rupiah, tanggal: new Date().toISOString() };
    semua.push(rec);
    localStorage.setItem('penukaranPoin', JSON.stringify(semua));
    return { ok: true, rec, pesan: h.rupiah ? h.nama + ' sudah masuk ke saldo W2W-mu' : 'Terima kasih! 1 pohon akan ditanam atas namamu' };
  },

  riwayatPoin(uid) {
    const out = [];
    this._j('pengajuan').filter(t => t.userId === uid && this._terbayar(t)).forEach(t => {
      const kg = t.beratAktual || t.totalBerat || 0;
      out.push({ tanggal: t.tanggalDiterima || t.tanggal, ket: 'Setoran ' + t.id + ' (' + kg + ' kg)', poin: Math.floor(kg * this.POIN_PER_KG) });
    });
    this._j('ulasan').filter(u => u.userId === uid && u.status === 'Disetujui' && !u.demo).forEach(u => {
      out.push({ tanggal: u.tanggal, ket: 'Ulasan disetujui (' + u.trxId + ')', poin: this.POIN_ULASAN });
    });
    this._j('penukaranPoin').filter(x => x.userId === uid).forEach(x => out.push({ tanggal: x.tanggal, ket: 'Tukar: ' + x.namaHadiah, poin: -x.poin }));
    return out.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
  }
};
window.Keuangan = Keuangan;

// ============================================
// v6 - FOTO PROFIL: tampilkan di semua elemen avatar
// ============================================
const Avatar = {
  apply() {
    const u = Auth.getUser();
    document.querySelectorAll('.user-avatar').forEach(el => {
      if (u && u.foto) {
        el.textContent = '';
        el.style.backgroundImage = 'url("' + u.foto + '")';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
      } else {
        el.style.backgroundImage = '';
      }
    });
  },
  // perkecil gambar ke persegi ukuran `sisi` px (JPEG) agar hemat penyimpanan
  async kecilkan(file, sisi) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error('Foto tidak dapat dibaca'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => rej(new Error('Foto tidak dapat dibaca'));
        img.onload = () => {
          const s = Math.min(img.width, img.height);
          const c = document.createElement('canvas'); c.width = c.height = sisi;
          c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, sisi, sisi);
          res(c.toDataURL('image/jpeg', 0.82));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
};
window.Avatar = Avatar;
document.addEventListener('DOMContentLoaded', () => {
  Avatar.apply();
  // observer: avatar yang diisi belakangan oleh skrip halaman
  setTimeout(() => Avatar.apply(), 400);
});

// ============================================
// v6 - TOMBOL KELUAR: tersedia di SEMUA halaman dashboard
// (sebelumnya halaman Update Status supir tidak punya fungsi ini sehingga tombol Keluar mati).
// Skrip halaman yang punya versinya sendiri tetap menimpa fungsi ini.
// ============================================
if (typeof window.logoutUser !== 'function') {
  window.logoutUser = function () {
    if (confirm('Yakin ingin keluar?')) Auth.logout();
  };
}
