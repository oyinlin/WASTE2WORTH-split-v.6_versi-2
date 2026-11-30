/* ============================================
   WASTI v4 - Asisten Sampah Waste2Worth
   Chatbot berbasis aturan + data situs (BUKAN AI generatif):
   - Kenali jenis sampah dari kata kunci & beri tips memilah
   - Hitung nilai ("10 kg plastik") memakai harga dari admin
   - Cek status transaksi, saldo, dan poin milik pengguna login
   - Jawab pertanyaan umum (cara ajukan, tarik dana, dampak, dst.)
   Semua berjalan di browser, tanpa kunci API & tanpa server.
   ============================================ */
(function () {
  const ROOT = (window.SITE_ROOT || '../');
  const PAGES = ROOT + 'pages/';
  const json = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const user = () => json('currentUser', null);

  // ---------- Data harga (sama dengan kalkulator) ----------
  function daftarHarga() {
    const admin = json('hargaSampah', []);
    return admin.length ? admin : [
      { nama: 'Plastik', harga: 5000 }, { nama: 'Kardus', harga: 4000 },
      { nama: 'Kertas', harga: 3000 }, { nama: 'Logam', harga: 10000 },
      { nama: 'Kaleng', harga: 7000 }, { nama: 'Botol Plastik', harga: 6000 }
    ];
  }
  const hargaDari = (kategori) => {
    const k = kategori.toLowerCase();
    return daftarHarga().find(h => h.nama.toLowerCase() === k)
      || daftarHarga().find(h => h.nama.toLowerCase().includes(k) || k.includes(h.nama.toLowerCase()));
  };

  // ---------- Pengetahuan memilah sampah ----------
  const JENIS = [
    { kat: 'Botol Plastik', kunci: ['botol plastik', 'botol aqua', 'botol minum', 'botol pet', 'botol air', 'botol minuman', 'aqua', 'le minerale'],
      tips: 'Kosongkan, bilas sebentar, lepas tutup & label. Pipihkan botol agar hemat tempat.' },
    { kat: 'Plastik', kunci: ['plastik', 'kresek', 'kantong plastik', 'gelas plastik', 'ember plastik', 'galon', 'sedotan', 'toples'],
      tips: 'Pisahkan plastik bersih dan kering dari plastik yang berminyak atau bekas makanan.' },
    { kat: 'Kardus', kunci: ['kardus', 'dus', 'box', 'karton', 'indomie', 'kemasan kardus'],
      tips: 'Lipat dan ikat, jaga tetap kering. Kardus basah atau berminyak nilainya turun.' },
    { kat: 'Kertas', kunci: ['kertas', 'koran', 'majalah', 'buku', 'hvs', 'kwitansi', 'brosur', 'amplop'],
      tips: 'Pisahkan dari kertas berminyak, tisu, dan kertas laminasi. Ikat per jenis supaya rapi.' },
    { kat: 'Logam', kunci: ['besi', 'aluminium', 'alumunium', 'tembaga', 'seng', 'kuningan', 'logam', 'panci', 'kawat'],
      tips: 'Kumpulkan per jenis logam (besi, aluminium, tembaga) karena harganya berbeda.' },
    { kat: 'Kaleng', kunci: ['kaleng', 'sarden', 'kaleng susu', 'kaleng minuman', 'kaleng cat'],
      tips: 'Bilas sisa isi, lalu pipihkan. Hati-hati dengan tepi kaleng yang tajam.' }
  ];
  const TIDAK_DITERIMA = [
    { kunci: ['baterai', 'aki', 'lampu neon', 'lampu bohlam', 'obat', 'cat ', 'pestisida', 'elektronik', 'hp bekas', 'kabel'],
      jawab: 'Itu termasuk **limbah B3/elektronik**, jadi belum diterima lewat penjemputan Waste2Worth. Serahkan ke drop point limbah B3 atau program e-waste resmi di Medan ya.' },
    { kunci: ['sisa makanan', 'organik', 'daun', 'kulit buah', 'nasi', 'sayur'],
      jawab: 'Sampah **organik** tidak masuk bank sampah, tapi bisa jadi kompos. Tonton materinya di halaman [Edukasi](' + PAGES + 'edukasi.html).' },
    { kunci: ['popok', 'pembalut', 'tisu', 'styrofoam', 'kaca', 'beling', 'pecahan kaca'],
      jawab: 'Jenis ini **belum bisa kami terima** karena sulit didaur ulang atau berbahaya saat dijemput. Bungkus rapat sebelum dibuang ke tempat sampah residu.' }
  ];

  const FAKTA = {
    co2: 'Daur ulang 1 kg sampah anorganik rata-rata menghindari sekitar 1,5 kg emisi CO₂ (perkiraan umum, angka sebenarnya bergantung jenis material).'
  };

  // ---------- Perhitungan data pengguna ----------
  function dataUser() {
    const u = user(); if (!u || u.role !== 'pelanggan') return null;
    const k = Keuangan.hitung(u.id);
    const pengajuan = json('pengajuan', []).filter(t => t.userId === u.id);
    return { u, pengajuan, saldo: k.saldo, berat: k.berat, poin: k.poinSaldo, k };
  }

  // ---------- Mesin jawaban ----------
  const norm = (t) => ' ' + t.toLowerCase().replace(/[^a-z0-9., ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const has = (t, arr) => arr.some(k => t.includes(k));

  function jawab(teks) {
    const t = norm(teks);

    // 1) Hitung nilai: "10 kg plastik"
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilo)\s*(?:sampah\s*)?([a-z ]+)?/) ;
    if (m) {
      const kg = parseFloat(m[1].replace(',', '.'));
      const sisa = ' ' + (m[2] || '') + ' ' + t.replace(m[0], ' ') + ' ';
      const jenis = JENIS.find(j => has(sisa, j.kunci.map(k => ' ' + k)) || has(sisa, j.kunci));
      if (kg < 1 || kg > 1000) return 'Berat yang bisa dihitung antara **1 sampai 1000 kg** per jenis ya.';
      if (jenis) {
        const h = hargaDari(jenis.kat);
        if (h) return 'Estimasi **' + kg + ' kg ' + jenis.kat.toLowerCase() + '** = **' + rupiah(kg * h.harga) +
          '** (harga ' + rupiah(h.harga) + '/kg). Nilai akhir mengikuti berat timbangan supir.\n[Hitung lengkap di Kalkulator](' + PAGES + 'kalkulator.html)';
      }
      return 'Sebutkan jenis sampahnya juga ya, misalnya "10 kg plastik" atau "3 kg kardus".';
    }

    // 2) Sapaan
    if (/^ (halo|hai|hi|hei|pagi|siang|sore|malam|assalamualaikum|p) /.test(t) || has(t, [' terima kasih', ' makasih', ' thanks'])) {
      if (has(t, [' terima kasih', ' makasih', ' thanks'])) return 'Sama-sama! 🌱 Ada lagi yang bisa Wasti bantu?';
      const u = user();
      return 'Halo' + (u ? ', ' + u.nama.split(' ')[0] : '') + '! Aku **Wasti**, asisten Waste2Worth. Mau tanya harga, cek status, atau tahu cara memilah sampah?';
    }

    // 3) Status transaksi
    if (has(t, [' status', ' transaksi saya', ' transaksiku', ' pesanan', ' penjemputan saya', ' pengajuan saya'])) {
      const d = dataUser();
      if (!user()) return 'Untuk cek status, silakan [masuk dulu](' + PAGES + 'login.html) ya.';
      if (!d) return 'Fitur ini untuk akun pelanggan. Admin dan supir bisa melihat transaksi lewat dashboard masing-masing.';
      if (!d.pengajuan.length) return 'Kamu belum punya pengajuan. [Ajukan penjemputan sekarang](' + PAGES + 'form-penjemputan.html).';
      const last = d.pengajuan.slice().sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))[0];
      const ket = {
        'Menunggu Verifikasi': 'Menunggu validasi admin.', 'Ditugaskan': 'Supir sudah ditugaskan, tunggu dijemput.',
        'Dijemput': 'Sampahmu sudah dijemput.', 'Sedang Diperiksa': 'Sedang ditimbang, tinggal menunggu konfirmasi admin.',
        'Selesai': 'Berat sudah dikonfirmasi, menunggu pembayaran.', 'Dibayar': 'Pembayaran sudah diproses.',
        'Dana Diterima': 'Dana sudah masuk ke saldomu 🎉', 'Ditolak': 'Pengajuan ditolak' + (last.alasanPenolakan ? ': ' + last.alasanPenolakan : '.')
      }[last.status] || '';
      return 'Pengajuan terakhirmu **' + last.id + '** berstatus **' + last.status + '**. ' + ket +
        '\n[Lihat detail](' + PAGES + 'detail-transaksi.html?id=' + encodeURIComponent(last.id) + ')';
    }

    // 4) Saldo / tarik dana
    if (has(t, [' saldo', ' tarik', ' cairkan', ' penarikan', ' withdraw'])) {
      const d = dataUser();
      if (!d) return 'Saldo hanya tersedia untuk pelanggan yang sudah [masuk](' + PAGES + 'login.html). Minimal tarik dana **Rp 10.000**, langsung cair ke e-wallet atau m-banking pilihanmu.';
      return 'Saldomu saat ini **' + rupiah(d.saldo) + '**. Minimal penarikan Rp 10.000 dan langsung cair.\n[Tarik dana](' + PAGES + 'tarik-dana.html)';
    }

    // 5) Poin / level
    if (has(t, [' poin', ' level', ' badge', ' lencana'])) {
      const d = dataUser();
      const info = 'Kamu dapat **10 Poin Hijau per kg** (berat timbangan aktual, setelah transaksi dibayar) dan **+25 poin** untuk tiap ulasan yang disetujui admin. Poin bisa ditukar jadi **saldo W2W** atau **donasi tanam pohon**. [Lihat aturan & tukar](' + PAGES + 'poin.html)';
      return d ? 'Poinmu sekarang **' + d.poin.toLocaleString('id-ID') + '** (level ' + d.k.level.nama + '). ' + info : info;
    }

    // 6) Dampak lingkungan
    if (has(t, [' dampak', ' co2', ' emisi', ' lingkungan', ' manfaat'])) {
      const d = dataUser();
      return FAKTA.co2 + (d && d.berat ? '\nSetoranmu sejauh ini ≈ **' + (d.berat * 1.5).toFixed(1) + ' kg CO₂** terhindar.' : '');
    }

    // 7) Harga
    if (has(t, [' harga', ' berapa', ' per kg', ' perkilo', ' dibeli'])) {
      const jenis = JENIS.find(j => has(t, j.kunci));
      if (jenis) {
        const h = hargaDari(jenis.kat);
        if (h) return '**' + jenis.kat + '** saat ini ' + rupiah(h.harga) + '/kg.';
      }
      return 'Harga hari ini:\n' + daftarHarga().map(h => '• ' + h.nama + ': ' + rupiah(h.harga) + '/kg').join('\n') +
        '\nHarga bisa berubah mengikuti pengaturan admin.';
    }

    // 8) Sampah yang tidak diterima
    for (const x of TIDAK_DITERIMA) if (has(t, x.kunci)) return x.jawab;

    // 9) Kenali jenis sampah
    const j = JENIS.find(j => has(t, j.kunci));
    if (j) {
      const h = hargaDari(j.kat);
      return 'Itu masuk kategori **' + j.kat + '**' + (h ? ' (' + rupiah(h.harga) + '/kg)' : '') + '. ' + j.tips;
    }

    // 10) Cara kerja & layanan
    if (has(t, [' cara', ' ajukan', ' jemput', ' setor', ' mulai', ' daftar'])) {
      return 'Caranya mudah:\n1. Hitung nilai di [Kalkulator](' + PAGES + 'kalkulator.html)\n2. [Ajukan penjemputan](' + PAGES + 'form-penjemputan.html)\n3. Admin memvalidasi, supir menjemput & menimbang\n4. Admin membayar, dana langsung masuk ke saldo W2W, lalu kamu cairkan sendiri ke e-wallet atau m-banking.';
    }
    if (has(t, [' lokasi', ' bank sampah', ' dekat', ' alamat', ' peta', ' kecamatan'])) {
      return 'Cari bank sampah terdekat di [Peta Bank Sampah](' + PAGES + 'layanan.html). Waste2Worth saat ini melayani **Kota Medan**.';
    }
    if (has(t, [' jam', ' buka', ' operasional', ' kontak', ' hubungi', ' wa ', ' whatsapp'])) {
      return 'Jam penjemputan tersedia pilihan 08.00–10.00, 10.00–12.00, 13.00–15.00, dan 15.00–17.00. Bantuan: +62 812-3456-7890 atau info@waste2worth.id.';
    }
    if (has(t, [' gratis', ' biaya', ' ongkos', ' bayar jemput'])) {
      return 'Penjemputan ke rumah **gratis**. Kamu hanya perlu memilah dan mengumpulkan sampahnya.';
    }
    if (has(t, [' lupa password', ' lupa kata sandi', ' reset'])) {
      return 'Buka halaman [Masuk](' + PAGES + 'login.html) lalu klik **Lupa password?** untuk membuat password baru.';
    }
    if (has(t, [' edukasi', ' belajar', ' video', ' kompos'])) {
      return 'Materi daur ulang & kompos ada di halaman [Edukasi](' + PAGES + 'edukasi.html).';
    }
    if (has(t, [' siapa kamu', ' kamu siapa', ' ai', ' bot', ' robot'])) {
      return 'Aku **Wasti**, asisten berbasis aturan milik Waste2Worth (bukan AI generatif). Aku paham topik sampah, harga, status, saldo, dan cara pakai situs ini.';
    }

    return 'Maaf, Wasti belum paham pertanyaan itu 🙏. Coba tanya seputar **harga**, **jenis sampah** (mis. "botol aqua"), **status transaksi**, **saldo**, atau **cara ajukan penjemputan**.';
  }

  // ---------- UI ----------
  const chips = ['Cara ajukan penjemputan', 'Harga sampah hari ini', 'Cek status transaksiku', 'Botol aqua masuk mana?', '10 kg plastik berapa?', 'Saldo & tarik dana'];

  const root = document.createElement('div');
  root.className = 'wasti';
  root.innerHTML =
    '<button type="button" class="wasti-fab" id="wastiFab" aria-label="Buka asisten Wasti"><i class="fas fa-comment-dots"></i><span class="wasti-fab-dot"></span></button>' +
    '<section class="wasti-panel" id="wastiPanel" role="dialog" aria-label="Asisten Wasti" aria-hidden="true">' +
      '<header class="wasti-head"><div class="wasti-avatar"><i class="fas fa-leaf"></i></div>' +
        '<div class="wasti-title"><strong>Wasti</strong><small><span class="wasti-online"></span> Asisten Sampah</small></div>' +
        '<button type="button" class="wasti-x" id="wastiClose" aria-label="Tutup"><i class="fas fa-times"></i></button></header>' +
      '<div class="wasti-body" id="wastiBody"></div>' +
      '<div class="wasti-chips" id="wastiChips"></div>' +
      '<form class="wasti-form" id="wastiForm" autocomplete="off">' +
        '<input type="text" id="wastiInput" maxlength="200" placeholder="Tulis pertanyaanmu..." aria-label="Pesan">' +
        '<button type="submit" aria-label="Kirim"><i class="fas fa-paper-plane"></i></button></form>' +
      '<footer class="wasti-foot">Wasti menjawab berdasarkan aturan & data situs, bukan AI generatif.</footer>' +
    '</section>';
  document.body.appendChild(root);

  const fab = root.querySelector('#wastiFab');
  const panel = root.querySelector('#wastiPanel');
  const body = root.querySelector('#wastiBody');
  const chipBox = root.querySelector('#wastiChips');
  const form = root.querySelector('#wastiForm');
  const input = root.querySelector('#wastiInput');

  // format ringan: **tebal**, [teks](url), baris baru -> aman dari HTML
  function format(teks) {
    const esc = teks.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return esc
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, h) => /^(https?:\/\/|\.\.?\/)/.test(h) || h.startsWith(ROOT) ? '<a href="' + h + '">' + a + '</a>' : a)
      .replace(/\n/g, '<br>');
  }

  function tambah(peran, teks) {
    const el = document.createElement('div');
    el.className = 'wasti-msg wasti-' + peran;
    el.innerHTML = format(teks);
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  const KEY = 'w2w_wasti_chat';
  const riwayat = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } })();
  const simpanRiwayat = () => { try { sessionStorage.setItem(KEY, JSON.stringify(riwayat.slice(-40))); } catch (e) { /* abaikan */ } };

  function kirimBot(teks) {
    const ketik = document.createElement('div');
    ketik.className = 'wasti-msg wasti-bot wasti-typing';
    ketik.innerHTML = '<span></span><span></span><span></span>';
    body.appendChild(ketik); body.scrollTop = body.scrollHeight;
    setTimeout(() => {
      ketik.remove();
      tambah('bot', teks);
      riwayat.push({ p: 'bot', t: teks }); simpanRiwayat();
    }, 550 + Math.min(teks.length * 4, 700));
  }

  function tanya(teks) {
    teks = teks.trim(); if (!teks) return;
    tambah('user', teks); riwayat.push({ p: 'user', t: teks }); simpanRiwayat();
    kirimBot(jawab(teks));
  }

  chips.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = c;
    b.addEventListener('click', () => tanya(c));
    chipBox.appendChild(b);
  });

  if (riwayat.length) riwayat.forEach(r => tambah(r.p, r.t));
  else {
    const u = user();
    tambah('bot', 'Halo' + (u ? ', ' + u.nama.split(' ')[0] : '') + '! Aku **Wasti** 🌱 Tanya apa saja soal sampah, harga, status transaksi, atau cara pakai Waste2Worth.');
  }

  const buka = () => {
    root.classList.add('open'); panel.setAttribute('aria-hidden', 'false');
    fab.querySelector('.wasti-fab-dot')?.remove();
    setTimeout(() => input.focus(), 250);
  };
  const tutup = () => { root.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); };

  fab.addEventListener('click', () => root.classList.contains('open') ? tutup() : buka());
  root.querySelector('#wastiClose').addEventListener('click', tutup);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; tanya(v); });
})();
