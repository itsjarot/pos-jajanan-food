# Kasir Next.js + Auth Roles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrasikan aplikasi kasir Flask ke Next.js 16 (siap Netlify) dengan login dua peran berbasis env: admin melihat semua halaman tetapi tidak bisa checkout, kasir hanya bisa transaksi dan melihat riwayat hari ini.

**Architecture:** Next.js App Router dengan Server Components; satu client component untuk keranjang. Auth memakai cookie HttpOnly bertanda tangan HMAC berisi role. Data Supabase diakses lewat `service_role` hanya di server. Tidak ada perubahan schema database atau RPC `buat_transaksi`.

**Tech Stack:** Next.js 16.5, React 19.3, TypeScript, Supabase JS, Vitest 5, Netlify.

**Spec:** `docs/superpowers/specs/2026-12-01-kasir-nextjs-netlify-design.md`

## Global Constraints

- Next.js 16 App Router + TypeScript; Node 22.
- `proxy.ts` (bukan `middleware.ts` — di Next 16 file `middleware.ts` diabaikan diam-diam).
- Env auth: `ADMIN_PASSWORD`, `KASIR_PASSWORD`, `SESSION_SECRET`; `ADMIN_PASSWORD` wajib berbeda dari `KASIR_PASSWORD`.
- Cookie `kasir_session`: HttpOnly, Secure di produksi, SameSite=Lax; admin 7 hari, kasir 12 jam.
- `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` hanya di server (`import "server-only"`), tanpa prefix `NEXT_PUBLIC_`.
- Semua batas hari/bulan memakai `Asia/Jakarta` (+07:00).
- Aset CSS/gambar disalin; `app.py`, `templates/`, `static/`, `demo.py` tidak diubah atau dihapus.
- Jangan menulis ke Supabase produksi selama pengembangan. Uji mutasi (checkout, tambah produk/stok, hapus) dilakukan manual oleh pemilik.
- Format uang `Rp 18.000`, tanggal `dd/mm/yyyy HH:mm` WIB.

## Review Focus

1. Cookie dipalsukan/kedaluwarsa harus diperlakukan sebagai belum login.
2. Admin memanggil `POST /api/checkout` langsung harus 403 tanpa menyentuh database.
3. Kasir membuka `/` atau `/produk` langsung harus dialihkan, bukan hanya link disembunyikan.
4. Payload checkout kosong/tipe salah harus 400 tanpa transaksi separuh.
5. Pergantian hari pukul 00:00 WIB harus memindahkan omzet/riwayat ke hari baru.

---

### Task 1: Scaffold Next.js, aset, env, Netlify, dan dokumen

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `.nvmrc`, `netlify.toml`, `.env.local.example`, `app/layout.tsx`, `app/styles/style.css`, `app/styles/theme.css`, `app/globals.css`, `public/gambar/*`
- Modify: `docs/superpowers/specs/2026-12-01-kasir-nextjs-netlify-design.md`, `README.md`
- Test: `npm run build`

**Interfaces:**
- Produces: proyek Next.js yang bisa `npm install`, `npm run build`, dan `npm run dev`.

- [ ] **Step 1: Tulis konfigurasi proyek**

`package.json` dengan Next 16.5, React 19.3, Supabase JS 2.120, `server-only`, Vitest 5, TypeScript. Scripts: `dev`, `build`, `start`, `test` (`vitest run`).

- [ ] **Step 2: Salin aset**

Salin `static/css/style.css` dan `theme.css` ke `app/styles/`, gambar ke `public/gambar/`. `app/globals.css` mengimpor kedua CSS. Referensi gambar memakai `/gambar/...`.

- [ ] **Step 3: Perbarui spec**

Ganti keputusan auth menjadi env dua peran, tambahkan admin read-only dan riwayat kasir hari ini, dan catat revisi 2026-12-06. Pertahankan bagian migrasi lain.

- [ ] **Step 4: Verifikasi build**

