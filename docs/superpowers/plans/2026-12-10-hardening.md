# Pembersihan Repo + Hardening POS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membersihkan repo dari sisa Flask/artefak audit dan menutup temuan keamanan, performa, SEO, serta aksesibilitas yang berlaku untuk POS Next.js.

**Architecture:** Header statis dipusatkan di `next.config.ts` lewat modul murni `lib/headers.ts`; CSP ber-nonce dipasang di `proxy.ts` karena Next hanya menyuntikkan nonce dari header request. Font di-self-host dengan `next/font/google`, gambar raster lewat `next/image`, halaman privat `noindex`, dan CSS mati dihapus berdasarkan pemakaian statis.

**Tech Stack:** Next.js 16.5 (App Router, proxy), React 19, TypeScript, Vitest, Supabase, Netlify.

**Spec:** `docs/superpowers/specs/2026-12-10-hardening-design.md`

## Global Constraints

- Tanpa dependency runtime baru; `sharp` sudah ada. Tanpa `@playwright/test`.
- Jangan mengubah logika POS, skema database, RPC, atau aturan peran.
- Header keamanan: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`.
- HSTS `max-age=63072000; includeSubDomains` hanya saat production.
- CSP: `script-src 'self' 'nonce-<nonce>' 'strict-dynamic'`; `style-src 'self' 'unsafe-inline'`; `default-src 'self'`; `img-src 'self' blob: data:`; `font-src 'self'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; `upgrade-insecure-requests`. Dev menambah `'unsafe-eval'`.
- Bahasa Indonesia untuk semua teks UI; Rupiah; WIB.
- Setiap task berakhir dengan `npm test` hijau dan commit terpisah.

## Review Focus

1. CSP memblokir script Next sendiri sehingga halaman tampil tanpa hidrasi (login tidak merespons, keranjang mati) — diuji dengan klik nyata di E2E.
2. Font self-host mengubah metrik/warna teks atau kehilangan glyph (angka Rupiah, tanda `·`) — diuji dengan screenshot dan lebar teks.
3. Proxy menambah CSP ke respons redirect/API sehingga request sah gagal — diuji dengan `curl` dan E2E.
4. Penghapusan file Flask memutus build atau aset (CSS/gambar) — diuji `npm run build` dan cek 200 pada `/gambar/*`.
5. Header cache/keamanan hilang di Netlify karena hanya di `next.config` — diuji dengan menulis keduanya dan memeriksa `netlify.toml`.

---

### Task 1: Bersihkan sisa Flask dan artefak audit

**Files:**
- Delete: `app.py`, `run.py`, `demo.py`, `schema.sql`, `requirements.txt`, `templates/`, `static/`, `__pycache__/`, `.venv/`
- Delete (untracked): `assess-*.png`, `.playwright-mcp/`
- Modify: `README.md`, `docs/deploy-netlify.md`

**Interfaces:**
- Produces: repo tanpa file Flask; dokumen tidak lagi menyebut Flask "sengaja disimpan".

- [ ] **Step 1: Pastikan tidak ada referensi kode**

Run: `grep -rn "static/\|app\.py\|templates/" app lib scripts tests proxy.ts next.config.ts | grep -v node_modules`
Expected: tidak ada hasil.

- [ ] **Step 2: Hapus file**

```bash
git rm -r app.py run.py demo.py schema.sql requirements.txt templates static
rm -rf __pycache__ .venv .playwright-mcp
rm -f assess-*.png
```

- [ ] **Step 3: Perbarui dokumentasi**

`README.md`: hapus kalimat "Aplikasi Flask lama tetap ada…", perbarui tabel peran (admin: dashboard + kasir read-only; kasir: transaksi + antrean), dan struktur folder (tanpa `produk/`, `riwayat/`).
`docs/deploy-netlify.md`: ganti paragraf pembuka menjadi "Aplikasi Next.js di root repo; tidak ada aplikasi Flask."; ganti prasyarat `schema.sql` menjadi `supabase/migrations/2026-12-10-mvp-schema.sql`.

