# Kasir Toko → Next.js Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganti lapisan web Flask dengan Next.js 16 App Router yang berperilaku sama, terlindungi login, dan jalan di localhost tanpa mengubah data Supabase.

**Architecture:** Server Components untuk render halaman, Server Actions untuk form produk, satu Route Handler untuk checkout, satu client component untuk keranjang. Supabase hanya diakses server-side dengan `service_role`. Sesi = cookie HttpOnly bertanda tangan HMAC, dijaga `proxy.ts` dan dicek ulang di setiap halaman/action.

**Tech Stack:** Next.js 16.4, React 19, TypeScript strict, `@supabase/supabase-js` 2.x, vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-kasir-nextjs-netlify-design.md`

## Global Constraints

- Node 20+ (mesin ini 22).
- `npm run build` dan `npm test` harus hijau.
- Tidak ada penulisan ke Supabase selama pengembangan. Hanya SELECT dan RPC yang gagal sebelum menulis.
- `app.py`, `demo.py`, `templates/`, `static/` tidak boleh diubah atau dihapus; aset hanya disalin.
- CSS: `static/css/style.css` dan `static/css/theme.css` dipakai apa adanya.
- Env yang dibutuhkan: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `KASIR_PASSWORD`, `SESSION_SECRET`. Tidak ada di git.
- Nama cookie: `kasir_session`. Masa berlaku 30 hari.
- Label uang: `Rp 18.000` (pemisah titik). Label tanggal: `dd/mm/yyyy HH:mm` WIB.
- Next 16: file gate bernama `proxy.ts` dengan export `proxy`. `middleware.ts` tidak boleh ada.

## Review Focus

1. `numeric` Supabase dikirim sebagai string → penjumlahan tanpa konversi menghasilkan `"180007000"`.
2. `created_at` bisa berakhiran `Z` atau `+00:00`, dan kadang tanpa offset → `tgl()` tidak boleh crash atau menggeser tanggal.
3. Server berjalan UTC, toko di WIB → batas "hari ini" meleset 7 jam.
4. Sesi hilang/kadaluarsa/secret diganti → halaman wajib redirect, API wajib 401 JSON, tidak boleh render data.
5. Keranjang: klik ganda saat submit, qty > stok, produk stok 0, harga string.
6. Halaman kosong: tidak ada produk, tidak ada transaksi, `transaksi_item` null.

---

### Task 1: Scaffold Next.js 16

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `next-env.d.ts`, `vitest.config.ts`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `.env.example` (modify), `.gitignore` (modify)

**Interfaces:**
- Produces: `npm run build`, `npm run dev`, `npm test` tersedia.

- [ ] **Step 1:** Tulis `package.json` dengan `next@16.4.6`, `react@19`, `react-dom@19`, `@supabase/supabase-js@^2`, dev: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `vitest`. Scripts: `dev`, `build`, `start`, `test` (`vitest run`).
- [ ] **Step 2:** `npm install`.
- [ ] **Step 3:** `tsconfig.json` strict, path alias `@/*` → `./*`. `vitest.config.ts` environment `node`, include `lib/**/*.test.ts`.
- [ ] **Step 4:** `app/layout.tsx` minimal (`<html lang="id">`), `app/page.tsx` sementara `"ok"`, `app/globals.css` kosong.
- [ ] **Step 5:** `npm run build` → Expected: `Compiled successfully`, route `/` terdaftar.
- [ ] **Step 6:** Tambah `.env.local` (dari `.env` proyek lama + `KASIR_PASSWORD`, `SESSION_SECRET` acak) dan pastikan `.env*.local` ada di `.gitignore`.
- [ ] **Step 7:** Commit `chore: scaffold next.js app`.

### Task 2: `lib/format.ts`

**Files:**
- Create: `lib/format.ts`, `lib/format.test.ts`

**Interfaces:**
- Produces: `rupiah(n: number | string | null | undefined): string`, `tgl(iso: string): string`.

- [ ] **Step 1:** Tulis test: `rupiah(18000) === "Rp 18.000"`; `rupiah("18000")`; `rupiah(null) === "Rp 0"`; `rupiah(1234567) === "Rp 1.234.567"`; `rupiah("18000.00")`; `tgl("2026-12-01T07:05:00Z") === "01/12/2026 14:05"`; `tgl("2026-12-01T07:05:00+00:00")` sama; `tgl("2026-12-01T07:05:00")` tidak crash dan menghasilkan `01/12/2026 14:05`.
- [ ] **Step 2:** `npm test` → Expected: FAIL (module belum ada).
- [ ] **Step 3:** Implementasi: `Number(n ?? 0)`, `Intl.NumberFormat("id-ID")`; `tgl` menormalkan string tanpa offset menjadi UTC (`Date.parse`), format dengan `Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ... })` lalu susun `dd/MM/yyyy HH:mm` manual agar tidak bergantung locale platform.
- [ ] **Step 4:** `npm test` → Expected: PASS.
- [ ] **Step 5:** Commit `feat: format rupiah dan tanggal WIB`.

### Task 3: `lib/waktu.ts`

**Files:**
- Create: `lib/waktu.ts`, `lib/waktu.test.ts`

**Interfaces:**
- Produces: `awalHari(now: Date, offsetHari = 0): Date`, `awalBulan(now: Date): Date`, `keIsoWib(d: Date): string`, `tanggalWib(d: Date): string`.

- [ ] **Step 1:** Test: `awalHari` untuk `2026-11-30T20:00:00Z` (1 Des 03:00 WIB) → `2026-11-30T17:00:00.000Z`; `awalHari(now, 6)`; `awalBulan` untuk waktu yang sama → `2026-11-30T17:00:00.000Z`; `keIsoWib(new Date("2026-12-01T07:05:00Z")) === "2026-12-01T14:05:00+07:00"`.
- [ ] **Step 2:** `npm test` → Expected: FAIL.
- [ ] **Step 3:** Implementasi memakai offset tetap +07:00 (Indonesia Barat tanpa DST).
- [ ] **Step 4:** `npm test` → Expected: PASS.
- [ ] **Step 5:** Commit `feat: batas hari/bulan WIB`.

### Task 4: Auth + proxy + login

**Files:**
- Create: `lib/auth.ts`, `lib/auth.test.ts`, `proxy.ts`, `app/login/page.tsx`, `app/api/login/route.ts`, `app/api/logout/route.ts`

**Interfaces:**
- Produces: `SESSION_COOKIE`, `SESI_DETIK`, `verifyPassword(input, expected): Promise<boolean>`, `createSessionToken(secret, now?): Promise<string>`, `verifySessionToken(token, secret, now?): Promise<boolean>`, `punyaSesi(): Promise<boolean>`, `requireSesi(): Promise<void>`.

- [ ] **Step 1:** Test: token yang dibuat lalu diverifikasi valid; token kedaluwarsa (now + 31 hari) invalid; token dengan signature diubah invalid; `verifyPassword("a","b")` false, sama → true (termasuk panjang beda).
- [ ] **Step 2:** `npm test` → Expected: FAIL.
- [ ] **Step 3:** Implementasi HMAC-SHA256 Web Crypto, format `v1.<expUnix>.<sigBase64url>`, compare timing-safe.
- [ ] **Step 4:** `npm test` → Expected: PASS.
- [ ] **Step 5:** `proxy.ts`: matcher `["/((?!login|api/login|_next/static|_next/image|css|gambar|favicon.ico).*)"]`; tanpa sesi → `/api/*` balas 401 JSON, lainnya redirect `/login`.
- [ ] **Step 6:** Route login: POST form `password`; salah → 401 + pesan; benar → set cookie HttpOnly/SameSite=Lax/Secure saat production, redirect `/`. Logout menghapus cookie.
- [ ] **Step 7:** Verifikasi: `npm run build`; `curl -i localhost:3000/` tanpa cookie → 307 ke `/login`; `curl -i localhost:3000/api/checkout -X POST` → 401; `ls middleware.ts` → tidak ada.
- [ ] **Step 8:** Commit `feat: login satu password dan gate sesi`.

### Task 5: Shell + aset

**Files:**
- Create: `app/(app)/layout.tsx`, `app/globals.css` (modify), `public/css/style.css`, `public/css/theme.css`, `public/gambar/*`
- Modify: `app/layout.tsx`

**Interfaces:**
- Produces: shell dengan sidebar/nav aktif dari `usePathname` (client) atau prop; `logout` action tersedia untuk semua halaman.

- [ ] **Step 1:** Salin CSS dan gambar dari `static/` (termasuk `static/gambar/` yang belum di-commit di main bila ada).
- [ ] **Step 2:** `app/globals.css` mengimpor `../public/css/...`? Tidak — impor lewat `app/layout.tsx` ke `public/css` tidak didukung; salin ke `app/css/` atau impor relatif `./css/style.css`. Ruling pelaksana: pertahankan di `public/` untuk gambar, CSS di `app/css/`.
- [ ] **Step 3:** `app/(app)/layout.tsx` mereplikasi `templates/base.html` (logo, nav Dashboard/Kasir/Produk/Riwayat, "Toko utama", tombol Keluar).
- [ ] **Step 4:** `npm run build` dan buka `/` — sidebar, font, logo tampil.
- [ ] **Step 5:** Commit `feat: shell layout dan aset CSS`.

### Task 6: Dashboard

**Files:**
- Create: `lib/queries.ts`, `lib/queries.test.ts`, `app/(app)/page.tsx`

**Interfaces:**
- Produces: `susunGrafik(rows: { total: string | number; created_at: string }[], now: Date): { label: string; total: number }[]`, `ambilRingkasan()`.

- [ ] **Step 1:** Test `susunGrafik`: 7 entri, urutan 6 hari lalu → hari ini, total string dijumlahkan sebagai angka, tanggal kosong = 0.
- [ ] **Step 2:** `npm test` → Expected: FAIL.
- [ ] **Step 3:** Implementasi + `ambilRingkasan()` memakai `awalHari`/`awalBulan`, limit 2000 item terlaris.
- [ ] **Step 4:** Render kartu hari ini / bulan ini, grafik batang, top 5; `maks = max(total, 1)`; state kosong.
- [ ] **Step 5:** Verifikasi dengan dev server + cookie login: angka tampil, tidak ada error.
- [ ] **Step 6:** Commit `feat: dashboard`.

### Task 7: Kasir + keranjang + checkout

**Files:**
- Create: `app/(app)/kasir/page.tsx`, `app/kasir/Cart.tsx`, `app/api/checkout/route.ts`, `app/api/checkout/route.test.ts`

**Interfaces:**
- Consumes: `db()`, `rupiah`.
- Produces: POST `/api/checkout` body `{ items: {id, qty}[], metode }` → `{ ok: true, id }` atau `{ error }`.

- [ ] **Step 1:** Test route: metode `"bitcoin"` → 400 `{ error: "Metode bayar tidak valid" }` tanpa memanggil Supabase; body kosong → 400; tanpa sesi → 401.
- [ ] **Step 2:** `npm test` → Expected: FAIL.
- [ ] **Step 3:** Implementasi route + validasi urutan (sesi → metode → items → rpc).
- [ ] **Step 4:** `Cart.tsx` memindahkan logika lama (qty, batas stok, pencarian, kembalian, tombol disable, pesan error).
- [ ] **Step 5:** `npm test` PASS, `npm run build` sukses, halaman `/kasir` render produk.
- [ ] **Step 6:** Commit `feat: kasir dan checkout`.

### Task 8: Produk

**Files:**
- Create: `app/(app)/produk/page.tsx`, `app/(app)/produk/actions.ts`

**Interfaces:**
- Produces: `tambahProduk(formData)`, `tambahStok(id, formData)`, `hapusProduk(id)` — semua `requireSesi()` lalu redirect dengan `?pesan=&jenis=`.

- [ ] **Step 1:** Validasi input: harga/stok bukan angka atau negatif → pesan error, tidak memanggil Supabase (test unit fungsi `parseProduk`).
- [ ] **Step 2:** `npm test` FAIL → implementasi → PASS.
- [ ] **Step 3:** Halaman: tabel produk, form tambah, form tambah stok per baris, tombol hapus dengan konfirmasi.
- [ ] **Step 4:** `npm run build`; halaman render data asli tanpa menekan tombol mutasi.
- [ ] **Step 5:** Commit `feat: halaman produk`.

### Task 9: Riwayat

**Files:**
- Create: `app/(app)/riwayat/page.tsx`

- [ ] **Step 1:** Query `transaksi` + join `transaksi_item(nama_produk,qty)`, order desc, limit 100.
- [ ] **Step 2:** Tampilkan metode, total, waktu, item; state kosong.
- [ ] **Step 3:** `npm run build`, buka `/riwayat`.
- [ ] **Step 4:** Commit `feat: riwayat transaksi`.

### Task 10: Verifikasi & serah terima

**Files:**
- Create: `docs/deploy-netlify.md`, `README.md` (modify: cara jalan lokal)

- [ ] **Step 1:** `npm test` dan `npm run build` → hijau.
- [ ] **Step 2:** Jalankan dev server, login, buka 5 halaman, bandingkan angka dashboard dengan data Supabase.
- [ ] **Step 3:** Tanpa cookie: `/`, `/kasir`, `/produk`, `/riwayat` → 307 `/login`; `/api/checkout` → 401.
- [ ] **Step 4:** Tulis `docs/deploy-netlify.md` (env var, langkah, checklist tes manual mutasi milik pemilik toko).
- [ ] **Step 5:** Commit `docs: panduan deploy dan verifikasi`.
