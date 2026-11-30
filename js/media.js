/* ============================================
   MEDIA v6 - Penyimpanan foto/video ulasan di IndexedDB
   (localStorage terlalu kecil untuk video). Data ulasan hanya menyimpan id media.
   ============================================ */
const MediaStore = (function () {
  const DB = 'w2w_media', STORE = 'media';
  let dbp = null;

  function buka() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('Browser tidak mendukung penyimpanan media')); return; }
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error || new Error('Gagal membuka penyimpanan media'));
    });
    return dbp;
  }
  const tx = (mode, fn) => buka().then(db => new Promise((res, rej) => {
    const t = db.transaction(STORE, mode); const st = t.objectStore(STORE);
    const req = fn(st);
    t.oncomplete = () => res(req && req.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));

  const urlCache = new Map();

  return {
    async put(blob, tipe) {
      const id = 'M-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await tx('readwrite', st => st.put({ id, tipe, mime: blob.type, blob }));
      return id;
    },
    async url(id) {
      if (urlCache.has(id)) return urlCache.get(id);
      const rec = await tx('readonly', st => st.get(id));
      if (!rec) return null;
      const u = URL.createObjectURL(rec.blob);
      urlCache.set(id, u);
      return u;
    },
    async hapus(id) {
      try { await tx('readwrite', st => st.delete(id)); } catch (e) { /* abaikan */ }
      if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
    },
    // perkecil foto ke sisi terpanjang `maks` px -> Blob JPEG
    perkecilFoto(file, maks) {
      return new Promise((res, rej) => {
        const u = URL.createObjectURL(file);
        const img = new Image();
        img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Foto tidak dapat dibaca')); };
        img.onload = () => {
          const k = Math.min(1, maks / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u);
          c.toBlob(b => b ? res(b) : rej(new Error('Foto gagal diproses')), 'image/jpeg', 0.82);
        };
        img.src = u;
      });
    }
  };
})();
window.MediaStore = MediaStore;