Run: `npm install && npm run build`
Expected: build sukses tanpa error TypeScript.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app and update design spec"
```

### Task 2: Modul logika murni (TDD)

**Files:**
- Create: `lib/types.ts`, `lib/waktu.ts`, `lib/format.ts`, `lib/auth.ts`, `lib/access.ts`, `lib/checkout.ts`
- Test: `tests/waktu.test.ts`, `tests/format.test.ts`, `tests/auth.test.ts`, `tests/access.test.ts`, `tests/checkout.test.ts`, `vitest.config.ts`, `tests/setup.ts`

**Interfaces:**
- Produces:
  - `type Role = "admin" | "kasir"`, `type Session = { role: Role; exp: number }`
  - `awalHariWIB(offsetHari?: number): string`, `awalBulanWIB(): string`, `tanggalWIB(iso: string): string`
  - `rupiah(n: number | string | null | undefined): string`, `formatTanggalWIB(iso: string): string`
  - `COOKIE_NAME`, `SESSION_TTL_SECONDS(role)`, `authConfigError(): string | null`, `checkPassword(role, input): Promise<boolean>`, `createSession(role, now?): Promise<string>`, `verifySession(token, now?): Promise<Session | null>`
  - `decideAccess(pathname, session): AccessDecision`, `safeNext(next, role): string | null`
  - `parseCheckout(data: unknown): { ok: true; value: CheckoutInput } | { ok: false; error: string }`

- [ ] **Step 1: Tulis test yang gagal**

Test minimal:
- `awalHariWIB()` pada `2026-12-06T16:59:59Z` → `2026-12-06T00:00:00+07:00`; pada `2026-12-06T17:00:00Z` → `2026-12-07T00:00:00+07:00`.
- `awalBulanWIB()` pada `2026-11-30T17:00:00Z` → `2026-12-01T00:00:00+07:00`.
- `rupiah(18000)` → `Rp 18.000`; `tanggalWIB("2026-12-06T14:30:00Z")` → `06/12/2026 21:30`; `tanggalWIB("2026-12-06T17:05:00Z")` → `07/12/2026 00:05`.
- `createSession`/`verifySession` roundtrip; signature diubah → null; payload role diubah → null; token kedaluwarsa → null.
- `checkPassword` benar/salah; env hilang → false; password admin = kasir → false.
- `decideAccess`: tanpa sesi `/` → redirect login; `/api/checkout` → unauthorized; admin `/api/checkout` → forbidden; kasir `/` dan `/produk` → redirect `/kasir`; kasir `/kasir` dan `/riwayat` → allow.
- `parseCheckout`: valid; items kosong; qty 0; qty pecahan; qty string; id bukan UUID; metode asing; payload bukan objek.

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test`
Expected: FAIL karena modul belum ada.

- [ ] **Step 3: Implementasikan modul**

Implementasi minimal sesuai Interfaces. `auth.ts` memakai Web Crypto (`crypto.subtle`) agar aman di proxy. `waktu.ts` memakai offset tetap +07:00. `format.ts` memakai `Intl` dengan `hourCycle: "h23"`. `checkout.ts` memvalidasi UUID dengan regex dan `Number.isInteger`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test`
Expected: PASS semua.

- [ ] **Step 5: Commit**

```bash
git add lib tests vitest.config.ts
git commit -m "feat: add auth, access, time, format and checkout logic with tests"
```

### Task 3: Guard, proxy, login, logout

**Files:**
- Create: `lib/guard.ts`, `lib/supabase.ts`, `proxy.ts`, `app/login/page.tsx`, `app/login/actions.ts`, `app/(app)/layout.tsx`, `app/(app)/page.tsx` (placeholder)
- Test: `npm run build`; smoke `curl`

**Interfaces:**
- Consumes: Task 2.
- Produces: `getSession()`, `requireRole(roles)`, `setSessionCookie(token, maxAge)`, `clearSessionCookie()`, `login(formData)`, `logout()`, `getSupabase()`.

- [ ] **Step 1: Implementasikan guard + Supabase client**

`lib/guard.ts` membaca cookie lewat `await cookies()`. `requireRole` redirect ke `/login` atau halaman role. `lib/supabase.ts` lazy dan `import "server-only"`.

- [ ] **Step 2: Implementasikan proxy**

`proxy.ts` mengekspor fungsi `proxy`, memverifikasi cookie, memakai `decideAccess`, membalas 401/403 untuk API dan redirect untuk halaman. Matcher mengecualikan `_next/static`, `_next/image`, `favicon.ico`, `gambar/`.

- [ ] **Step 3: Implementasikan login/logout**

Satu halaman `/login` (username + password + hidden `next`). Aksi login memvalidasi konfigurasi, membandingkan password, menulis cookie, lalu redirect sesuai role. Logout menghapus cookie.

- [ ] **Step 4: Verifikasi**

Run: `npm run build`
Expected: sukses.
Smoke: `curl -i http://localhost:3000/` → 307/302 ke `/login`; `curl -i -X POST http://localhost:3000/api/checkout` → 401.

