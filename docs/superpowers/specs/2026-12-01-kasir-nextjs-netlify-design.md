# Kasir Toko — Migrasi ke Next.js + Netlify

Tanggal: 2026-12-01
Status: disetujui 2026-12-06, dengan revisi auth dua peran

## Kenapa

Aplikasi kasir saat ini adalah Flask (`app.py`, 166 baris) yang jalan di localhost.
Pemilik toko ingin aplikasi bisa diakses sebagai URL publik, gratis, dan tidak
lagi berbasis Python.

Data sudah 100% di Supabase, termasuk logika checkout atomik di fungsi Postgres
`buat_transaksi`. Jadi migrasi ini hanya mengganti lapisan web: HTTP route,
render template, dan session. Skema database, isi data, dan RPC tidak berubah.

## Revisi 2026-12-06

Pemilik memutuskan:

- Auth memakai env dua peran: `ADMIN_PASSWORD`, `KASIR_PASSWORD`,
  `SESSION_SECRET` — bukan satu password toko.
- Satu halaman `/login` (username + password). Admin diarahkan ke dashboard,
  kasir ke `/kasir`.
- Admin melihat semua halaman tetapi **tidak boleh checkout**; halaman kasir
  untuk admin bersifat lihat saja. Admin tetap mengelola produk dan stok.
- Kasir hanya boleh membuka `/kasir` dan `/riwayat` (transaksi hari ini).
  Kasir tidak boleh membuka dashboard atau halaman produk.
- Tidak ada tabel user dan tidak ada perubahan schema/RPC. Konsekuensinya:
  tidak ada identitas per kasir, dan "riwayat kasir" berarti transaksi hari ini,
  bukan "transaksi milik saya".
- Login rate limiting tidak dibangun (sama seperti keputusan awal). Mitigasi:
  perbandingan waktu-konstan, pesan error generik, dan password minimal 12
  karakter.

Revisi ini menggantikan bagian Auth dan baris keputusan Auth di bawah.

## Tujuan

- Semua fungsi yang ada sekarang tetap jalan: dashboard, kasir + checkout,
  kelola produk (tambah, tambah stok, hapus), riwayat transaksi.
- Tampilan sama persis — CSS yang ada dipakai ulang tanpa diubah.
- Deploy gratis di Netlify, boleh komersial.
- Aplikasi terlindungi login sebelum bisa diakses publik, dengan dua peran:
  admin dan kasir.
- Tidak ada kunci `service_role` Supabase yang sampai ke browser.

## Non-tujuan

- Tidak menambah fitur POS baru (cetak struk, multi-outlet, diskon, laporan
  tambahan, mode offline).
- Tidak memindahkan data keluar dari Supabase.
- Tidak mengubah `schema.sql`, RLS, atau isi fungsi `buat_transaksi`.
- Tidak menulis ulang `demo.py` — file itu dibiarkan, tidak diikutkan build.
- Tidak membangun API publik.
- Tidak menghapus aplikasi Flask lama (`app.py`, `templates/`, `static/`) dalam
  migrasi ini. Penghapusan, kalau nanti diinginkan, adalah permintaan terpisah.

## Anti-tujuan

- Checkout jadi tidak atomik (mis. validasi stok dipindah ke JavaScript).
- Harga diambil dari browser alih-alih database.
- Kunci service key terekspos ke client bundle.
- Tampilan berubah karena migrasi (perubahan visual hanya boleh kalau diminta).
- Admin bisa membuat transaksi, atau kasir bisa membuka halaman admin.

## Keputusan yang sudah diambil

| Topik | Keputusan | Alasan |
|---|---|---|
| Framework | Next.js App Router, TypeScript | Netlify mendukung resmi; paling banyak referensi |
| Hosting | Netlify Free | Gratis, komersial diizinkan (beda dari Vercel Hobby) |
| Framework version | Next.js 16.x | Versi stabil saat ini; Netlify plugin 5.x mendukungnya |
| Model render | Server-rendered (Server Components) + satu komponen client untuk keranjang | Paling dekat dengan kode Flask, risiko bug paling kecil |
| Styling | CSS lama dipakai apa adanya | Tidak ada kebutuhan desain baru |
| Auth | Dua password env (admin, kasir) + cookie role bertanda tangan | Mudah diubah lewat env; tanpa tabel user |
| Peran | Admin lihat semua tanpa checkout; kasir transaksi + riwayat hari ini | Keputusan pemilik 2026-12-06 |
| Akses data | `supabase-js` di server saja, pakai `service_role` | RLS saat ini sengaja tanpa policy |
| Zona waktu | Eksplisit `Asia/Jakarta` (+07:00) | Server Netlify berjalan di UTC |

## Pendekatan yang dipertimbangkan

**A. Tetap Flask, deploy ke Render Free.** Nol perubahan kode, komersial
diizinkan. Ditolak: instance free tidur setelah 15 menit idle dan butuh ~1 menit
untuk bangun — menyakitkan saat toko baru buka.

