# Desain: Pembersihan Repo + Hardening POS Jajanan Fooddd

**Tanggal:** 10 Desember 2026
**Status:** disetujui (opsi 2 penuh, sisa Flask dihapus, keputusan teknis didelegasikan ke builder)
**Konteks:** `main` sudah berisi POS Next.js 16 + Supabase. Repo masih bercampur sisa aplikasi Flask, screenshot audit, dan file sesi. Belum ada HSTS, CSP penuh, robots/security.txt, dan optimasi aset. Daftar temuan berasal dari audit keamanan/performa/A11y/SEO (70 butir).

## 1. Intent dan alasan

Menyiapkan repo ini untuk produksi: satu sumber kebenaran kode (Next.js saja), header keamanan yang lengkap, halaman privat tidak terindeks, aset teroptimasi, dan aksesibilitas dasar yang lolos audit. Tidak ada perubahan perilaku POS.

## 2. Goals

1. Repo bersih: tidak ada aplikasi Flask, screenshot audit, atau artefak sesi.
2. Header keamanan lengkap dan benar: HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP.
3. Cookie sesi terverifikasi HttpOnly/Secure/SameSite.
4. `robots.txt` menolak semua crawler; `security.txt` tersedia; halaman privat `noindex`.
5. Aset: gambar raster lewat `next/image`, cache header untuk `/gambar`, favicon ada (hilangkan 404).
6. A11y: skip link, alt dekoratif benar, kontras ≥ 4.5:1, target sentuh ≥ 44px, font ≥ 12px, status message ARIA.
7. CSS mati warisan Flask dipangkas tanpa mengubah tampilan.
8. Dokumentasi (README, deploy, PRD bila perlu) akurat dengan kondisi sekarang.

## 3. Non-goals

- Tidak mengubah alur POS, skema database, RPC, atau aturan peran.
- Tidak menambah dependency runtime. `sharp` sudah tersedia untuk `next/image`.
- Tidak menambah fitur baru (rate limit, 2FA, dsb.).
- Tidak mendesain ulang UI; hanya perbaikan aksesibilitas dan performa.
- Tidak mengklaim item audit yang tidak dapat diverifikasi lokal (field data CWV, hreflang, dsb.) — dicatat N/A.

## 4. Keputusan (dengan alasan)

**D1 — Hapus Flask.** `app.py`, `run.py`, `demo.py`, `schema.sql`, `requirements.txt`, `templates/`, `static/`, `__pycache__`, `.venv` dihapus. `static/css` dan `static/gambar` sudah disalin ke `app/styles` dan `public/gambar`; tidak ada kode Next yang mengimpornya (dicek). `docs/deploy-netlify.md`, `README.md`, dan spec lama diperbarui agar tidak merujuk Flask sebagai "sengaja disimpan".

**D2 — CSP nonce + `strict-dynamic` untuk script, `'unsafe-inline'` untuk style.**
Halaman sudah 100% dinamis (`force-dynamic` di `/`, `/kasir`, `/login`), jadi nonce aman. `style-src` tetap `'unsafe-inline'` karena aplikasi memakai atribut `style={{...}}` (login, layout, progress bar) yang tidak bisa diberi nonce per-atribut; memaksakan nonce akan merusak tampilan. Di dev tambahkan `'unsafe-eval'` (React) dan `'unsafe-inline'` untuk style. CSP dipasang di `proxy.ts` (bukan `next.config.ts`) karena Next hanya menyuntikkan nonce dari header request; `next.config.ts` tetap menangani header statis.

**D3 — HSTS hanya di production.** `Strict-Transport-Security: max-age=63072000; includeSubDomains` dikirim saat `NODE_ENV === "production"` agar dev lokal tidak terpengaruh. Catatan: `includeSubDomains` aman untuk domain Netlify yang seluruhnya HTTPS.

**D4 — Redirect HTTPS defensif di proxy.** Jika production dan `x-forwarded-proto === "http"`, redirect 308 ke URL https. Netlify "Force HTTPS" tetap diaktifkan dan didokumentasikan; kode hanya jaring pengaman.

**D5 — Halaman privat `noindex` + robots disallow-all.** Aplikasi internal, tidak untuk mesin pencari. `metadata.robots = { index: false, follow: false }` di root layout, `app/robots.ts` menghasilkan `Disallow: /`. Canonical self ditambahkan lewat `alternates`.
`security.txt` di `public/.well-known/security.txt` dengan `Expires` 2027-12-31 dan Contact placeholder yang wajib diganti pemilik (dicatat di README/deploy).

**D6 — `next/image` untuk raster, `<img>` untuk SVG.** Logo (20 KB) dan avatar (68 KB) adalah JPG yang tampil 32–40px; `next/image` memotong ukuran dan menyajikan WebP/AVIF. QRIS adalah SVG (sudah efisien) dan diganti manual, jadi tetap `<img>` dengan `width`/`height` eksplisit.

**D7 — Cache `/gambar` 1 hari.** `public, max-age=86400, stale-while-revalidate=604800`. Tidak `immutable` karena QRIS bisa diganti dengan nama file sama. `/_next/static` sudah immutable dari Next.