- [ ] **Step 5: Commit**

```bash
git add lib proxy.ts app
git commit -m "feat: add env-based two-role auth, proxy guard and login"
```

### Task 4: Shell aplikasi dan navigasi per peran

**Files:**
- Create: `app/(app)/Nav.tsx`, `app/(app)/PageLabel.tsx`
- Modify: `app/(app)/layout.tsx`
- Test: `npm run build`

**Interfaces:**
- Consumes: `getSession`, `logout`.
- Produces: layout dengan sidebar, topbar, nav kondisional, tombol keluar.

- [ ] **Step 1: Implementasikan Nav (client)**

`usePathname()` untuk active state. Admin: Ringkasan, Kasir, Produk & stok, Riwayat. Kasir: Kasir, Riwayat hari ini.

- [ ] **Step 2: Implementasikan layout**

Sidebar memakai aset `/gambar/...`; topbar menampilkan "SUPABASE TERHUBUNG"; form logout `action={logout}`.

- [ ] **Step 3: Verifikasi**

Run: `npm run build`
Expected: sukses.

- [ ] **Step 4: Commit**

```bash
git add app
git commit -m "feat: add app shell and role-aware navigation"
```

### Task 5: Dashboard (admin)

**Files:**
- Modify: `app/(app)/page.tsx`
- Test: `npm run build`; read-only smoke

**Interfaces:**
- Consumes: `requireRole`, `getSupabase`, `waktu`, `format`.
- Produces: dashboard dengan pendapatan hari/bulan, grafik 7 hari, produk terlaris.

- [ ] **Step 1: Implementasikan query dan perhitungan**

Query `transaksi` sejak `min(awalBulanWIB(), awalHariWIB(6))`; filter hari/bulan di WIB; grafik 7 hari; agregasi `transaksi_item` (limit 2000, sama seperti Flask).

- [ ] **Step 2: Render UI**

Port tampilan `templates/dashboard.html`. Tombol "Transaksi baru" diganti "Lihat kasir" karena admin tidak bertransaksi.

- [ ] **Step 3: Verifikasi**

Run: `npm run build`
Expected: sukses.

- [ ] **Step 4: Commit**

```bash
git add app
git commit -m "feat: port dashboard with WIB reporting"
```

### Task 6: Halaman kasir dan keranjang

**Files:**
- Create: `app/(app)/kasir/KasirClient.tsx`
- Modify: `app/(app)/kasir/page.tsx`
- Test: `npm run build`; smoke visual

**Interfaces:**
- Consumes: `requireRole`, `getSupabase`, `rupiah`.
- Produces: katalog + keranjang; `readOnly` untuk admin; checkout ke `POST /api/checkout`.

- [ ] **Step 1: Implementasikan page (server)**

Ambil produk, tentukan `readOnly = role === "admin"`, render header + client.

- [ ] **Step 2: Implementasikan KasirClient**

State `cart`, `query`, `metode`, `bayar`, `pesan`, `submitting`, `last`. Batas qty = stok snapshot. Admin: kartu non-interaktif + notice, tanpa panel bayar. Kasir: keranjang, total, kembalian, tombol bayar.

- [ ] **Step 3: Verifikasi**

Run: `npm run build`
Expected: sukses.
Smoke: admin melihat notice "Mode lihat"; kasir melihat panel bayar.

