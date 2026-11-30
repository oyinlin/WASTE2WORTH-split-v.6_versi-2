/* ============================================
   ULASAN v6 - Tampilan ulasan publik ala e-commerce
   - Ringkasan: rata-rata bintang, sebaran, jumlah
   - Beranda: hanya beberapa ulasan pilihan + tombol "Lihat Semua Ulasan"
   - Semua ulasan: filter bintang / ada foto-video, muat bertahap (tidak menumpuk)
   - Hanya ulasan berstatus "Disetujui" yang tampil
   ============================================ */
const Ulasan = (function () {
  const baca = () => { try { return JSON.parse(localStorage.getItem('ulasan')) || []; } catch (e) { return []; } };
  const publik = () => baca().filter(u => u.status === 'Disetujui').sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
  const el = (tag, cls, teks) => { const e = document.createElement(tag); if (cls) e.className = cls; if (teks != null) e.textContent = teks; return e; };
  const tgl = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  function bintang(n, kelas) {
    const w = el('span', 'ul-bintang ' + (kelas || ''));
    w.setAttribute('aria-label', n + ' dari 5 bintang');
    for (let i = 1; i <= 5; i++) { const s = document.createElement('i'); s.className = 'fas fa-star' + (i <= Math.round(n) ? ' on' : ''); w.appendChild(s); }
    return w;
  }

  function ringkas(daftar) {
    const n = daftar.length;
    const rata = n ? daftar.reduce((s, u) => s + u.rating, 0) / n : 0;
    const sebaran = [5, 4, 3, 2, 1].map(b => ({ b, jml: daftar.filter(u => u.rating === b).length }));
    return { n, rata, sebaran };
  }

  // ---- media (foto/video) ----
  async function lampirMedia(wadah, media, maksTampil) {
    const tampil = maksTampil ? media.slice(0, maksTampil) : media;
    for (let i = 0; i < tampil.length; i++) {
      const m = tampil[i];
      const url = await MediaStore.url(m.id).catch(() => null);
      if (!url) continue;
      const t = el('button', 'ul-thumb'); t.type = 'button'; t.setAttribute('aria-label', m.tipe === 'video' ? 'Putar video ulasan' : 'Lihat foto ulasan');
      if (m.tipe === 'video') { t.innerHTML = '<video muted preload="metadata"></video><span class="ul-play"><i class="fas fa-play"></i></span>'; t.querySelector('video').src = url + '#t=0.1'; }
      else { const im = document.createElement('img'); im.alt = 'Foto ulasan'; im.src = url; t.appendChild(im); }
      if (maksTampil && media.length > maksTampil && i === maksTampil - 1) t.appendChild(el('span', 'ul-lebih', '+' + (media.length - maksTampil)));
      t.addEventListener('click', () => lightbox(media, i));
      wadah.appendChild(t);
    }
  }

  async function lightbox(media, mulai) {
    let idx = mulai;
    const ov = el('div', 'ul-lightbox'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<button type="button" class="ul-lb-x" aria-label="Tutup"><i class="fas fa-times"></i></button><button type="button" class="ul-lb-nav ul-lb-prev" aria-label="Sebelumnya"><i class="fas fa-chevron-left"></i></button><div class="ul-lb-isi"></div><button type="button" class="ul-lb-nav ul-lb-next" aria-label="Berikutnya"><i class="fas fa-chevron-right"></i></button>';
    document.body.appendChild(ov);
    const isi = ov.querySelector('.ul-lb-isi');
    const tampil = async () => {
      isi.innerHTML = '';
      const m = media[idx]; const url = await MediaStore.url(m.id).catch(() => null);
      if (!url) { isi.textContent = 'Media tidak tersedia di perangkat ini'; return; }
      if (m.tipe === 'video') { const v = document.createElement('video'); v.src = url; v.controls = true; v.autoplay = true; v.playsInline = true; isi.appendChild(v); }
      else { const im = document.createElement('img'); im.src = url; im.alt = 'Foto ulasan'; isi.appendChild(im); }
      ov.querySelector('.ul-lb-prev').style.visibility = ov.querySelector('.ul-lb-next').style.visibility = media.length > 1 ? 'visible' : 'hidden';
    };
    const tutup = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') tutup(); if (e.key === 'ArrowRight') { idx = (idx + 1) % media.length; tampil(); } if (e.key === 'ArrowLeft') { idx = (idx - 1 + media.length) % media.length; tampil(); } };
    ov.querySelector('.ul-lb-x').addEventListener('click', tutup);
    ov.addEventListener('click', (e) => { if (e.target === ov) tutup(); });
    ov.querySelector('.ul-lb-prev').addEventListener('click', () => { idx = (idx - 1 + media.length) % media.length; tampil(); });
    ov.querySelector('.ul-lb-next').addEventListener('click', () => { idx = (idx + 1) % media.length; tampil(); });
    document.addEventListener('keydown', onKey);
    await tampil();
  }

  // ---- satu kartu ulasan ----
  function kartu(u, opsi) {
    opsi = opsi || {};
    const k = el('article', 'ul-kartu');
    const head = el('div', 'ul-head');
    const av = el('div', 'ul-avatar', (u.userNama || 'P').charAt(0).toUpperCase());
    const info = el('div', 'ul-info');
    info.appendChild(el('strong', null, u.userNama || 'Pelanggan'));
    info.appendChild(el('small', null, tgl(u.tanggal)));
    head.appendChild(av); head.appendChild(info);
    k.appendChild(head);
    k.appendChild(bintang(u.rating));
    if (u.jenis) k.appendChild(el('span', 'ul-jenis', 'Setor: ' + u.jenis));
    if (u.komentar) k.appendChild(el('p', 'ul-teks' + (opsi.potong ? ' potong' : ''), u.komentar));
    if ((u.media || []).length) { const m = el('div', 'ul-media'); k.appendChild(m); lampirMedia(m, u.media, opsi.potong ? 3 : 0); }
    return k;
  }

  // ---- bagian beranda ----
  function initBeranda() {
    const wadah = document.getElementById('ulasanBeranda');
    if (!wadah) return;
    const semua = publik();
    wadah.innerHTML = '';
    if (!semua.length) { wadah.appendChild(el('p', 'ul-kosong', 'Belum ada ulasan. Jadilah yang pertama setelah menyelesaikan transaksi!')); return; }

    const { n, rata, sebaran } = ringkas(semua);
    const top = el('div', 'ul-ringkas');
    const kiri = el('div', 'ul-skor');
    kiri.appendChild(el('strong', null, rata.toFixed(1).replace('.', ',')));
    kiri.appendChild(bintang(rata, 'besar'));
    kiri.appendChild(el('small', null, n + ' ulasan'));
    const kanan = el('div', 'ul-sebaran');
    sebaran.forEach(s => {
      const baris = el('div', 'ul-baris');
      baris.appendChild(el('span', null, s.b + ' \u2605'));
      const bar = el('div', 'ul-bar'); const isi = el('i'); isi.style.width = (n ? (s.jml / n) * 100 : 0) + '%'; bar.appendChild(isi);
      baris.appendChild(bar); baris.appendChild(el('span', 'ul-jml', String(s.jml)));
      kanan.appendChild(baris);
    });
    top.appendChild(kiri); top.appendChild(kanan);
    wadah.appendChild(top);

    // pilihan beranda: utamakan yang ada foto/video, lalu terbaru; maksimal 6 (sisanya lewat "Lihat semua")
    const pilihan = semua.slice().sort((a, b) => ((b.media || []).length > 0) - ((a.media || []).length > 0) || new Date(b.tanggal) - new Date(a.tanggal)).slice(0, 6);
    const grid = el('div', 'ul-grid'); pilihan.forEach(u => grid.appendChild(kartu(u, { potong: true })));
    wadah.appendChild(grid);

    if (n > pilihan.length || semua.some(u => (u.media || []).length)) {
      const b = el('button', 'btn btn-outline ul-semua'); b.type = 'button';
      b.innerHTML = '<i class="fas fa-comments"></i> Lihat Semua Ulasan (' + n + ')';
      b.addEventListener('click', () => semuaUlasan());
      wadah.appendChild(el('div', 'ul-semua-wrap')).appendChild(b);
    }
  }

  // ---- modal semua ulasan: filter + muat bertahap ----
  function semuaUlasan() {
    const data = publik();
    const box = Reader.buat('reader-ulasan');
    box.appendChild(el('h2', 'reader-judul', 'Semua Ulasan'));
    const { n, rata } = ringkas(data);
    const sum = el('div', 'ul-modal-ringkas'); sum.appendChild(el('strong', null, rata.toFixed(1).replace('.', ','))); sum.appendChild(bintang(rata)); sum.appendChild(el('small', null, n + ' ulasan'));
    box.appendChild(sum);

    const filters = [['all', 'Semua'], [5, '5 \u2605'], [4, '4 \u2605'], [3, '3 \u2605'], [2, '2 \u2605'], [1, '1 \u2605'], ['media', 'Dengan foto/video']];
    let aktif = 'all', tampilSekarang = 0; const PER = 6;
    const bar = el('div', 'ul-filter');
    const daftar = el('div', 'ul-daftar');
    const lagi = el('button', 'btn btn-outline btn-sm ul-lagi'); lagi.type = 'button'; lagi.textContent = 'Muat lebih banyak';

    const saring = () => data.filter(u => aktif === 'all' || (aktif === 'media' ? (u.media || []).length > 0 : u.rating === aktif));
    const isiLagi = () => {
      const hasil = saring();
      hasil.slice(tampilSekarang, tampilSekarang + PER).forEach(u => daftar.appendChild(kartu(u)));
      tampilSekarang = Math.min(hasil.length, tampilSekarang + PER);
      lagi.style.display = tampilSekarang < hasil.length ? '' : 'none';
      if (!hasil.length) daftar.appendChild(el('p', 'ul-kosong', 'Tidak ada ulasan untuk filter ini.'));
    };
    filters.forEach(([k, label]) => {
      const c = el('button', 'ul-chip' + (k === 'all' ? ' on' : ''), label); c.type = 'button';
      c.addEventListener('click', () => { aktif = k; tampilSekarang = 0; daftar.innerHTML = ''; bar.querySelectorAll('.ul-chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); isiLagi(); });
      bar.appendChild(c);
    });
    lagi.addEventListener('click', isiLagi);
    box.appendChild(bar); box.appendChild(daftar); box.appendChild(lagi);
    isiLagi();
  }

  return { publik, ringkas, initBeranda, semuaUlasan, kartu, lampirMedia, lightbox, bintang };
})();
window.Ulasan = Ulasan;
