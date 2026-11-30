/* ============================================
   ADMIN ULASAN v6 - moderasi ulasan pelanggan
   Setujui -> tampil di beranda (+25 poin untuk pelanggan)
   Sembunyikan -> tidak tampil | Hapus -> dihapus beserta fotonya
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
  const sesi = Shell.init({ roles: ['admin'] });
  if (!sesi) return;
  const $ = (id) => document.getElementById(id);
  let filter = 'Menunggu';
  const ambil = () => { try { return JSON.parse(localStorage.getItem('ulasan')) || []; } catch (e) { return []; } };
  const simpan = (d) => localStorage.setItem('ulasan', JSON.stringify(d));
  const tgl = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

  function ubah(id, status) {
    const d = ambil(); const u = d.find(x => x.id === id); if (!u) return;
    u.status = status; u.dimoderasiOleh = sesi.nama; u.tanggalModerasi = new Date().toISOString();
    simpan(d);
    Toast.show(status === 'Disetujui' ? 'Ulasan ditampilkan di beranda' : 'Ulasan disembunyikan', status === 'Disetujui' ? 'success' : 'info');
    render();
  }
  async function hapus(id) {
    const d = ambil(); const u = d.find(x => x.id === id); if (!u) return;
    if (!confirm('Hapus ulasan ini secara permanen?')) return;
    for (const m of (u.media || [])) await MediaStore.hapus(m.id);
    simpan(d.filter(x => x.id !== id));
    Toast.show('Ulasan dihapus', 'info'); render();
  }

  function render() {
    const semua = ambil();
    $('uMenunggu').textContent = semua.filter(u => u.status === 'Menunggu').length;
    $('uSetuju').textContent = semua.filter(u => u.status === 'Disetujui').length;
    $('uSembunyi').textContent = semua.filter(u => u.status === 'Ditolak').length;
    const aktif = semua.filter(u => u.status === 'Disetujui');
    $('uRata').textContent = aktif.length ? (aktif.reduce((s, u) => s + u.rating, 0) / aktif.length).toFixed(1).replace('.', ',') : '-';

    const data = semua.filter(u => filter === 'all' || u.status === filter).sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
    const list = $('listUlasan'); list.innerHTML = '';
    $('kosongUlasan').style.display = data.length ? 'none' : 'block';
    data.forEach(u => {
      const k = Ulasan.kartu(u);
      k.classList.add('ul-admin');
      const meta = document.createElement('div'); meta.className = 'ul-admin-meta';
      const lencana = { Menunggu: ['status-menunggu', 'Menunggu'], Disetujui: ['status-selesai', 'Tampil'], Ditolak: ['status-ditolak', 'Disembunyikan'] }[u.status] || ['status-menunggu', u.status];
      meta.innerHTML = '<span class="status-badge ' + lencana[0] + '">' + lencana[1] + '</span>' +
        '<small class="m-trx"></small>' + (u.demo ? '<span class="ul-demo-tag">Data contoh</span>' : '');
      meta.querySelector('.m-trx').textContent = 'Transaksi ' + u.trxId + ' \u2022 dikirim ' + tgl(u.tanggal);
      k.insertBefore(meta, k.firstChild);
      const aksi = document.createElement('div'); aksi.className = 'ul-admin-aksi';
      if (u.status !== 'Disetujui') aksi.appendChild(tombol('fa-check', 'Setujui & Tampilkan', 'btn btn-primary btn-sm', () => ubah(u.id, 'Disetujui')));
      if (u.status !== 'Ditolak') aksi.appendChild(tombol('fa-eye-slash', 'Sembunyikan', 'btn btn-outline btn-sm', () => ubah(u.id, 'Ditolak')));
      aksi.appendChild(tombol('fa-trash', 'Hapus', 'btn-mini btn-mini-danger', () => hapus(u.id)));
      k.appendChild(aksi);
      list.appendChild(k);
    });
  }
  function tombol(ikon, teks, kelas, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = kelas;
    b.innerHTML = '<i class="fas ' + ikon + '"></i> ' + teks; b.addEventListener('click', fn); return b;
  }

  document.querySelectorAll('.filter-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); filter = b.dataset.filter; render();
  }));
  window.addEventListener('storage', (e) => { if (e.key === 'ulasan') render(); });
  render();
});
