/* ============================================
   POIN HIJAU v6 - aturan, penukaran, riwayat
   Semua angka berasal dari Keuangan (common.js)
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
  const sesi = Shell.init({ roles: ['pelanggan'] });
  if (!sesi) return;
  const $ = (id) => document.getElementById(id);
  const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const fmt = (n) => Number(n || 0).toLocaleString('id-ID');

  function render() {
    const k = Keuangan.hitung(sesi.id);
    $('poinSaldo').textContent = fmt(k.poinSaldo);
    $('poinDiperoleh').textContent = 'Total diperoleh ' + fmt(k.poinDiperoleh) + ' poin' + (k.poinDitukar ? ' \u2022 ditukar ' + fmt(k.poinDitukar) : '');
    $('saldoW2W').textContent = rp(k.saldo);
    $('lvNama').textContent = k.level.nama; $('lvEmoji').textContent = k.level.emoji;
    const persen = k.levelBerikut ? Math.min(100, ((k.poinDiperoleh - k.level.min) / (k.levelBerikut.min - k.level.min)) * 100) : 100;
    setTimeout(() => { $('lvBar').style.width = persen + '%'; }, 200);
    $('lvNote').textContent = k.levelBerikut
      ? 'Tinggal ' + fmt(k.levelBerikut.min - k.poinDiperoleh) + ' poin lagi menuju ' + k.levelBerikut.nama + ' ' + k.levelBerikut.emoji
      : 'Level tertinggi, luar biasa!';

    const grid = $('hadiahGrid'); grid.innerHTML = '';
    Keuangan.HADIAH.forEach(h => {
      const cukup = k.poinSaldo >= h.poin;
      const kartu = document.createElement('div');
      kartu.className = 'hadiah-kartu' + (cukup ? '' : ' kurang');
      kartu.innerHTML = '<div class="hadiah-ikon"><i class="fas ' + h.ikon + '"></i></div><h4></h4><p></p><div class="hadiah-poin"></div><button type="button" class="btn btn-primary btn-sm"></button>';
      kartu.querySelector('h4').textContent = h.nama;
      kartu.querySelector('p').textContent = h.ket;
      kartu.querySelector('.hadiah-poin').textContent = fmt(h.poin) + ' poin';
      const b = kartu.querySelector('button');
      b.textContent = cukup ? 'Tukar' : 'Kurang ' + fmt(h.poin - k.poinSaldo) + ' poin';
      b.disabled = !cukup;
      b.addEventListener('click', () => konfirmasi(h));
      grid.appendChild(kartu);
    });

    const riwayat = Keuangan.riwayatPoin(sesi.id);
    const body = $('bodyPoin'); body.innerHTML = '';
    $('kosongPoin').style.display = riwayat.length ? 'none' : 'block';
    riwayat.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td></td><td></td><td class="poin-angka"></td>';
      tr.children[0].textContent = new Date(r.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      tr.children[1].textContent = r.ket;
      tr.children[2].textContent = (r.poin > 0 ? '+' : '') + fmt(r.poin);
      tr.children[2].classList.add(r.poin > 0 ? 'plus' : 'minus');
      body.appendChild(tr);
    });
  }

  function konfirmasi(h) {
    const box = Reader.buat('reader-form');
    box.innerHTML = '<h2 class="reader-judul">Tukar poin?</h2><p class="reader-isi-p"></p>' +
      '<div class="konfirmasi-aksi"><button type="button" class="btn btn-outline" id="kBatal">Batal</button><button type="button" class="btn btn-primary" id="kYa">Ya, tukar</button></div>';
    box.querySelector('.reader-isi-p').textContent = 'Kamu akan menukar ' + fmt(h.poin) + ' poin dengan "' + h.nama + '". Penukaran tidak dapat dibatalkan.';
    box.querySelector('#kBatal').addEventListener('click', Reader.tutup);
    box.querySelector('#kYa').addEventListener('click', () => {
      const r = Keuangan.tukar(sesi.id, h.id);
      Reader.tutup();
      Toast.show(r.pesan, r.ok ? 'success' : 'error', 4200);
      render();
    });
  }

  render();
  window.addEventListener('storage', render);
});
