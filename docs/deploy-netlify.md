# Deploy ke Netlify

Panduan ini belum dijalankan. Netlify Free boleh dipakai untuk proyek komersial
(beda dari Vercel Hobby yang melarangnya), tetapi akun baru memakai sistem kredit
— cek sisa kredit di dashboard sebelum mengandalkan free tier.

## 1. Siapkan environment variable

Nilai diambil dari `.env.local` di mesin lokal. Jangan commit nilainya.

| Nama | Keterangan |
|---|---|
| `SUPABASE_URL` | URL project Supabase |
| `SUPABASE_SERVICE_KEY` | service_role key (rahasia, hanya untuk server) |
| `KASIR_PASSWORD` | password login toko, minimal 12 karakter |
| `SESSION_SECRET` | hasil `openssl rand -hex 32` |

Kunci service_role tidak boleh diberi prefix `NEXT_PUBLIC_`. Aplikasi hanya
membacanya di server.

## 2. Deploy

1. Push branch ini ke GitHub.
2. Di Netlify: **Add new project → Import an existing project → GitHub**.
3. Pilih repo `toko-kasir`. Netlify mendeteksi Next.js lewat plugin resmi
   `@netlify/plugin-nextjs`; tidak perlu build command khusus.
4. Tambahkan empat environment variable di atas (scope: Production dan Deploy
   Previews).
5. Deploy. Setelah selesai, buka URL-nya — harus muncul halaman login.

## 3. Setelah deploy

- Ganti `KASIR_PASSWORD` dengan password baru khusus produksi.
- Jangan pernah mengaktifkan `NEXT_PUBLIC_` pada kunci Supabase.
- Kalau ingin membatalkan semua sesi yang beredar, ganti `SESSION_SECRET`.

## 4. Checklist tes manual (wajib, dilakukan pemilik toko)

Selama pengembangan, penulisan ke database Supabase sengaja tidak dilakukan.
Jalankan berurutan di lingkungan uji, bukan di jam sibuk:

1. Login dengan password salah → muncul pesan "Password salah".
2. Login dengan password benar → masuk ke Ringkasan.
3. Dashboard: angka "Pendapatan hari ini" dan grafik 7 hari sesuai data Supabase.
4. Kasir: pilih satu produk, ubah jumlah, cek kembalian, simpan transaksi.
5. Buka `Produk & stok` → stok produk tersebut berkurang sesuai jumlah yang
   dibeli.
6. Kasir lagi: coba jumlah melebihi stok → transaksi ditolak, stok tidak
   berubah.
7. Tambah produk baru, tambah stok, lalu hapus produk itu.
8. Riwayat: transaksi dari langkah 4 muncul paling atas dengan total benar.
9. Klik Keluar → kembali ke halaman login, dan membuka `/produk` langsung
   dialihkan ke login.
