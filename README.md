# Waste2Worth v6 - Bank Sampah Digital Medan

Situs statis (HTML/CSS/JS) tanpa server. Data tersimpan di `localStorage` (teks) dan IndexedDB (foto/video ulasan) pada browser.

## Menjalankan
- Lokal: buka dengan Live Server / `python -m http.server` lalu akses `index.html`.
- GitHub Pages: unggah isi folder ini ke repo, aktifkan Pages. Semua tautan memakai path relatif.

## Akun demo (dibuat otomatis, password `123456`)
Pelanggan `pelanggan@demo.com` | Supir `supir@demo.com` dan `supir2@demo.com` | Admin `admin@demo.com`.

## Alur bisnis
1. Pelanggan mengajukan penjemputan (boleh beberapa jenis sampah sekaligus, minimal H-1 / besok, maksimal 30 hari ke depan).
2. Admin memvalidasi (atau menolak dengan alasan) dan menugaskan supir. Supir melihat jenis sampah pilihan pelanggan.
3. Supir menjemput lalu menimbang **berat aktual untuk setiap jenis**.
4. Admin mengoreksi bila perlu lalu mengonfirmasi berat; nilai akhir = jumlah (berat jenis x harga jenis).
5. Admin menekan konfirmasi pembayaran (tanpa pilihan metode): dana **langsung masuk ke saldo W2W** pelanggan.
6. Pelanggan sendiri yang mencairkan saldo ke **e-wallet atau m-banking**; tanpa persetujuan admin, status langsung "Dana Sudah Cair" dan muncul pop up. (Mode demo: tidak ada transfer uang sungguhan.)

## Poin Hijau
- Didapat dari: **10 poin per kg** berat aktual (setelah transaksi dibayar) dan **+25 poin** per ulasan yang disetujui admin.
- Syarat: transaksi berstatus Dibayar / Dana Diterima; pengajuan ditolak atau belum dibayar tidak dihitung.
- Ditukar menjadi: saldo W2W (500 poin = Rp 5.000, 1.000 = Rp 11.000, 2.500 = Rp 30.000) atau donasi tanam pohon (300 poin).
- Level (Bibit, Tunas, Pohon, Hutan) berdasarkan total poin yang pernah diperoleh. Semua perhitungan ada di `Keuangan` (js/common.js).

## Ulasan
Pelanggan memberi bintang, komentar, foto (maks 3) dan video (maks 1). Ulasan masuk ke admin (menu Ulasan Pelanggan), baru tampil di beranda setelah disetujui. Beranda hanya menampilkan 6 pilihan; sisanya lewat "Lihat Semua Ulasan" (filter bintang / foto-video, muat bertahap). Ulasan bertanda "Data contoh" adalah data demo yang bisa dihapus admin.

## Akun
Setiap peran bisa mengubah nama, foto, email (perlu password), dan password di menu Profil Saya. Admin bisa menambah supir; jumlah supir aktif tidak boleh di bawah 2.

## Masuk dengan Google / Facebook (MODE DEMO)
Alurnya disimulasikan: pengguna mengisi nama dan email akun sosialnya. Hanya untuk akun pelanggan dan email yang sudah terdaftar dengan password tidak bisa disambungkan (mencegah pengambilalihan akun). Untuk OAuth sungguhan, ganti fungsi `lanjut()` di `js/sosial.js` dengan Google Identity Services / Facebook SDK dan verifikasi token di server.

## Fitur lain
Mode gelap, PWA (pasang & offline), Wasti (asisten berbasis aturan, bukan AI generatif), analitik admin + CSV, cadangkan/pulihkan data, katalog + keranjang (pesan via WhatsApp: ganti nomor di `js/keranjang.js`), pembaca berita/edukasi.

## Keterbatasan
- Tanpa backend: data hanya ada di browser masing-masing. Foto/video ulasan tidak ikut fitur cadangan.
- Hash password dilakukan di browser (demo); produksi wajib di server.
- Login sosial dan pencairan dana bersifat simulasi.
