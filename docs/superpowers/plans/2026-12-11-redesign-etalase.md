# Redesign "Etalase" + Konsolidasi CSS — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti tiga lapis CSS menjadi satu sistem dan menerapkan arah visual "Etalase" (permukaan berjenjang, katalog label etalase, struk sebagai signature moment) tanpa mengubah alur bisnis.

**Architecture:** Satu file CSS tunggal `app/styles/app.css` dengan urutan baku (token → base → layout → surface → komponen → state → responsive). Komponen React hanya diubah markup/kelasnya; logika di `lib/pos/*` tidak disentuh. Dua helper murni baru (`monogram`) diuji dengan vitest, dan kebersihan CSS dijaga oleh tes berbasis file.

**Tech Stack:** Next.js 16 (App Router), React 19, CSS murni, vitest 5, Playwright (verifikasi visual).

**Spec:** `docs/superpowers/specs/2026-12-11-redesign-etalase-design.md`

## Global Constraints

- Tidak ada dependency runtime baru. Tidak ada GSAP, Lenis, Three.js, framer-motion, atau UI kit.
- Tidak ada `!important` baru di `app/styles/app.css`. Satu pun tidak boleh ada.
- Token warna/radius/spacing berasal dari `DESIGN.md`. Jangan mengarang warna baru.
- Semua nominal uang wajib `font-variant-numeric: tabular-nums`.
- Target sentuh ≥ 44px pada viewport ≤ 620px; kontras teks ≥ 4.5:1.
- `prefers-reduced-motion: reduce` harus menghasilkan tampilan utuh tanpa animasi.
- Copy antarmuka Bahasa Indonesia. Copy error tidak boleh menyebut nama vendor (Supabase).
- Tidak mengubah alur, IA, label fungsional, skema database, RPC, atau `lib/pos/*` (kecuali helper `monogram` baru).
- `npm test` dan `npm run build` wajib lulus di akhir setiap task.
- Foto produk **tidak** disambungkan di pekerjaan ini (spec §7.2.1).
- Verifikasi alur bayar/antrean/struk menunggu schema WITA diperbaiki; jangan mengklaim alur terverifikasi sebelum itu.

## Review Focus

1. **Nama varian dengan simbol.** "Cokelat + Keju", "Double Layer Cokelat + Keju", "Es Teh" harus menghasilkan monogram 2 huruf yang masuk akal, bukan tanda baca atau kosong.
2. **Nama varian panjang di kartu sempit (390px).** Tidak boleh overflow horizontal atau terpotong tanpa elipsis.
3. **Katalog kosong / semua varian nonaktif.** Grid kosong harus memakai empty state, bukan area kosong tanpa penjelasan.
4. **Keranjang panjang (10+ baris).** Ringkasan pesanan tetap bisa digulir dan total tetap terbaca.
5. **Pengguna reduced-motion.** Struk harus langsung tampil utuh, bukan transparan/terpotong karena animasi dimatikan di tengah fase.

---

### Task 1: Konsolidasi CSS (Fase 0a, nol perubahan visual)

**Files:**
- Create: `app/styles/app.css`
- Create: `tests/css-sistem.test.ts`
- Modify: `app/globals.css`
- Delete: `app/styles/style.css`, `app/styles/theme.css`

**Interfaces:**
- Consumes: tidak ada.
- Produces: `app/styles/app.css` sebagai satu-satunya stylesheet; `app/globals.css` hanya berisi satu `@import`.

- [ ] **Step 1: Ambil baseline screenshot (sebelum ada perubahan)**

Dari kondisi `main` yang bersih, jalankan `npm run dev`, lalu ambil screenshot `/login` pada 1440/860/390 px dan simpan ke `/tmp/opencode/baseline/login-<width>.png`. Untuk `/` dan `/kasir`, ambil hanya bila database bisa diakses; kalau tidak, catat sebagai tidak tersedia (jangan dikarang).

- [ ] **Step 2: Tulis tes kebersihan CSS yang gagal**

Buat `tests/css-sistem.test.ts` yang membaca file dan menegakkan aturan struktural:

```ts
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const BACA = (p: string) => readFileSync(p, "utf8");

function blokPerKonteks(css: string) {
  const hasil: { konteks: string; selector: string }[] = [];
  const bersih = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const tumpukan: string[] = [];
  let buffer = "";
  for (const ch of bersih) {
    if (ch === "{") {
      const kepala = buffer.trim().replace(/\s+/g, " ");
      buffer = "";
      if (kepala.startsWith("@")) {
        tumpukan.push(kepala);
        continue;
      }
      hasil.push({ konteks: tumpukan.join(" > ") || "root", selector: kepala });
      tumpukan.push(":blok");
      continue;
    }
    if (ch === "}") {
      buffer = "";
      tumpukan.pop();
      continue;
    }
    buffer += ch;
  }
  return hasil;
}

describe("sistem CSS", () => {
  it("hanya ada satu stylesheet dan globals mengimpornya", () => {
    expect(existsSync("app/styles/style.css")).toBe(false);
    expect(existsSync("app/styles/theme.css")).toBe(false);
    expect(existsSync("app/styles/app.css")).toBe(true);
    expect(BACA("app/globals.css")).toMatch(/^@import "\.\/styles\/app\.css";\s*$/);
  });

  it("tidak ada selector ganda dalam konteks media yang sama", () => {
    const blok = blokPerKonteks(BACA("app/styles/app.css"));
    const terlihat = new Set<string>();
    const ganda: string[] = [];
    for (const { konteks, selector } of blok) {
      for (const s of selector.split(",").map((x) => x.trim())) {
        const kunci = `${konteks}::${s}`;
        if (terlihat.has(kunci)) ganda.push(kunci);
        terlihat.add(kunci);
      }
    }
    expect(ganda).toEqual([]);
  });

  it("tidak memakai !important", () => {
    expect(BACA("app/styles/app.css")).not.toContain("!important");
  });
});
```

- [ ] **Step 3: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run tests/css-sistem.test.ts`
Expected: FAIL — `app/styles/app.css` belum ada.

- [ ] **Step 4: Tulis `app/styles/app.css` sebagai gabungan dedupe**

Untuk setiap selector di `style.css` + `theme.css`, ambil deklarasi efektif terakhir (yang menang saat ini) dan tulis **sekali**, dalam urutan bagian: token → reset/base → layout → surface → komponen → state → responsive → reduced-motion. Jangan mengubah nilai apa pun. Ganti `app/globals.css` menjadi satu baris `@import "./styles/app.css";`, lalu hapus `style.css` dan `theme.css`.

- [ ] **Step 5: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS, dan `tests/css-sistem.test.ts` hijau.

- [ ] **Step 6: Verifikasi visual tidak berubah**

Buka `/login` di 1440/860/390 px dan simpan screenshot ke `/tmp/opencode/setelah/login-<width>.png`. Bandingkan dengan `/tmp/opencode/baseline/`. Expected: tidak ada perbedaan yang terlihat. Kalau ada, perbaiki `app.css` — bukan baseline-nya.

- [ ] **Step 7: Commit**

```bash
git add app/styles app/globals.css tests/css-sistem.test.ts
git commit -m "refactor(css): satukan style.css dan theme.css jadi satu sistem"
```

---

### Task 2: Token, tipografi, dan Manrope

**Files:**
- Modify: `app/styles/app.css` (bagian token + base)
- Modify: `app/layout.tsx`
- Test: `tests/css-sistem.test.ts`

**Interfaces:**
- Consumes: `app/styles/app.css` dari Task 1.
- Produces: token `--focus`, `--focus-terang`, skala tipografi; font Manrope dihapus.

- [ ] **Step 1: Perluas tes**

Tambahkan ke `tests/css-sistem.test.ts`:

```ts
it("memakai token fokus dan tidak memuat Manrope di layout", () => {
  const css = BACA("app/styles/app.css");
  expect(css).toContain("--focus:");
  expect(css).toContain("--focus-terang:");
  expect(BACA("app/layout.tsx")).not.toContain("Manrope");
  expect(css).not.toContain("--font-manrope");
});
```

- [ ] **Step 2: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run tests/css-sistem.test.ts`
Expected: FAIL — token fokus belum ada / Manrope masih diimpor.

- [ ] **Step 3: Terapkan token dan tipografi**

Di `:root` tambahkan `--focus` (gelap, kontras di atas kanvas/panel) dan `--focus-terang` (untuk sidebar gelap dan permukaan terakota). Hapus `Manrope` dari `app/layout.tsx` beserta pemakaian `var(--font-manrope)` di CSS, ganti ke `var(--font-dm-sans)` untuk label kecil dan `var(--font-fraunces)` untuk nominal. Pastikan semua kelas nominal memakai `font-variant-numeric: tabular-nums`.