**B. Tulis ulang ke SvelteKit di Cloudflare Workers.** Gratis, komersial
diizinkan, tanpa cold start. Ditolak karena pemilik toko memilih Next.js.

**C. Tulis ulang ke Next.js, deploy ke Netlify Free.** Dipilih.

**D. Next.js di Vercel Hobby.** Ditolak: Hobby dilarang untuk penggunaan
komersial, dan Vercel menegakkannya dengan suspend akun.

## Rancangan

### Pemetaan route

| Flask sekarang | Next.js | Akses |
|---|---|---|
| `GET /` dashboard | `app/(app)/page.tsx` | admin |
| `GET /kasir` | `app/(app)/kasir/page.tsx` + `KasirClient.tsx` | admin (lihat), kasir (transaksi) |
| `POST /api/checkout` | `app/api/checkout/route.ts` | kasir |
| `GET/POST /produk` | `app/(app)/produk/page.tsx` + Server Action `tambahProduk` | admin |
| `POST /produk/<id>/stok` | Server Action `tambahStok` | admin |
| `POST /produk/<id>/hapus` | Server Action `hapusProduk` | admin |
| `GET /riwayat` | `app/(app)/riwayat/page.tsx` | admin (semua), kasir (hari ini) |
| — | `GET /login` + Server Action login/logout | publik / sesi |
| filter `rupiah`, `tgl` | `lib/format.ts` | — |
| `flash()` | redirect + query param, dirender sebagai alert | — |
| `templates/base.html` | `app/(app)/layout.tsx` | — |

### Auth (env dua peran)

- Env var `ADMIN_PASSWORD`, `KASIR_PASSWORD`, `SESSION_SECRET`. Password admin
  wajib berbeda dari password kasir.
- `app/login/page.tsx`: satu form berisi username (`admin` / `kasir`) dan
  password. Setelah login, admin diarahkan ke `/`, kasir ke `/kasir`.
- Login membandingkan password secara timing-safe (hash SHA-256 + perbandingan
  waktu-konstan), lalu menulis cookie HttpOnly, `Secure` di produksi,
  `SameSite=Lax`, berisi token bertanda tangan HMAC `{role, exp}`.
  Masa berlaku: admin 7 hari, kasir 12 jam.
- `proxy.ts` (nama baru `middleware` sejak Next.js 16) menjaga semua route
  kecuali `/login` dan aset statis. Request tanpa cookie valid → redirect ke
  `/login`; API membalas 401. **Wajib `proxy.ts` dengan export `proxy`**: file
  `middleware.ts` diabaikan diam-diam oleh Next 16 sehingga seluruh aplikasi
  jadi publik tanpa error build.
- Proxy bukan satu-satunya penjaga: setiap Server Component, Server Action, dan
  Route Handler memanggil `getSession()` / `requireRole()` sendiri, karena proxy
  saja tidak cukup sebagai lapisan otorisasi.
- Admin yang membuka `/api/checkout` ditolak 403 di server, bukan hanya
  disembunyikan tombolnya. Kasir yang membuka `/` atau `/produk` dialihkan ke
  `/kasir`.
- Logout menghapus cookie. Tombol keluar ada di layout.
- Tidak ada tabel user. Password dirotasi dengan mengganti env var; mengganti
  `SESSION_SECRET` membatalkan semua sesi. Karena satu password kasir dipakai
  bersama, keluar-masuk kasir berarti mengganti password bersama.

### Data & waktu

- Client Supabase dibuat lazy di `lib/supabase.ts` sebagai server-only module
  (`import "server-only"`), memakai `SUPABASE_URL` + `SUPABASE_SERVICE_KEY`.
- Semua query mempertahankan bentuk yang sekarang: `transaksi` + join
  `transaksi_item`, limit 2000 untuk produk terlaris, limit 100 untuk riwayat.
- Batas hari/bulan dihitung di `Asia/Jakarta`, lalu dikirim ke Supabase sebagai
  ISO string dengan offset `+07:00`.
- `rupiah()` memakai format `id-ID` (`Rp 18.000`); tanggal menampilkan
  `dd/mm/yyyy HH:mm` dalam WIB — harus sama dengan output versi Flask.
- Halaman data memakai `dynamic = "force-dynamic"` supaya stok dan omzet tidak
  basi.

### Keranjang

`KasirClient.tsx` memindahkan logika `kasir.html` apa adanya: objek `cart`,
tambah/kurang qty, batas stok, filter pencarian, hitung kembalian, tombol bayar
terdisable saat kosong. Bedanya hanya React state, bukan manipulasi DOM.

Checkout tetap satu panggilan `rpc("buat_transaksi", { p_items, p_metode })`.
Pesan error dari Postgres diteruskan ke UI seperti sekarang. Admin menerima
`readOnly` sehingga katalog tampil tanpa panel bayar; API tetap menolak admin.

### Struktur file

