# Kasir Toko (Next.js + Supabase)

Aplikasi kasir **Jajanan Fooddd**. Versi aktif sekarang adalah Next.js 16
(App Router) + Supabase. Aplikasi Flask lama tetap ada di repo sebagai
pembanding dan tidak dihapus.

## Peran

| Peran | Bisa |
|---|---|
| **Admin** | Dashboard, lihat kasir (read-only), kelola produk & stok, riwayat semua |
| **Kasir** | Transaksi di halaman kasir, riwayat hari ini |

Admin **tidak** bisa membuat transaksi. Kasir **tidak** bisa membuka dashboard
atau halaman produk.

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

Test otomatis tidak menulis ke Supabase. Uji yang memutasi data (checkout,
tambah produk, tambah stok, hapus) dilakukan manual; lihat
[`docs/deploy-netlify.md`](docs/deploy-netlify.md).

## Struktur

```
app/
  layout.tsx                 root layout + CSS
  login/                     form login + Server Action
  (app)/                     shell: sidebar, nav per peran, topbar
    page.tsx                 dashboard (admin)
    kasir/                   halaman kasir + keranjang (client)
    produk/                  katalog + aksi admin
    riwayat/                 admin semua / kasir hari ini
  api/checkout/route.ts      checkout (kasir saja)
lib/
  auth.ts                    HMAC cookie, cek password
  access.ts                  aturan akses murni
  guard.ts                   getSession / requireRole
  supabase.ts                service client (server-only)
  waktu.ts, format.ts        WIB + format rupiah/tanggal
  checkout.ts                validasi payload
  types.ts
proxy.ts                     pintu pertama (redirect / 401 / 403)
tests/                       Vitest
docs/
  deploy-netlify.md          panduan deploy
  superpowers/specs/         spec migrasi
  superpowers/plans/         rencana implementasi
```

## Aplikasi Flask lama

Masih bisa dijalankan sebagai pembanding:

```bash
python3 demo.py          # demo lokal tanpa Supabase, port 5001
python3 app.py           # versi Supabase, port 5000 (butuh .env)
```

## Deploy

Lihat [`docs/deploy-netlify.md`](docs/deploy-netlify.md). Environment variable
wajib diset di dashboard Netlify; jangan commit `.env`/`.env.local`.