**D8 — Pangkas CSS mati berbasis pemakaian statis.** Ekstrak semua nama kelas dari `app/styles/*.css`, cari kemunculannya di `app/**/*.tsx`; hapus hanya selector yang seluruh kelasnya tidak dipakai. Verifikasi: `npm run build`, screenshot E2E 390/1440 sebelum-sesudah, dan cek tidak ada perubahan visual yang terlihat.

**D9 — A11y.** Tambah skip link "Langsung ke konten" (visible saat fokus) menuju `<main id="konten">`. `alt=""` untuk logo dan avatar karena teks nama sudah ada di sebelahnya. Kontras diukur dari computed style; hanya pasangan yang gagal 4.5:1 yang diubah. Target sentuh minimum 44px di mobile; font minimum 12px untuk teks fungsional.

**D10 — Sensitive file defence-in-depth.** `netlify.toml` menambah redirect 404 untuk `/.env*`, `/.git/*`, `*.DS_Store`, `/wp-admin/*`, `/wp-login.php`, `/server-status`. Netlify tidak menerbitkan file-file itu, tetapi audit dan permintaan langsung tetap tertutup.

**D11 — Favicon.** Tambah `app/icon.svg` (logo brand) supaya tidak ada lagi 404 `/favicon.ico`.

**D12 — Font di-self-host lewat `next/font/google`.** Ditemukan saat builder check: `app/styles/style.css:1` dan `theme.css:1` mengimpor Google Fonts eksternal (DM Sans, Manrope, Fraunces) — render-blocking pihak ketiga, dan pasti diblokir CSP same-origin. Ganti dengan `next/font/google` di `app/layout.tsx`, pakai `variable` + CSS var (`--font-dm-sans`, `--font-manrope`, `--font-fraunces`) agar tampilan identik. Ketiga keluarga adalah variable font → tidak perlu daftar weight. Keuntungan: nol request ke Google, preload otomatis, `font-display: swap` (tidak ada CLS). `font-src 'self'` jadi valid.

**D13 — Root layout `force-dynamic`.** Builder check membuktikan `next build` menghasilkan `/_not-found` statis; dengan `strict-dynamic` script 404 diblokir (nonce tidak ada di HTML statis). Menambahkan `export const dynamic = "force-dynamic"` di `app/layout.tsx` membuat `/_not-found` dinamis sehingga menerima nonce. Semua halaman aplikasi sudah dinamis, jadi tidak ada regresi caching.

**D14 — E2E bersifat verifikasi sekali jalan.** Repo tidak menambah `@playwright/test` (non-goal dependency). Verifikasi browser memakai Playwright MCP yang sudah ada; screenshot tidak di-commit. `npm test` tetap unit-only.

**D15 — Header untuk aset statis juga di `netlify.toml`.** `next.config.headers()` tidak dijamin berlaku untuk file `public/` di Netlify. Cache header `/gambar/*` ditulis di `next.config.ts` (untuk `npm start`) **dan** `netlify.toml` (untuk CDN). Header keamanan HTML tetap dari Next runtime; redirect file sensitif dari `netlify.toml`.

## 5. Bagian yang diserahkan ke builder

- Nilai `Permissions-Policy` final (`camera=(), microphone=(), geolocation=(), payment=(), usb=()`).
- Daftar selector CSS yang dihapus (mekanis dari pemakaian).
- Perbaikan kontras spesifik (setelah diukur).
- Struktur test baru: fungsi murni `bangunCsp(nonce, isDev)` + `headerKeamanan(isProd)` di `lib/headers.ts` agar dapat diuji tanpa server.

## 6. Verifikasi

1. `npm test` — unit test CSP/header + suite lama tetap hijau.
2. `npm run build` lalu `npm start` — `curl -I` memeriksa: CSP berisi nonce, HSTS (production), Permissions-Policy, X-Frame-Options, nosniff, Referrer-Policy; `robots.txt`, `security.txt`, `icon` 200.
3. Playwright 320/390/1440: login admin & kasir, dashboard, kasir, 404; tidak ada error konsol, tidak ada pelanggaran CSP, tidak ada overflow.
4. Metrik lab via Performance API (FCP, LCP, CLS) dicatat sebelum/sesudah; tidak diklaim sebagai field data.
5. `git status` bersih; `git log` menampilkan commit terpisah per area.

## 7. Item audit yang N/A (dicatat, bukan "diperbaiki")

| Item | Alasan |
|---|---|
| WordPress Admin, Server Status Page, Directory Listing | Tidak ada WordPress/status page; Netlify tidak menyajikan listing |
| hreflang | Satu bahasa (`id`) |
| Third-Party Scripts/Facades, SRI | Nol script eksternal; semua bundle same-origin |
| Mixed Content | Semua aset relative/same-origin |
| Vulnerable JS Libraries | Hanya Next/React/Supabase versi terkini; dicek `npm audit` |
| CORS Wildcard | Tidak ada header ACAO; API hanya POST same-origin |
| Field data CWV (LCP/CLS/TBT lapangan) | Butuh traffic nyata; lab metric dilaporkan terpisah |
| Preconnect/Preload font | Font di-self-host (`next/font`); tidak ada origin eksternal yang perlu di-preconnect |