- [ ] **Step 4: Verifikasi build dan test**

Run: `npm test && npm run build`
Expected: 106 test pass, build sukses, tidak ada error modul hilang.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove legacy Flask app and audit artifacts"
```

---

### Task 2: Modul header keamanan murni

**Files:**
- Create: `lib/headers.ts`
- Test: `tests/headers.test.ts`
- Modify: `next.config.ts`

**Interfaces:**
- Produces:
  ```ts
  export function bangunCsp(nonce: string | null, isDev: boolean): string;
  export function headerKeamanan(isProd: boolean): { key: string; value: string }[];
  export function cacheAsetGambar(): { key: string; value: string };
  export function perluRedirectHttps(input: {
    isProd: boolean;
    protokol: string | null;
  }): boolean;
  ```

- [ ] **Step 1: Tulis test yang gagal**

`tests/headers.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  bangunCsp,
  cacheAsetGambar,
  headerKeamanan,
  perluRedirectHttps,
} from "@/lib/headers";

describe("bangunCsp", () => {
  it("memakai nonce dan strict-dynamic untuk script", () => {
    const csp = bangunCsp("abc123", false);
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("menambah unsafe-eval hanya di dev", () => {
    expect(bangunCsp("n", true)).toContain("'unsafe-eval'");
  });
});

describe("headerKeamanan", () => {
  it("mengirim HSTS hanya di production", () => {
    const prod = headerKeamanan(true).map((h) => h.key);
    const dev = headerKeamanan(false).map((h) => h.key);
    expect(prod).toContain("Strict-Transport-Security");
    expect(dev).not.toContain("Strict-Transport-Security");
  });

  it("memuat header wajib dengan nilai yang benar", () => {
    const map = Object.fromEntries(headerKeamanan(true).map((h) => [h.key, h.value]));
    expect(map["X-Frame-Options"]).toBe("DENY");
    expect(map["X-Content-Type-Options"]).toBe("nosniff");
    expect(map["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(map["Permissions-Policy"]).toContain("camera=()");
    expect(map["Permissions-Policy"]).toContain("geolocation=()");
  });
});

describe("cacheAsetGambar", () => {
  it("memakai cache satu hari yang boleh revalidasi", () => {
    expect(cacheAsetGambar().value).toContain("max-age=86400");
    expect(cacheAsetGambar().value).not.toContain("immutable");
  });
});

describe("perluRedirectHttps", () => {
  it("hanya true untuk http di production", () => {
    expect(perluRedirectHttps({ isProd: true, protokol: "http" })).toBe(true);
    expect(perluRedirectHttps({ isProd: true, protokol: "https" })).toBe(false);
    expect(perluRedirectHttps({ isProd: false, protokol: "http" })).toBe(false);
    expect(perluRedirectHttps({ isProd: true, protokol: null })).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npx vitest run tests/headers.test.ts`
Expected: FAIL — modul `@/lib/headers` belum ada.

- [ ] **Step 3: Implementasi `lib/headers.ts`**

Rakit CSP sebagai satu baris (spasi tunggal, tanpa newline). `headerKeamanan` mengembalikan array header statis (HSTS kondisional); `cacheAsetGambar` mengembalikan `{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }`.

- [ ] **Step 4: Pasang di `next.config.ts`**

`source: "/(.*)"` memakai `headerKeamanan(process.env.NODE_ENV === "production")`; tambah entri terpisah `source: "/gambar/(.*)"` dengan `cacheAsetGambar()`. Hapus entri CSP dari `next.config.ts` (dipindah ke proxy di Task 3).

- [ ] **Step 5: Verifikasi**

Run: `npx vitest run tests/headers.test.ts && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/headers.ts tests/headers.test.ts next.config.ts
git commit -m "feat(security): centralize security and cache headers"
```

---

### Task 3: CSP nonce + redirect HTTPS di proxy

**Files:**
- Modify: `proxy.ts`
- Modify: `app/layout.tsx`
- Modify: `next.config.ts` (hapus CSP lama bila masih ada)
- Test: `tests/headers.test.ts` (sudah mencakup helper)

**Interfaces:**
- Consumes: `bangunCsp`, `perluRedirectHttps` dari Task 2.
- Produces: setiap respons HTML membawa `Content-Security-Policy` dengan nonce yang sama dengan script di HTML.

- [ ] **Step 1: Tambah perilaku proxy**

Di `proxy.ts`, sebelum pemeriksaan sesi:
1. `const isProd = process.env.NODE_ENV === "production"`.
2. Bila `perluRedirectHttps({ isProd, protokol: request.headers.get("x-forwarded-proto") })` → `NextResponse.redirect(url https, 308)`.
3. `const nonce = crypto.randomUUID().replace(/-/g, "")`.
4. `const csp = bangunCsp(nonce, !isProd)`.
5. Untuk `decision.type === "allow"`: salin header request, set `x-nonce` dan `Content-Security-Policy` pada request headers, kembalikan `NextResponse.next({ request: { headers } })` lalu set header CSP pada respons.
6. Redirect/401/403 tidak perlu CSP.

Tambahkan `export const dynamic = "force-dynamic";` di `app/layout.tsx` agar `/_not-found` ikut dinamis dan menerima nonce.

- [ ] **Step 2: Verifikasi header dan nonce nyata**

```bash
npm run build && (npm start &) && sleep 5
curl -sI http://localhost:3000/login | grep -i content-security-policy
curl -s http://localhost:3000/login | grep -o "nonce=\"[^\"]*\"" | head -1
```

Expected: header CSP memuat `nonce-…`; nilai nonce di HTML sama dengan yang di header.

- [ ] **Step 3: E2E cepat**

Login admin di browser; pastikan tombol Masuk merespons (hidrasi jalan) dan tidak ada pelanggaran CSP di konsol.

- [ ] **Step 4: Commit**

```bash
git add proxy.ts app/layout.tsx next.config.ts
git commit -m "feat(security): add nonce-based CSP and HTTPS redirect"
```

---

### Task 4: Font self-host, gambar, favicon, dan aset Netlify

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/styles/style.css:1`, `app/styles/theme.css:1` (hapus `@import` Google Fonts)
- Modify: `app/styles/style.css` dan `app/styles/theme.css` (ganti nama font ke CSS var)
- Modify: `app/(app)/layout.tsx`, `app/login/page.tsx` (next/image, alt dekoratif)
- Create: `app/icon.svg`
- Modify: `netlify.toml`

**Interfaces:**
- Produces: `--font-dm-sans`, `--font-manrope`, `--font-fraunces` tersedia global; `icon.svg` 200; `netlify.toml` memuat header `/gambar/*` dan redirect file sensitif.

- [ ] **Step 1: Pasang `next/font/google`**

Di `app/layout.tsx`: impor `DM_Sans`, `Manrope`, `Fraunces`; buat instance dengan `subsets: ["latin"]`, `display: "swap"`, `variable` masing-masing; tempel ketiga `variable` pada `className` elemen `<html>`.

- [ ] **Step 2: Ganti referensi font di CSS**

Hapus dua baris `@import url('https://fonts.googleapis.com/...')`. Ganti setiap `'DM Sans'` → `var(--font-dm-sans)`, `'Manrope'` → `var(--font-manrope)`, `'Fraunces'` → `var(--font-fraunces)` (termasuk di dalam shorthand `font:`).

- [ ] **Step 3: Ganti gambar raster**

Di `app/(app)/layout.tsx` dan `app/login/page.tsx`: ganti `<img src="/gambar/…jpg" …>` menjadi `next/image` dengan `width`/`height` asli tampilan (40/32), `alt=""` untuk logo/avatar karena teks nama sudah ada. Biarkan `<img>` untuk `qris.svg`.

- [ ] **Step 4: Favicon**

Buat `app/icon.svg`: kotak membulat warna `#a95d42` dengan huruf "J" warna `#fffaf2`, `viewBox="0 0 64 64"`.

- [ ] **Step 5: `netlify.toml`**

Tambah:

```toml
[[headers]]
  for = "/gambar/*"
  [headers.values]
    Cache-Control = "public, max-age=86400, stale-while-revalidate=604800"

[[redirects]]
  from = "/.env*"
  to = "/404"
  status = 404
  force = true
```

Ulangi pola redirect 404 untuk `/.git/*`, `/wp-admin/*`, `/wp-login.php`, `/server-status`, `/*.DS_Store`.

- [ ] **Step 6: Verifikasi**

Run: `npm run build && (npm start &) && sleep 5`
- `curl -sI http://localhost:3000/gambar/img_53d30c2fd45c.jpg | grep -i cache-control` → memuat `max-age=86400`
- `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/icon.svg` → `200`
- `grep -rn "fonts.googleapis" app` → kosong
- E2E: teks memakai DM Sans/Manrope/Fraunces yang sama (cek `getComputedStyle(...).fontFamily`).

- [ ] **Step 7: Commit**

```bash
git add app/layout.tsx app/icon.svg app/styles/style.css app/styles/theme.css "app/(app)/layout.tsx" app/login/page.tsx netlify.toml
git commit -m "perf: self-host fonts and optimize images"
```

---

### Task 5: SEO privat, robots, dan security.txt

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/robots.ts`
- Create: `public/.well-known/security.txt`
- Modify: `docs/deploy-netlify.md`

**Interfaces:**
- Produces: `/robots.txt` → `Disallow: /`; `/.well-known/security.txt` berisi `Contact` dan `Expires`; HTML memuat `<meta name="robots" content="noindex, nofollow">`.

- [ ] **Step 1: Metadata root**

Di `app/layout.tsx` tambah `metadataBase` dari `process.env.SITE_URL` (fallback `http://localhost:3000`), `robots: { index: false, follow: false }`, `alternates: { canonical: "/" }`.

- [ ] **Step 2: `app/robots.ts`**

```ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
```

- [ ] **Step 3: `security.txt`**

```
Contact: mailto:admin@jajananfooddd.id
Expires: 2027-12-31T23:59:59.000Z
Preferred-Languages: id
Canonical: /.well-known/security.txt
```

Catat di `docs/deploy-netlify.md` bahwa `Contact` wajib diganti email asli dan `SITE_URL` wajib diset di Netlify.

- [ ] **Step 4: Verifikasi**

```bash
curl -s http://localhost:3000/robots.txt
curl -s http://localhost:3000/.well-known/security.txt
curl -s http://localhost:3000/login | grep -o '<meta name="robots"[^>]*>'
```

Expected: `Disallow: /`, isi security.txt, dan meta `noindex, nofollow`.

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx app/robots.ts public/.well-known/security.txt docs/deploy-netlify.md
git commit -m "feat(seo): keep private app out of search indexes"
```

---

### Task 6: Aksesibilitas

**Files:**
- Modify: `app/(app)/layout.tsx` (skip link, `<main id="konten">`)
- Modify: `app/styles/style.css` / `app/styles/theme.css` (skip link, kontras, target, font)
- Modify: komponen yang punya status dinamis (`app/(app)/kasir/Antrean.tsx` atau `KasirClient.tsx`)

**Interfaces:**
- Produces: skip link fokus-visible; tidak ada teks fungsional < 12px; target sentuh ≥ 44px di mobile; status antrean diumumkan (`role="status"` / `aria-live`).

- [ ] **Step 1: Ukur kontras dan ukuran**

E2E: ambil `color` + `backgroundColor` dari `.nav-item`, `.page-description`, `.seller-qty`, `.alert-error`, `.stat-note`, `.btn-primary`, dan hitung rasio. Catat pasangan < 4.5:1 dan elemen dengan tinggi < 44px pada 390px.

- [ ] **Step 2: Skip link + landmark**

Tambah `<a className="skip-link" href="#konten">Langsung ke konten</a>` sebagai anak pertama layout; `<main id="konten" tabIndex={-1}>`. CSS: tersembunyi (`position:absolute; left:-9999px`) dan tampil saat `:focus`.

- [ ] **Step 3: Perbaiki temuan terukur**

Perbaiki hanya pasangan kontras yang gagal, naikkan teks fungsional 10–11px ke 12px (`.seller-name`, `.nav-item` mobile, `.nav-label`), dan pastikan `.btn-sm`/`.nav-item` ≥ 44px di breakpoint mobile.

- [ ] **Step 4: Status message**

Panel antrean/struk yang berubah tanpa reload diberi `role="status"` dan `aria-live="polite"` pada kontainer yang menampilkan jumlah/antrean baru.

- [ ] **Step 5: Verifikasi**

E2E 320/390/1440: skip link terlihat saat Tab pertama; rasio kontras ≥ 4.5; tidak ada target < 44px; `document.documentElement.scrollWidth === innerWidth`.

- [ ] **Step 6: Commit**

```bash
git add app/\(app\) app/styles
git commit -m "fix(a11y): add skip link and meet contrast and target sizes"
```

---

### Task 7: Pangkas CSS warisan dan verifikasi akhir

**Files:**
- Modify: `app/styles/style.css`, `app/styles/theme.css`
- Modify: `README.md`, `docs/deploy-netlify.md`

**Interfaces:**
- Consumes: daftar kelas yang benar-benar dipakai di `app/**/*.tsx`.

- [ ] **Step 1: Deteksi selector mati**

Jalankan skrip Node sekali pakai: ekstrak setiap selector dari kedua CSS, cocokkan nama kelasnya dengan teks di `app/**/*.tsx`; hasilkan daftar selector yang **semua** kelasnya tidak muncul. Jangan hapus selector yang kelasnya muncul di `className` dinamis/string.

- [ ] **Step 2: Hapus selector mati**

Hapus hanya blok yang terdeteksi. Jangan menyentuh `:root`, reset, media query yang masih berisi selector hidup, atau kelas status (`is-live`, `active`).

- [ ] **Step 3: Verifikasi visual**

`npm run build`; E2E screenshot login, dashboard, kasir, dialog bayar pada 390 dan 1440; bandingkan dengan screenshot sebelum perubahan; tidak ada elemen yang kehilangan gaya.

- [ ] **Step 4: Verifikasi menyeluruh**

```bash
npm test
npm run build
(npm start &) && sleep 5
curl -sI http://localhost:3000/login
npm audit --omit=dev
```

Expected: 106+ test pass; CSP/HSTS/Permissions-Policy/cache tampil; `robots.txt`, `security.txt`, `icon.svg` 200; tidak ada error konsol di E2E; tidak ada overflow 320/390/1440; `npm audit --omit=dev` tanpa high/critical.

- [ ] **Step 5: Verifikasi cookie sesi**

Login lewat `curl -i -X POST http://localhost:3000/login -d "username=admin&password=…"` (atau ambil dari browser E2E) lalu periksa `Set-Cookie`: memuat `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, dan `Max-Age`.

- [ ] **Step 6: Catat metrik lab**

Ukur FCP, LCP, CLS via Performance API pada 390 dan 1440; tulis angka sebelum/sesudah di komentar PR/commit message (bukan file baru).

- [ ] **Step 7: Commit**

```bash
git add app/styles README.md docs/deploy-netlify.md
git commit -m "perf: drop unused legacy styles"
```
