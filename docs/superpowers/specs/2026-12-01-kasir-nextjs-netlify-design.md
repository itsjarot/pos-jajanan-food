# Kasir Toko — Migrasi ke Next.js + Netlify

Tanggal: 2026-12-01
Status: menunggu persetujuan

## Kenapa

Aplikasi kasir saat ini adalah Flask (`app.py`, 166 baris) yang jalan di localhost.
Pemilik toko ingin aplikasi bisa diakses sebagai URL publik, gratis, dan tidak
lagi berbasis Python.

Data sudah 100% di Supabase, termasuk logika checkout atomik di fungsi Postgres
`buat_transaksi`. Jadi migrasi ini hanya mengganti lapisan web: HTTP route,
render template, dan session. Skema database, isi data, dan RPC tidak berubah.

## Tujuan

- Semua fungsi yang ada sekarang tetap jalan: dashboard, kasir + checkout,
  kelola produk (tambah, tambah stok, hapus), riwayat transaksi.
- Tampilan sama persis — CSS yang ada dipakai ulang tanpa diubah.
- Deploy gratis di Netlify, boleh komersial.
- Aplikasi terlindungi login sebelum bisa diakses publik.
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

## Keputusan yang sudah diambil

| Topik | Keputusan | Alasan |
|---|---|---|
| Framework | Next.js App Router, TypeScript | Netlify mendukung resmi; paling banyak referensi |
| Hosting | Netlify Free | Gratis, komersial diizinkan (beda dari Vercel Hobby) |
| Framework version | Next.js 16.x | Versi stabil saat ini; Netlify plugin 5.x mendukungnya |
| Model render | Server-rendered (Server Components) + satu komponen client untuk keranjang | Paling dekat dengan kode Flask, risiko bug paling kecil |
| Styling | CSS lama dipakai apa adanya | Tidak ada kebutuhan desain baru |
| Auth | Satu password toko (opsi A) | Satu toko, satu-dua pemakai; tanpa perubahan database |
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

| Flask sekarang | Next.js |
|---|---|
| `GET /` dashboard | `app/page.tsx` (Server Component) |
| `GET /kasir` | `app/kasir/page.tsx` + `app/kasir/Cart.tsx` (client) |
| `POST /api/checkout` | `app/api/checkout/route.ts` |
| `GET/POST /produk` | `app/produk/page.tsx` + Server Action `tambahProduk` |
| `POST /produk/<id>/stok` | Server Action `tambahStok` |
| `POST /produk/<id>/hapus` | Server Action `hapusProduk` |
| `GET /riwayat` | `app/riwayat/page.tsx` |
| filter `rupiah`, `tgl` | `lib/format.ts` |
| `flash()` | redirect + query param, dirender sebagai alert |
| `templates/base.html` | `app/layout.tsx` |

### Auth (opsi A)

- Env var `KASIR_PASSWORD` + `SESSION_SECRET`.
- `app/login/page.tsx`: satu form password.
- `POST /api/login` membandingkan password (timing-safe), lalu menulis cookie
  HttpOnly, `Secure`, `SameSite=Lax`, berisi token bertanda tangan (HMAC) dengan
  masa berlaku (mis. 30 hari).
- `proxy.ts` (nama baru `middleware` sejak Next.js 16) menjaga semua route
  kecuali `/login`, `/api/login`, dan aset statis. Request tanpa cookie valid →
  redirect ke `/login`. **Wajib `proxy.ts` dengan export `proxy`**: file
  `middleware.ts` diabaikan diam-diam oleh Next 16 sehingga seluruh aplikasi
  jadi publik tanpa error build.
- Proxy bukan satu-satunya penjaga: setiap Server Component, Server Action, dan
  Route Handler memanggil `requireSession()` sendiri, karena proxy saja tidak
  cukup sebagai lapisan otorisasi.
- `POST /api/logout` menghapus cookie. Tombol keluar di layout.
- Tidak ada tabel user. Password dirotasi dengan mengganti env var, dan
  mengganti `SESSION_SECRET` membatalkan semua sesi.

### Data & waktu

- Client Supabase dibuat sekali di `lib/supabase.ts` sebagai server-only module
  (`import "server-only"`), memakai `SUPABASE_URL` + `SUPABASE_SERVICE_KEY`.
- Semua query mempertahankan bentuk yang sekarang: `transaksi` + join
  `transaksi_item`, limit 2000 untuk produk terlaris, limit 100 untuk riwayat.
- Batas hari/bulan dihitung di `Asia/Jakarta`, lalu dikirim ke Supabase sebagai
  ISO string dengan offset `+07:00`.
- `rupiah()` memakai format `id-ID` (`Rp 18.000`); `tgl()` menampilkan
  `dd/mm/yyyy HH:mm` dalam WIB — harus sama dengan output versi Flask.

### Keranjang

`Cart.tsx` memindahkan logika `kasir.html` apa adanya: objek `cart`, tambah/
kurang qty, batas stok, filter pencarian, hitung kembalian, tombol bayar
terdisable saat kosong. Bedanya hanya React state, bukan manipulasi DOM.

Checkout tetap satu panggilan `rpc("buat_transaksi", { p_items, p_metode })`.
Pesan error dari Postgres diteruskan ke UI seperti sekarang.

### Struktur file

```
app/
  layout.tsx                   root layout (hanya html/body + globals.css)
  globals.css                  impor style.css + theme.css
  login/page.tsx               tanpa sidebar
  (app)/
    layout.tsx                 shell base.html: sidebar, nav, tombol keluar
    page.tsx                   dashboard
    kasir/page.tsx, kasir/Cart.tsx
    produk/page.tsx, produk/actions.ts
    riwayat/page.tsx
  api/checkout/route.ts
  api/login/route.ts, api/logout/route.ts
lib/
  supabase.ts, format.ts, auth.ts, waktu.ts
proxy.ts
public/                        salinan static/css + static/gambar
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
- Login satu password tanpa rate limiting. Ini risiko yang diterima secara
  sadar: penambahan throttle yang andal butuh penyimpanan persisten (Netlify
  Blobs/Upstash) yang menambah dependensi dan biaya. Mitigasi yang dipakai:
  perbandingan waktu-konstan, pesan error yang tidak membocorkan apa pun, dan
  password minimal 12 karakter.

## Keputusan pelaksana

Diambil saat builder check, bisa dikoreksi kalau keberatan:

- Next 16 + `proxy.ts` (lihat bagian Auth), bukan Next 15.
- Login berada di route group terpisah supaya tidak mewarisi sidebar.
- Aset CSS/gambar disalin ke `public/`; `static/` lama tidak disentuh.
- Tidak ada rate limiting (lihat risiko di atas).

## Yang diserahkan ke pelaksana

- Susunan pasti helper auth (HMAC manual vs pustaka kecil) selama tetap
  HttpOnly, bertanda tangan, dan punya masa berlaku, serta kompatibel dengan
  runtime Node di proxy.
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
4. Validasi checkout (metode tidak valid, keranjang kosong) mengembalikan 400
   tanpa menyentuh database.
5. Urutan tes manual yang memutasi data terdokumentasi untuk dijalankan pemilik
   toko.
6. (Ditunda) Deploy ke Netlify dan akses dari HP.
