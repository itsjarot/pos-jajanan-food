# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dua peran di satu booth/kedai **Jajanan Fooddd**:

- **Pemilik/admin** — mengelola produk dan stok, memantau ringkasan penjualan, melihat riwayat semua transaksi, dan boleh melihat halaman kasir (read-only).
- **Kasir** — melayani transaksi harian di meja kasir: memilih produk, mengatur jumlah, memilih metode bayar, lalu checkout; bisa melihat riwayat hari ini.

Keduanya memakai aplikasi di lingkungan toko saat melayani pembeli, bukan untuk pelanggan akhir.

## Product Purpose

Kasir ringan untuk satu kedai: mencatat penjualan dengan cepat sekaligus menjaga stok tetap akurat. Keberhasilan produk berarti transaksi selesai dalam sedikit langkah dan angka stok selalu sesuai kenyataan.

## Positioning

Checkout bersifat atomik lewat fungsi `buat_transaksi` di database: harga diambil dari server (bukan dari browser), stok dipotong dan baris transaksi dibuat dalam satu operasi — semua berhasil atau semua batal. Ini yang membuat total dan stok tidak bisa dimanipulasi dari sisi klien.

## Operating Context

- Kasir bekerja di halaman Kasir: pilih produk, atur qty, pilih metode `tunai`/`qris`/`transfer`, checkout, lalu keranjang dikosongkan.
- Admin mengelola produk di halaman Produk & stok: tambah produk (nama, kategori, harga, stok), tambah stok, hapus produk (riwayat transaksi tetap tersimpan).
- Laporan di halaman Ringkasan: pendapatan & jumlah transaksi hari ini dan bulan ini, grafik 7 hari, serta 5 produk terlaris.
- Riwayat menampilkan 100 transaksi terakhir, terbaru dulu, beserta item dan metode bayar.
- Antarmuka Bahasa Indonesia, mata uang Rupiah, dan zona waktu Asia/Jakarta (fakta implementasi saat ini).

## Capabilities and Constraints

- Login memakai dua username tetap, `admin` dan `kasir`; password berasal dari environment variable (`ADMIN_PASSWORD`, `KASIR_PASSWORD`), sesi cookie bertanda tangan `SESSION_SECRET` (admin 7 hari, kasir 12 jam).
- Backend Supabase: tabel `produk`, `transaksi`, `transaksi_item`, plus RPC `buat_transaksi`; service key hanya dipakai di server.
- Peran ditegakkan di server: admin penuh, kasir hanya transaksi dan riwayat hari ini.
- Stack saat ini: Next.js 16 App Router + Supabase; panduan deploy Netlify ada di `docs/deploy-netlify.md`.
- Target produk baru terdokumentasi di `docs/product/PRD.md`: **MVP inti POS** (katalog 3 lapis, keranjang + catatan, walk-in/Order WA, tunai/QRIS, struk + nomor antrean, auth, pembatalan order belum bayar). Shift, void, laporan, admin CRUD menu, dan lockout masuk fase 2.
- Build saat ini masih memakai model sederhana: produk dengan nama, kategori, harga, dan stok. Belum ada varian, topping per kategori, nomor antrean, shift, atau void.
- Stok angka: **tidak ada** di MVP. Ketersediaan hanya toggle `Tersedia/Habis` per varian/topping.
- Non-goals: multi-outlet, mode offline, printer fisik, diskon/pajak, database pelanggan, integrasi payment gateway (QRIS statis hanya ditampilkan). Akun tetap dua (`admin`, `kasir`); lockout ditunda ke fase 2.

## Brand Commitments

Nama bisnis: **Jajanan Fooddd** (jajanan berbahan dasar pisang, risol, dan es teh).
Aset logo dan foto yang sudah ada:

- `public/gambar/img_53d30c2fd45c.jpg` (logo)
- `public/gambar/img_ef7dc544abab.jpg` (avatar/akun)

**Catatan penting:** copy antarmuka sudah memakai nama **Jajanan Fooddd** (sidebar, kicker topbar, metadata, login, deskripsi Ringkasan). Layar baru wajib memakai nama ini, bukan "Kedai Senja".

Copy hangat dan rapi ("Ruang kecil untuk menjaga toko tetap rapi") boleh dipertahankan sebagai karakter tone.

## Evidence on Hand

- Data Supabase aktif (per Desember 2026): 3 produk, 7 transaksi, 4 baris item. Jangan mengarang data, testimoni, atau angka lain.
- Tidak ada data pelanggan, harga modal, atau laporan keuangan yang tersimpan di aplikasi.

## Product Principles

1. Kecepatan melayani pembeli mengalahkan hiasan.
2. Uang dan stok harus selalu benar; harga ditentukan server, bukan browser.
3. Peran jelas: admin menjaga toko, kasir melayani transaksi.
4. Sedikit langkah, label Bahasa Indonesia yang tidak ambigu.
5. Tampilkan data nyata; jangan mengarang isi.

## Accessibility & Inclusion

Belum ada kebutuhan aksesibilitas khusus yang ditetapkan. Pertahankan kontras teks yang nyaman dan target sentuh yang wajar untuk penggunaan di meja kasir.
