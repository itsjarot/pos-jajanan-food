# Deploy Kasir ke Netlify

Aplikasi Next.js ada di root repo. Tidak ada lagi aplikasi Flask; seluruh
kode yang di-deploy adalah `app/`, `lib/`, `public/`, dan konfigurasi Next.

## Prasyarat

- Repo sudah di GitHub (atau Git provider yang didukung Netlify).
- Project Supabase aktif, dan migrasi
  `supabase/migrations/2026-12-10-mvp-schema.sql` sudah dijalankan.
- Akun Netlify (Free) dan akses ke dashboard Supabase.

## 1. Siapkan environment di Netlify

Di **Site configuration → Environment variables**, tambahkan:

| Nama | Nilai |
|---|---|
| `ADMIN_PASSWORD` | password admin, minimal 12 karakter |
| `KASIR_PASSWORD` | password kasir, minimal 12 karakter, **berbeda** dari admin |
| `SESSION_SECRET` | teks acak minimal 32 karakter |
| `SUPABASE_URL` | URL project Supabase |
| `SUPABASE_SERVICE_KEY` | service_role key Supabase |
| `SITE_URL` | URL publik situs, mis. `https://kasir-jajanan.netlify.app` (dipakai canonical) |

Jangan menaruh nilai-nilai ini di repo. File `.env` dan `.env.local` sudah
di-ignore.

> `public/.well-known/security.txt` memuat `Contact: mailto:admin@jajananfooddd.id`.
> Ganti dengan email asli pemilik sebelum deploy.

## 2. Deploy

1. Di Netlify, pilih **Add new site → Import an existing project**.
2. Pilih repo. Netlify membaca `netlify.toml`:
   - build command: `npm run build`
   - publish: `.next`
   - plugin: `@netlify/plugin-nextjs`
   - Node: 22
3. Simpan environment variables dari langkah 1, lalu deploy.
4. Buka URL situs. Tanpa login, semua halaman harus dialihkan ke `/login`.

## 3. Uji manual setelah deploy

Tes yang memutasi data hanya dilakukan setelah situs live. Urutannya:

1. Login admin → mendarat di dashboard; omzet, grafik 7 hari, dan terlaris
   tampil masuk akal.
2. Buka `/kasir` sebagai admin → katalog tampil; admin boleh membuat transaksi
   seperti kasir.
3. Logout, login kasir → diarahkan ke `/kasir`; menu hanya "Kasir".
4. Coba buka `/` sebagai kasir → dialihkan ke `/kasir` dengan pesan bahwa
   dashboard hanya untuk admin.
5. Tambahkan satu item ke keranjang, pilih metode tunai, isi uang, lalu simpan.
   Pastikan transaksi berhasil, struk muncul, dan nomor antrean bertambah.
6. Tandai antrean selesai; pastikan item pindah ke daftar selesai hari ini.
7. Buat order `BELUM_BAYAR`, lalu batalkan dengan alasan; pastikan hilang dari
   antrean dan tidak masuk omzet.
8. Logout → kembali ke `/login`.

## 4. Operasional

- **Ganti password**: ubah environment variable di Netlify, lalu redeploy.
- **Batalkan semua sesi**: ganti `SESSION_SECRET`, lalu redeploy.
- **Kasir berganti orang**: ganti `KASIR_PASSWORD` (dipakai bersama), karena
  tidak ada akun per kasir.
- **Supabase Free** pause setelah 7 hari tanpa aktivitas; toko yang buka tiap
  hari biasanya aman.
- **Netlify Free** memakai kuota kredit; cek pemakaian di dashboard.

## 5. Lokal

```bash
cp .env.local.example .env.local
# isi password dan kredensial Supabase
npm install
npm run dev
```

Buka `http://localhost:3000`.

Untuk preview build produksi:

```bash
npm run build
npm start
```

`npm start` memuat `.env.local` lewat `--env-file-if-exists` (Node 22), karena
proxy membutuhkan `SESSION_SECRET` saat runtime.

## Catatan keamanan

- `SUPABASE_SERVICE_KEY` hanya dipakai di server (`lib/supabase.ts` dengan
  `import "server-only"`). Jangan pernah memberi prefix `NEXT_PUBLIC_`.
- RLS tabel Supabase sengaja tanpa policy; akses data hanya lewat server.
- Proxy hanya pintu pertama. Setiap halaman dan Server Action tetap memeriksa
  sesi/peran sendiri.
- Login belum punya rate limiting; gunakan password panjang dan acak.