```
app/
  layout.tsx                   root layout (html/body + globals.css)
  globals.css                  impor style.css + theme.css
  styles/style.css, theme.css  salinan CSS lama
  login/page.tsx               form login (tanpa sidebar)
  login/actions.ts             Server Action login + logout
  (app)/
    layout.tsx                 shell: sidebar, nav, topbar, tombol keluar
    Nav.tsx, PageLabel.tsx      active state + label (client)
    page.tsx                   dashboard (admin)
    kasir/page.tsx             server: ambil produk + role
    kasir/KasirClient.tsx      keranjang + katalog (client)
    produk/page.tsx            katalog admin
    produk/actions.ts          tambahProduk, tambahStok, hapusProduk
    produk/ConfirmSubmit.tsx   konfirmasi hapus (client)
    riwayat/page.tsx           admin semua / kasir hari ini
  api/checkout/route.ts        checkout (kasir saja)
lib/
  types.ts, auth.ts, access.ts, guard.ts, supabase.ts, waktu.ts, format.ts,
  checkout.ts
proxy.ts
public/gambar/                 salinan static/gambar
tests/                         Vitest
docs/                          spec, plan, panduan deploy
netlify.toml
```

Aset **disalin**, bukan dipindah: `static/` lama tetap utuh supaya aplikasi
Flask dan `demo.py` masih bisa dijalankan sebagai pembanding selama migrasi.

## Batasan & risiko

- Netlify Free 2026 memakai sistem kredit untuk akun baru (300 kredit/bulan,
  deploy produksi 15 kredit). Kalau jatah habis, situs berhenti sampai bulan
  berikutnya. Perlu dicek saat mendaftar; rencana cadangan: Cloudflare Workers.
- Batas eksekusi fungsi Netlify free adalah 10 detik. Semua query di aplikasi ini
  jauh di bawah itu.
- Supabase free pause setelah 7 hari tanpa aktivitas — tidak masalah untuk toko
  yang buka tiap hari.
- `SUPABASE_SERVICE_KEY` harus diset di dashboard Netlify, bukan `.env` yang
  di-commit.
- Login env dua peran tanpa rate limiting. Mitigasi: perbandingan waktu-konstan,
  pesan error generik, dan password minimal 12 karakter. Penambahan throttle
  yang andal butuh penyimpanan persisten (Netlify Blobs/Upstash) — di luar
  lingkup.
- Satu password kasir dipakai bersama: tidak ada jejak kasir mana yang
  bertransaksi, dan mengganti kasir berarti mengganti password bersama. Kalau
  nanti butuh akuntabilitas per kasir, migrasi ke Supabase Auth adalah
  permintaan terpisah.
- Ganti password = ubah env Netlify + redeploy. Ganti `SESSION_SECRET` =
  semua sesi keluar.

## Keputusan pelaksana

Diambil saat builder check, bisa dikoreksi kalau keberatan:

- Next 16 + `proxy.ts` (lihat bagian Auth), bukan Next 15.
- Login berada di route group terpisah supaya tidak mewarisi sidebar.
- Aset CSS disalin ke `app/styles/` dan diimpor lewat `globals.css`; gambar
  disalin ke `public/gambar/`.
- Tidak ada rate limiting (lihat risiko di atas).
- Logout memakai Server Action, bukan route handler terpisah.

## Yang diserahkan ke pelaksana

- Susunan pasti helper auth (HMAC manual vs pustaka kecil) selama tetap
  HttpOnly, bertanda tangan, dan punya masa berlaku.
- Cara menampilkan alert flash (query param vs cookie sekali pakai).
- Nama dan isi test otomatis; minimal build sukses dan smoke test tiap route.
- Konfigurasi `netlify.toml` (plugin Next.js resmi).

## Lingkup tahap ini

Pemilik toko memutuskan: tahap ini berhenti di **localhost**. Deploy Netlify
dikerjakan belakangan setelah akun dibuat. Verifikasi memakai **mode C
(read-only)**: data Supabase tidak boleh diubah selama pengembangan, dan tes
manual yang memutasi data (checkout, tambah produk, tambah stok, hapus produk)
dilakukan sendiri oleh pemilik toko.

Konsekuensinya: `docs/deploy-netlify.md` ditulis sebagai panduan, bukan
dijalankan, dan tes otomatis tidak boleh menyentuh jalur yang menulis ke
database.

## Kriteria selesai

1. `npm run build` dan `npm test` sukses.
2. Kelima halaman tampil dan membaca data Supabase asli dengan benar, tanpa
   melakukan penulisan apa pun.
3. Tanpa cookie sesi, semua halaman redirect ke `/login`; API membalas 401.
4. Cookie admin tidak bisa checkout (403); kasir tidak bisa membuka dashboard
   atau halaman produk.
5. Validasi checkout (metode tidak valid, keranjang kosong, payload rusak)
   mengembalikan 400 tanpa menyentuh database.
6. Urutan tes manual yang memutasi data terdokumentasi untuk dijalankan pemilik
   toko.
7. (Ditunda) Deploy ke Netlify dan akses dari HP.