- [ ] **Step 4: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/styles/app.css app/layout.tsx tests/css-sistem.test.ts
git commit -m "feat(ui): tegakkan token fokus dan tipografi dua font"
```

---

### Task 3: Tiga tingkat permukaan

**Files:**
- Modify: `app/styles/app.css` (bagian surface + kartu)

**Interfaces:**
- Consumes: token dari Task 2.
- Produces: kelas `.panel` dan `.panggung` yang dipakai task berikutnya.

- [ ] **Step 1: Tulis tes struktural**

Tambahkan ke `tests/css-sistem.test.ts`:

```ts
it("mendefinisikan tiga tingkat permukaan", () => {
  const css = BACA("app/styles/app.css");
  expect(css).toMatch(/\.panel\s*[,{]/);
  expect(css).toMatch(/\.panggung\s*[,{]/);
  expect(css).not.toMatch(/\.card[^{]*\{[^}]*box-shadow/);
});
```

- [ ] **Step 2: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run tests/css-sistem.test.ts`
Expected: FAIL — `.panel`/`.panggung` belum ada.

- [ ] **Step 3: Terapkan permukaan**

Definisikan tiga tingkat sesuai spec §7.2: kanvas memakai `--canvas` + tekstur titik; `.panel` memakai `--surface`, border 1px `--line`, radius 11px, **tanpa** shadow; `.panggung` boleh kontras penuh, radius berbeda, dan warna pekat. Hapus shadow dari kartu biasa; sisakan shadow hanya pada panggung dan modal.

- [ ] **Step 4: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/styles/app.css tests/css-sistem.test.ts
git commit -m "feat(ui): tiga tingkat permukaan kanvas, panel, panggung"
```

---

### Task 4: Katalog — label etalase + pita counter

**Files:**
- Create: `lib/ui/monogram.ts`
- Create: `tests/monogram.test.ts`
- Modify: `app/(app)/kasir/Katalog.tsx`
- Modify: `app/styles/app.css` (komponen katalog)

**Interfaces:**
- Consumes: `.panel`, `.panggung` dari Task 3.
- Produces: `export function monogram(nama: string): string` — selalu 2 karakter A–Z, uppercase.

- [ ] **Step 1: Tulis tes monogram yang gagal**

```ts
import { describe, expect, it } from "vitest";
import { monogram } from "@/lib/ui/monogram";

describe("monogram", () => {
  it("mengambil inisial dua kata pertama", () => {
    expect(monogram("Cokelat + Keju")).toBe("CK");
    expect(monogram("Es Teh")).toBe("ET");
  });
  it("mengabaikan simbol dan kata sambung", () => {
    expect(monogram("Double Layer Cokelat + Keju")).toBe("DL");
  });
  it("memakai dua huruf pertama untuk satu kata", () => {
    expect(monogram("Original")).toBe("OR");
    expect(monogram("Tiramisu")).toBe("TI");
  });
  it("tetap aman untuk nama kosong", () => {
    expect(monogram("")).toBe("??");
    expect(monogram("+")).toBe("??");
  });
  it("selalu dua huruf kapital", () => {
    for (const nama of ["es teh", "Pisang Pasir", "risol mayo"]) {
      expect(monogram(nama)).toMatch(/^[A-Z]{2}$/);
    }
  });
});
```

- [ ] **Step 2: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run tests/monogram.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 3: Implementasikan `lib/ui/monogram.ts`**

`export function monogram(nama: string): string` — buang karakter non-huruf, pecah jadi kata, ambil huruf pertama dua kata pertama; kalau hanya satu kata ambil dua huruf pertamanya; kalau kosong kembalikan `"??"`; uppercase.

- [ ] **Step 4: Jalankan tes untuk memastikan lulus**

Run: `npx vitest run tests/monogram.test.ts`
Expected: PASS.

- [ ] **Step 5: Ubah kartu katalog**

Di `Katalog.tsx`, ganti `<span className="product-photo product-photo-kosong">Gambar menyusul</span>` menjadi blok monogram memakai `monogram(item.nama)`, `aria-hidden="true"` (nama sudah ada di teks). Tambahkan kelas `is-habis` dan `is-selected` sesuai spec. Kategori menjadi pita counter (bukan grup pill) — pertahankan `pindahKategori` dan `aria` yang sudah ada.

- [ ] **Step 6: Tambahkan empty state katalog**

Kalau `kategori?.varian.length === 0`, render empty state: mark + "Belum ada varian aktif" + satu kalimat. Jangan render grid kosong.

- [ ] **Step 7: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 8: Verifikasi visual 390px**

Buka `/kasir` (perlu login kasir). Cek: tidak ada overflow horizontal, nama panjang ter-truncate dengan elipsis, monogram benar untuk "Cokelat + Keju". Simpan screenshot ke `/tmp/opencode/kasir-390.png`.

- [ ] **Step 9: Commit**

```bash
git add lib/ui/monogram.ts tests/monogram.test.ts "app/(app)/kasir/Katalog.tsx" app/styles/app.css
git commit -m "feat(kasir): katalog label etalase dengan monogram dan pita counter"
```

---

### Task 5: Ringkasan pesanan bergaya struk

**Files:**
- Modify: `app/(app)/kasir/Keranjang.tsx`
- Modify: `app/(app)/kasir/Katalog.tsx` (hanya kelas tombol "Tambah")
- Modify: `app/styles/app.css` (komponen ringkasan)

**Interfaces:**
- Consumes: `.panel` dari Task 3.
- Produces: kelas `.nota`, `.nota-baris`, `.nota-total` untuk Task 7; kelas `.btn-primary`/`.btn-secondary` yang dipakai bergantian sesuai isi keranjang.

- [ ] **Step 1: Terapkan bahasa struk**

Ganti header ringkasan menjadi header bergaris putus-putus, baris item rata kiri/kanan dengan `tabular-nums`, total sebagai satu-satunya angka Fraunces besar. **Jangan** menambahkan `position: sticky`.

- [ ] **Step 2: Terapkan Satu Aksen kontekstual**

Saat keranjang kosong: tombol "Tambah ke keranjang" memakai `btn-primary` dan "Simpan transaksi" disabled. Saat keranjang berisi item: "Simpan transaksi" memakai `btn-primary` dan "Tambah ke keranjang" turun ke `btn-secondary`. Gunakan state keranjang yang sudah ada; jangan menambah logika baru. Tombol "Bayar" di baris antrean tetap `btn-secondary`.

- [ ] **Step 3: Verifikasi keranjang panjang**

Dengan 10+ item, pastikan panel bisa digulir dan total tetap terlihat di dalam panel (bukan terdorong keluar). Simpan screenshot.

- [ ] **Step 4: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "app/(app)/kasir/Keranjang.tsx" "app/(app)/kasir/Katalog.tsx" app/styles/app.css
git commit -m "feat(kasir): ringkasan pesanan memakai bahasa struk"
```

---

### Task 6: Antrean sebagai baris berel

**Files:**
- Modify: `app/(app)/kasir/Antrean.tsx`
- Modify: `app/styles/app.css` (komponen antrean)

**Interfaces:**
- Consumes: `.panel`, `.panggung` dari Task 3.
- Produces: `.antrean-baris`, `.antrean-nomor` untuk Task 7.

- [ ] **Step 1: Terapkan baris berel**

Ganti kartu per pesanan menjadi baris dengan rel kiri berisi nomor besar (Fraunces, `tabular-nums`), pemisah garis tunggal, aksi (Bayar/Selesai/Batal) di kanan. Pertahankan semua handler dan `aria` yang ada.

- [ ] **Step 2: Verifikasi target sentuh**

Pada 390px, semua tombol aksi ≥ 44px. Simpan screenshot `/tmp/opencode/antrean-390.png`.

- [ ] **Step 3: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add "app/(app)/kasir/Antrean.tsx" app/styles/app.css
git commit -m "feat(kasir): antrean jadi baris berel dengan nomor sebagai jangkar"
```

---

### Task 7: Struk sebagai signature moment

**Files:**
- Modify: `app/(app)/kasir/Struk.tsx`
- Modify: `app/styles/app.css` (komponen struk + keyframes)

**Interfaces:**
- Consumes: `.nota*` dari Task 5, `.antrean-nomor` dari Task 6.
- Produces: kelas `.struk-masuk` (animasi) dengan fallback instan.

- [ ] **Step 1: Terapkan animasi masuk**

Tambahkan animasi `struk-masuk`: 0–240 ms kertas masuk (translate 12px + opacity), 240–320 ms garis/angka muncul. Total < 320 ms. Pakai satu `@keyframes`.

- [ ] **Step 2: Hormati reduced motion**

Tambahkan di blok `@media (prefers-reduced-motion: reduce)`:

```css
.struk-masuk { animation: none; opacity: 1; transform: none; }
```

- [ ] **Step 3: Verifikasi di browser**

Buka struk pada pembayaran berhasil (atau paksa modal terbuka secara lokal). Cek: animasi selesai < 320 ms; dengan emulasi reduced-motion, struk langsung utuh dan tidak transparan. Simpan screenshot.

- [ ] **Step 4: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "app/(app)/kasir/Struk.tsx" app/styles/app.css
git commit -m "feat(struk): animasi masuk sebagai signature moment"
```

---

### Task 8: Dashboard — papan angka

**Files:**
- Modify: `app/(app)/page.tsx`
- Modify: `app/styles/app.css` (komponen dashboard)

**Interfaces:**
- Consumes: `.panggung` dari Task 3.
- Produces: `.papan-angka`, `.papan-sel` untuk markup dashboard.

- [ ] **Step 1: Ganti grid kartu statistik**

Empat kartu statistik menjadi satu papan angka: satu panel lebar, empat angka dipisah garis vertikal, satu angka utama (omzet hari ini) paling besar. Pertahankan struktur data `ambilRingkasan` dan semua tautan.

- [ ] **Step 2: Samakan grafik dan terlaris**

Grafik 7 hari dan 5 terlaris memakai garis serta `tabular-nums` yang sama dengan struk. Hapus border kartu ganda; cukup satu panel.

- [ ] **Step 3: Verifikasi visual**

Buka `/` sebagai admin di 1440/860/390 px. Cek tidak ada overflow, angka tetap tabular. Simpan screenshot.

- [ ] **Step 4: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "app/(app)/page.tsx" app/styles/app.css
git commit -m "feat(dashboard): papan angka menggantikan grid kartu statistik"
```

---

### Task 9: Login dan halaman error

**Files:**
- Modify: `app/login/page.tsx`
- Modify: `app/error.tsx`
- Modify: `app/global-error.tsx`
- Modify: `app/styles/app.css` (komponen login + error)

**Interfaces:**
- Consumes: `.panel` dari Task 3.
- Produces: tidak ada.

- [ ] **Step 1: Hapus inline style login**

Ganti semua `style={{ ... }}` di `app/login/page.tsx` dengan kelas di `app/styles/app.css`. Panel papan nama memakai `.panel` + satu aksi utama.

- [ ] **Step 2: Samakan halaman error**

`app/error.tsx` dan `app/global-error.tsx` memakai panel yang sama. Pakai copy ini persis:

- Judul: `Data belum bisa dimuat`
- Isi: `Sambungan ke server sedang bermasalah. Tunggu sebentar lalu coba lagi. Kalau masih gagal, hubungi admin.`
- Tombol: `Coba lagi`

**Tidak** menyebut "Supabase", "database", atau istilah internal lain. Ganti teks yang sekarang ada di `global-error.tsx`.

- [ ] **Step 3: Verifikasi kontras dan fokus**

Cek kontras teks ≥ 4.5:1 dan fokus terlihat pada tombol "Coba lagi" dan toggle password.

- [ ] **Step 4: Jalankan tes dan build**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/login/page.tsx app/error.tsx app/global-error.tsx app/styles/app.css
git commit -m "feat(ui): samakan login dan halaman error dengan sistem baru"
```

---

### Task 10: Craft pass + hardening + audit

**Files:**
- Modify: `app/styles/app.css`
- Modify: `app/(app)/kasir/*.tsx` (hanya kelas/atribut state bila perlu)

**Interfaces:**
- Consumes: seluruh sistem dari Task 1–9.
- Produces: tidak ada.

- [ ] **Step 1: Audit state**

Pastikan setiap tombol punya `:hover`, `:focus-visible`, `:disabled`, dan `:active`. Setiap empty state memakai pola mark + judul + satu kalimat + satu aksi.

- [ ] **Step 2: Audit aksesibilitas**

Cek: outline fokus 2px terlihat di kanvas, panel, sidebar gelap, dan permukaan terakota; target sentuh ≥ 44px di ≤ 620px; tidak ada `outline: none` tanpa pengganti.

- [ ] **Step 3: Audit performa**

Build produksi lokal (`npm run build && npm start`), ukur LCP/CLS dengan throttling di Playwright. Target: first view < 3 MB, LCP < 1.5 s. Catat angka nyata, jangan mengira-ngira.

- [ ] **Step 4: Audit anti-pattern**

Periksa `DESIGN.md` §Don't: tidak ada putih murni sebagai latar halaman, tidak ada dua terakota bersamaan, tidak ada shadow lebih tegas dari border, tidak ada Fraunces di body/tabel/tombol.

- [ ] **Step 5: Jalankan verifikasi penuh**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 6: Catat item terbuka**

Tulis di ringkasan commit: audit alur bayar/antrean/struk **belum** terverifikasi sampai schema WITA diperbaiki.

- [ ] **Step 7: Commit**

```bash
git add app/styles/app.css "app/(app)/kasir"
git commit -m "chore(ui): craft pass, hardening, dan catatan audit terbuka"
```
