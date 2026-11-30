/* ============================================
   READER v5 - Pembaca detail berita & artikel edukasi
   Menampilkan isi lengkap bila admin mengisinya (field "isi"),
   jika tidak, menampilkan ringkasan. Aman dari HTML (textContent).
   ============================================ */
const Reader = (function () {
  let overlay = null, terakhirFokus = null;

  function tutup() {
    if (!overlay) return;
    overlay.classList.remove('show');
    const el = overlay; overlay = null;
    setTimeout(() => el.remove(), 250);
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    if (terakhirFokus && terakhirFokus.focus) terakhirFokus.focus();
  }
  function onKey(e) { if (e.key === 'Escape') tutup(); }

  function buat(kelas) {
    if (overlay) tutup();
    terakhirFokus = document.activeElement;
    overlay = document.createElement('div');
    overlay.className = 'reader-overlay';
    overlay.innerHTML = '<div class="reader-box ' + (kelas || '') + '" role="dialog" aria-modal="true"><button type="button" class="reader-x" aria-label="Tutup"><i class="fas fa-times"></i></button><div class="reader-in"></div></div>';
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    overlay.addEventListener('click', (e) => { if (e.target === overlay) tutup(); });
    overlay.querySelector('.reader-x').addEventListener('click', tutup);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { overlay.classList.add('show'); overlay.querySelector('.reader-x').focus(); });
    return overlay.querySelector('.reader-in');
  }

  function el(tag, cls, teks) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (teks != null) e.textContent = teks;
    return e;
  }

  // Artikel / berita
  function artikel(item, lain) {
    const box = buat('reader-artikel');
    const head = el('div', 'reader-head');
    const ico = el('div', 'reader-ico'); ico.innerHTML = '<i class="fas ' + (item.icon || 'fa-newspaper') + '"></i>';
    head.appendChild(ico);
    const meta = el('div', 'reader-meta');
    meta.appendChild(el('span', 'reader-chip', item.kategori || 'Umum'));
    meta.appendChild(el('span', 'reader-tgl', item.tanggal || ''));
    head.appendChild(meta);
    box.appendChild(head);
    box.appendChild(el('h2', 'reader-judul', item.judul));

    const isi = el('div', 'reader-isi');
    const teks = (item.isi && String(item.isi).trim()) || item.ringkasan || '';
    teks.split(/\n{2,}|\r\n\r\n/).forEach(p => { if (p.trim()) isi.appendChild(el('p', null, p.trim())); });
    box.appendChild(isi);
    if (!(item.isi && String(item.isi).trim())) box.appendChild(el('p', 'reader-catatan', 'Ringkasan artikel. Isi lengkap belum ditambahkan oleh admin.'));

    const aksi = el('div', 'reader-aksi');
    const bagi = el('button', 'btn btn-outline btn-sm'); bagi.type = 'button';
    bagi.innerHTML = '<i class="fas fa-share-alt"></i> Bagikan';
    bagi.addEventListener('click', async () => {
      const t = item.judul + ' - Waste2Worth';
      try {
        if (navigator.share) await navigator.share({ title: t, text: item.ringkasan, url: location.href });
        else { await navigator.clipboard.writeText(t + '\n' + location.href); if (window.Toast) Toast.show('Tautan disalin', 'success'); }
      } catch (e) { /* dibatalkan pengguna */ }
    });
    aksi.appendChild(bagi);
    box.appendChild(aksi);

    const sisanya = (lain || []).filter(x => x.id !== item.id).slice(0, 3);
    if (sisanya.length) {
      const wrap = el('div', 'reader-lain'); wrap.appendChild(el('h4', null, 'Baca juga'));
      sisanya.forEach(x => {
        const b = el('button', 'reader-lain-item'); b.type = 'button';
        b.appendChild(el('strong', null, x.judul)); b.appendChild(el('small', null, (x.kategori || '') + (x.tanggal ? ' • ' + x.tanggal : '')));
        b.addEventListener('click', () => artikel(x, lain));
        wrap.appendChild(b);
      });
      box.appendChild(wrap);
    }
  }

  return { artikel, buat, tutup, el };
})();
