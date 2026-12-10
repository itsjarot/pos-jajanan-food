# Kasir Toko (Next.js + Supabase)

Aplikasi kasir **Jajanan Fooddd**: POS Next.js 16 (App Router) + Supabase,
dengan nomor antrean, open bill, pembayaran tunai/QRIS, dan dashboard admin
ringkas.

## Peran

| Peran | Bisa |
|---|---|
| **Admin** | Dashboard ringkasan, membuat transaksi seperti kasir, membatalkan order belum bayar |
| **Kasir** | Membuat transaksi, mengelola keranjang, menandai antrean selesai, membatalkan order belum bayar |

Kasir yang membuka `/` dialihkan ke `/kasir` dan diberi pesan bahwa dashboard
hanya untuk admin.

## Menjalankan lokal

```bash
cp .env.local.example .env.local
# isi ADMIN_PASSWORD, KASIR_PASSWORD, SESSION_SECRET,
# SUPABASE_URL, SUPABASE_SERVICE_KEY
npm install
npm run dev
```

Buka http://localhost:3000. Login memakai username `admin` atau `kasir` dan
password yang sesuai.

Untuk preview build produksi:

```bash
npm run build
npm start
```

> Catatan: `npm run start` memuat `.env.local` lewat `--env-file-if-exists`
> (Node 22). Tanpa itu, proxy tidak bisa membaca `SESSION_SECRET` saat runtime.

## Test

```bash
npm test
npm run build
```

Test otomatis tidak menulis ke Supabase. Uji yang memutasi data dilakukan
manual; lihat [`docs/deploy-netlify.md`](docs/deploy-netlify.md).

## Struktur

```
app/
  layout.tsx                 root layout, font, CSS
  login/                     form login + Server Action
  (app)/                     shell: sidebar, nav per peran, topbar
    page.tsx                 dashboard admin (omzet, grafik, terlaris)
    kasir/                   katalog, keranjang, pembayaran, antrean
  api/transaksi/             buat transaksi, bayar, batal
  api/antrean/[id]/selesai/  tandai antrean selesai
lib/
  auth.ts                    HMAC cookie, cek password
  access.ts                  aturan akses murni
  guard.ts                   getSession / requireRole / cookie
  headers.ts                 header keamanan + CSP
  supabase.ts                service client (server-only)
  waktu.ts, format.ts        WITA + format rupiah/tanggal
  pos/                       harga, validasi, transaksi, katalog, ringkasan
  types.ts
proxy.ts                     pintu pertama (sesi, peran, CSP, HTTPS)
tests/                       Vitest
docs/
  product/                   PRD + panduan operator
  deploy-netlify.md          panduan deploy
  superpowers/specs/         spec desain
  superpowers/plans/         rencana implementasi
supabase/migrations/         skema + seed MVP
```

## Deploy

Lihat [`docs/deploy-netlify.md`](docs/deploy-netlify.md). Environment variable
wajib diset di dashboard Netlify; jangan commit `.env`/`.env.local`.
