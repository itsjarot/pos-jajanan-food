# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dua peran di satu booth/kedai **Jajanan Fooddd**:

- **Admin** — membuka dashboard ringkasan penjualan dan halaman kasir.
- **Kasir** — melayani transaksi di halaman kasir: memilih varian, mengatur qty/topping/catatan, membayar, dan mengelola antrean.

Keduanya memakai aplikasi di lingkungan toko saat melayani pembeli, bukan untuk pelanggan akhir.

## Product Purpose

Kasir ringan untuk satu kedai: mencatat pesanan dengan cepat, memberi nomor antrean, dan menjaga status pesanan tetap jelas. Keberhasilan produk berarti transaksi selesai dalam sedikit langkah, nominal selalu benar, dan antrean tidak tertukar.

## Positioning

Checkout bersifat atomik lewat fungsi `buat_transaksi` di database: harga diambil dari server (bukan dari browser), stok tidak dipakai, dan baris item + topping dibuat dalam satu operasi. Nomor antrean harian dialokasikan atomik, sehingga total dan urutan tidak bisa dimanipulasi dari sisi klien.

## Operating Context

- **Kasir:** pilih kategori → varian → topping/catatan → qty → tambah ke keranjang → pilih sumber (Walk-in/Order WA), metode (Tunai/QRIS), lalu simpan.
- **Tunai:** uang diterima diisi dengan bantuan "Uang pas" dan saran denominasi; kembalian dihitung dari server.
- **Order WA:** wajib nama pemesan; bisa disimpan sebagai open bill (`BELUM_BAYAR`) lalu dibayar dari antrean.
- **Antrean masuk:** menampilkan pesanan `DIPROSES` dengan nomor, pemesan, item, status bayar, dan aksi Bayar/Selesai/Batalkan.
- **Selesai hari ini:** pesanan yang sudah diserahkan; struknya bisa dibuka lagi sampai tutup toko.
- **Dashboard admin:** pendapatan hari ini/bulan ini, rata-rata transaksi, grafik 7 hari, dan 5 produk terlaris 30 hari.
- Antarmuka Bahasa Indonesia, mata uang Rupiah, dan zona waktu WITA (Asia/Makassar).

## Capabilities and Constraints

- Login memakai dua username tetap, `admin` dan `kasir`; password berasal dari environment variable (`ADMIN_PASSWORD`, `KASIR_PASSWORD`), sesi cookie bertanda tangan `SESSION_SECRET` (admin 7 hari, kasir 12 jam).
- Backend Supabase: katalog 3 lapis (`kategori_menu`, `varian_rasa`, `topping`), `transaksi`, `transaksi_item`, `transaksi_item_topping`, plus RPC `buat_transaksi`, `bayar_transaksi`, `batalkan_transaksi`, `selesaikan_transaksi`. Service key hanya dipakai di server.
- Peran ditegakkan di server: admin boleh dashboard + kasir, kasir hanya halaman kasir.
- QRIS berupa gambar statis dari mitra; konfirmasi pembayaran tetap manual oleh kasir.
- Foto produk per varian disimpan sebagai aset statis di `public/gambar/produk/`; varian tanpa foto memakai placeholder "Foto menyusul".
- Struk hanya bisa dibuka kembali untuk transaksi yang selesai pada hari berjalan.
- Belum ada: halaman manajemen produk/menu, stok, riwayat lintas hari, shift, void, printer, diskon/pajak, database pelanggan, integrasi payment gateway, dan lockout login.
- Non-goals fase ini: multi-outlet, mode offline, dan akun pelanggan.

## Brand Commitments

Nama bisnis: **Jajanan Fooddd** (jajanan berbahan dasar pisang, risol, dan es teh).
Aset logo dan foto yang sudah ada:

- `public/gambar/img_53d30c2fd45c.jpg` (logo)
- `public/gambar/img_ef7dc544abab.jpg` (avatar/akun)

Copy hangat dan rapi ("Ruang kecil untuk menjaga toko tetap rapi") boleh dipertahankan sebagai karakter tone. Layar baru wajib memakai nama **Jajanan Fooddd**.

## Evidence on Hand

- Data Supabase aktif (per Desember 2026): katalog 3 lapis dan transaksi tersimpan.
- Tidak ada data pelanggan, harga modal, atau laporan keuangan yang tersimpan di aplikasi.

## Product Principles

1. Kecepatan melayani pembeli mengalahkan hiasan.
2. Uang dan nomor antrean harus selalu benar; harga ditentukan server, bukan browser.
3. Peran jelas: admin menjaga ringkasan, kasir melayani transaksi.
4. Sedikit langkah, label Bahasa Indonesia yang tidak ambigu.
5. Tampilkan data nyata; jangan mengarang isi.

## Accessibility & Inclusion

Belum ada kebutuhan aksesibilitas khusus yang ditetapkan. Pertahankan kontras teks yang nyaman, target sentuh yang wajar untuk meja kasir, dan fokus keyboard yang terlihat.
