/* ============================================
   KERANJANG v5 - Keranjang katalog produk daur ulang
   Pemesanan dikirim lewat WhatsApp penjual (tanpa server pembayaran).
   ============================================ */
const Keranjang = (function () {
  const KEY = 'w2w_keranjang';
  const WA = '6281234567890';
  const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const baca = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const simpan = (k) => { localStorage.setItem(KEY, JSON.stringify(k)); segarkan(); };
  const total = (k) => k.reduce((s, i) => s + i.harga * i.qty, 0);
  const jumlah = (k) => k.reduce((s, i) => s + i.qty, 0);

  let fab, badge, drawer, daftar, totalEl, kosongEl, isiEl;

  function pasang() {
    if (fab) return;
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'cart-fab'; fab.setAttribute('aria-label', 'Buka keranjang');
    fab.innerHTML = '<i class="fas fa-shopping-basket"></i><span class="cart-badge">0</span>';
    badge = fab.querySelector('.cart-badge');
    document.body.appendChild(fab);

    drawer = document.createElement('aside');
    drawer.className = 'cart-drawer'; drawer.setAttribute('aria-hidden', 'true'); drawer.setAttribute('aria-label', 'Keranjang belanja');
    drawer.innerHTML =
      '<div class="cart-head"><h3><i class="fas fa-shopping-basket"></i> Keranjang</h3><button type="button" class="cart-x" aria-label="Tutup"><i class="fas fa-times"></i></button></div>' +
      '<div class="cart-body"><div class="cart-kosong"><i class="fas fa-box-open"></i><p>Keranjangmu masih kosong</p></div><ul class="cart-list"></ul></div>' +
      '<div class="cart-foot"><div class="cart-total"><span>Total</span><strong>Rp 0</strong></div>' +
      '<button type="button" class="btn btn-primary btn-block cart-wa"><i class="fab fa-whatsapp"></i> Pesan via WhatsApp</button>' +
      '<button type="button" class="cart-clear">Kosongkan keranjang</button>' +
      '<small>Pesanan dikirim ke WhatsApp penjual. Pembayaran dan pengiriman disepakati langsung.</small></div>';
    document.body.appendChild(drawer);
    daftar = drawer.querySelector('.cart-list'); totalEl = drawer.querySelector('.cart-total strong'); kosongEl = drawer.querySelector('.cart-kosong');

    fab.addEventListener('click', () => buka());
    drawer.querySelector('.cart-x').addEventListener('click', tutup);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
    document.addEventListener('click', (e) => { if (!e.target.isConnected) return; /* tombol di dalam laci yang baru digambar ulang */ if (drawer.classList.contains('open') && !drawer.contains(e.target) && !fab.contains(e.target) && !e.target.closest('.reader-overlay')) tutup(); });
    drawer.querySelector('.cart-clear').addEventListener('click', () => { if (baca().length && confirm('Kosongkan keranjang?')) simpan([]); });
    drawer.querySelector('.cart-wa').addEventListener('click', pesan);
    segarkan();
  }

  function segarkan() {
    if (!fab) return;
    const k = baca();
    badge.textContent = jumlah(k);
    badge.classList.toggle('show', k.length > 0);
    daftar.innerHTML = '';
    kosongEl.style.display = k.length ? 'none' : 'block';
    drawer.querySelector('.cart-foot').style.display = k.length ? '' : 'none';
    k.forEach(i => {
      const li = document.createElement('li'); li.className = 'cart-item';
      li.innerHTML = '<div class="cart-ico"><i class="fas ' + (i.icon || 'fa-box') + '"></i></div><div class="cart-info"><strong></strong><small></small>' +
        '<div class="cart-qty"><button type="button" aria-label="Kurangi">−</button><span></span><button type="button" aria-label="Tambah">+</button></div></div>' +
        '<div class="cart-sub"></div><button type="button" class="cart-del" aria-label="Hapus"><i class="fas fa-trash"></i></button>';
      li.querySelector('strong').textContent = i.nama;
      li.querySelector('small').textContent = rp(i.harga) + ' • ' + i.toko;
      li.querySelector('.cart-qty span').textContent = i.qty;
      li.querySelector('.cart-sub').textContent = rp(i.harga * i.qty);
      const [min, plus] = li.querySelectorAll('.cart-qty button');
      min.addEventListener('click', () => ubah(i.id, -1));
      plus.addEventListener('click', () => ubah(i.id, +1));
      li.querySelector('.cart-del').addEventListener('click', () => simpan(baca().filter(x => x.id !== i.id)));
      daftar.appendChild(li);
    });
    totalEl.textContent = rp(total(k));
  }

  function ubah(id, d) {
    const k = baca(); const i = k.find(x => x.id === id); if (!i) return;
    i.qty = Math.max(1, Math.min(99, i.qty + d)); simpan(k);
  }

  function tambah(p, qty) {
    pasang();
    const k = baca(); const ada = k.find(x => x.id === p.id);
    if (ada) ada.qty = Math.min(99, ada.qty + (qty || 1));
    else k.push({ id: p.id, nama: p.nama, harga: p.harga, toko: p.toko, icon: p.icon, qty: qty || 1 });
    simpan(k);
    fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump');
    if (window.Toast) Toast.show(p.nama + ' ditambahkan ke keranjang', 'success');
  }

  function pesan() {
    const k = baca(); if (!k.length) return;
    const u = (window.Auth && Auth.getUser()) || null;
    const baris = k.map((i, n) => (n + 1) + '. ' + i.nama + ' x' + i.qty + ' = ' + rp(i.harga * i.qty) + ' (' + i.toko + ')');
    const teks = 'Halo Waste2Worth, saya ingin memesan produk daur ulang:\n' + baris.join('\n') + '\nTotal: ' + rp(total(k)) +
      (u ? '\nNama: ' + u.nama + (u.telepon ? '\nHP: ' + u.telepon : '') : '') + '\nTerima kasih!';
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(teks), '_blank', 'noopener');
  }

  function buka() { pasang(); drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); }
  function tutup() { if (drawer) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); } }

  // Detail produk
  function detail(p) {
    const box = Reader.buat('reader-produk');
    const ico = Reader.el('div', 'produk-detail-ico'); ico.innerHTML = '<i class="fas ' + (p.icon || 'fa-box') + '"></i>';
    box.appendChild(ico);
    const meta = Reader.el('div', 'reader-meta'); meta.appendChild(Reader.el('span', 'reader-chip', p.kategori || 'Produk'));
    if (p.badge) meta.appendChild(Reader.el('span', 'reader-chip chip-oranye', p.badge));
    box.appendChild(meta);
    box.appendChild(Reader.el('h2', 'reader-judul', p.nama));
    box.appendChild(Reader.el('p', 'reader-isi-p', p.deskripsi));
    box.appendChild(Reader.el('div', 'produk-detail-harga', rp(p.harga)));
    box.appendChild(Reader.el('p', 'produk-detail-toko', 'Dijual oleh ' + p.toko));
    const b = Reader.el('button', 'btn btn-primary btn-block'); b.type = 'button';
    b.innerHTML = '<i class="fas fa-cart-plus"></i> Tambah ke Keranjang';
    b.addEventListener('click', () => { tambah(p); Reader.tutup(); buka(); });
    box.appendChild(b);
  }

  document.addEventListener('DOMContentLoaded', () => { if (document.getElementById('katalogGrid')) pasang(); });
  return { tambah, detail, buka, tutup };
})();
