# Deploy Kasir ke Netlify

Panduan ini untuk aplikasi Next.js di root repo. Aplikasi Flask lama
(`app.py`, `demo.py`, `templates/`, `static/`) tetap dibiarkan dan tidak
diikutkan build Netlify.

## Prasyarat

- Repo sudah di GitHub (atau Git provider yang didukung Netlify).
- Project Supabase aktif, dan `schema.sql` sudah dijalankan.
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

Jangan menaruh nilai-nilai ini di repo. File `.env` dan `.env.local` sudah
di-ignore.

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

1. Login admin → dashboard tampil, nilai omzet masuk akal.
2. Buka `/kasir` sebagai admin → katalog tampil, **tidak ada** tombol
   "Simpan transaksi"; panel menunjukkan "Mode lihat".
3. Logout, login kasir → diarahkan ke `/kasir`.
4. Tambahkan satu produk ke keranjang, pilih metode, isi uang (tunai), lalu
   simpan. Pastikan transaksi berhasil dan stok berkurang.
5. Buka `/riwayat` sebagai kasir → transaksi tadi muncul (hanya hari ini).
6. Login admin → transaksi tadi terlihat di riwayat lengkap.
7. Coba buka `/produk` sebagai kasir → harus dialihkan ke `/kasir`.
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