- [ ] **Step 4: Commit**

```bash
git add app
git commit -m "feat: port cashier UI with admin read-only mode"
```

### Task 7: API checkout (kasir saja)

**Files:**
- Create: `app/api/checkout/route.ts`
- Test: `npm run build`; `curl` 401/403/400

**Interfaces:**
- Consumes: `getSession`, `parseCheckout`, `getSupabase`.

- [ ] **Step 1: Implementasikan route**

Cek Origin, sesi (401), role kasir (403), parse payload (400), panggil RPC `buat_transaksi` dengan `p_items` + `p_metode`, kembalikan `{ok, id}` atau 400.

- [ ] **Step 2: Verifikasi**

Run: `npm run build`
Expected: sukses.
Smoke tanpa cookie → 401; cookie admin → 403; cookie kasir + payload kosong → 400 (tanpa DB).

- [ ] **Step 3: Commit**

```bash
git add app
git commit -m "feat: add cashier-only checkout API"
```

### Task 8: Produk dan stok (admin)

**Files:**
- Create: `app/(app)/produk/actions.ts`, `app/(app)/produk/ConfirmSubmit.tsx`
- Modify: `app/(app)/produk/page.tsx`
- Test: `npm run build`; smoke guard

**Interfaces:**
- Consumes: `requireRole`, `getSupabase`.
- Produces: `tambahProduk(formData)`, `tambahStok(id, formData)`, `hapusProduk(id)`.

- [ ] **Step 1: Implementasikan page**

Daftar produk, ringkasan stok, form tambah, form tambah stok, tombol hapus dengan konfirmasi.

- [ ] **Step 2: Implementasikan Server Actions**

Setiap action memanggil `requireRole(["admin"])`. Validasi angka dan stok > 0. Flash lewat query param `pesan`/`jenis`.

- [ ] **Step 3: Verifikasi**

Run: `npm run build`
Expected: sukses.
Smoke: kasir membuka `/produk` → redirect `/kasir`.

- [ ] **Step 4: Commit**

```bash
git add app
git commit -m "feat: port product and stock management for admin"
```

### Task 9: Riwayat transaksi

**Files:**
- Modify: `app/(app)/riwayat/page.tsx`
- Test: `npm run build`; smoke query

**Interfaces:**
- Consumes: `requireRole`, `getSupabase`, `awalHariWIB`, `formatTanggalWIB`.

- [ ] **Step 1: Implementasikan query**

Admin: 100 transaksi terbaru. Kasir: transaksi sejak `awalHariWIB()` (hari ini), limit 100.

- [ ] **Step 2: Render UI**

Tabel referensi, waktu, barang, metode, total; empty state.

- [ ] **Step 3: Verifikasi**

Run: `npm run build`
Expected: sukses.

- [ ] **Step 4: Commit**

```bash
git add app
git commit -m "feat: add role-scoped transaction history"
```

### Task 10: Dokumentasi deploy dan verifikasi akhir

**Files:**
- Create: `docs/deploy-netlify.md`
- Modify: `README.md`
- Test: `npm test && npm run build`

- [ ] **Step 1: Tulis panduan deploy dan README**

Jelaskan env Netlify, langkah deploy, rotasi password, dan uji manual yang memutasi data.

- [ ] **Step 2: Verifikasi akhir**

Run: `npm test && npm run build`
Expected: semua test lulus, build sukses.

- [ ] **Step 3: Commit**

```bash
git add README.md docs
git commit -m "docs: add Next.js and Netlify deployment guide"
```

## Self-Review

- Spec coverage: dashboard, kasir, produk, riwayat, auth env dua peran, admin read-only, riwayat kasir, Netlify, WIB.
- Interface consistency: `Role`, `Session`, `createSession`, `verifySession`, `getSession`, `requireRole`, `parseCheckout` dipakai konsisten di task 2–9.
- Review Focus tercakup: token (Task 2/3), admin checkout (Task 7), kasir route (Task 3/8), payload (Task 2/7), batas WIB (Task 2/5/9).
