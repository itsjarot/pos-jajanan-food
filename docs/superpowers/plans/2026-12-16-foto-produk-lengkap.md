# Foto Produk Lengkap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Melengkapi foto kelima varian katalog yang masih tampil "Gambar menyusul" (26/26 varian punya foto).

**Architecture:** Foto produk adalah berkas statis di `public/gambar/produk/` yang dipetakan hardcoded lewat `lib/pos/gambar.ts` dengan kunci `kategori\0varian`. Lima foto WhatsApp berukuran potret dipotong ke 4:3 dan diperkecil ke 512×384 agar seragam dengan 21 foto yang sudah ada, lalu ditambahkan ke peta dan dikunci oleh test.

**Tech Stack:** Next.js (App Router), `next/image`, sharp (pemrosesan gambar sekali pakai), Vitest.

**Spec:** disetujui di percakapan (pendekatan A: crop 4:3 + 512×384), tanpa berkas spec terpisah.

## Global Constraints

- Semua foto produk: JPEG 512×384 piksel, rasio 4:3.
- Ukuran berkas target 50–120 KB (pembanding foto lama 54–105 KB).
- Nama berkas memakai slug varian, huruf kecil, tanda hubung: `pisang-pasir-taro.jpg`, dll.
- `gambarProduk()` tetap mengembalikan `null` untuk kombinasi yang tidak dipetakan.
- Jangan menyertakan perubahan lokal yang tidak terkait: `app/(app)/kasir/Pembayaran.tsx` dan `supabase/migrations/2026-12-11-wita.sql`.

## Review Focus

- Foto potret dipotong ke 4:3: bagian produk utama tidak boleh terpotong keluar frame.
- Varian yang tidak punya foto (kategori/varian asing) harus tetap `null`, bukan gambar salah.
- Nama varian harus persis sama dengan seed DB: `Cokelat + Keju` (pakai spasi + tanda plus), `Double Layer Cokelat + Keju`.
- Berkas hasil harus benar-benar ada di `public/` — test memeriksanya lewat `existsSync`.

---

### Task 1: Lima foto produk baru

**Files:**
- Create: `public/gambar/produk/pisang-pasir-taro.jpg`
- Create: `public/gambar/produk/pisang-pasir-cokelat-keju.jpg`
- Create: `public/gambar/produk/pisang-pasir-kappucino.jpg`
- Create: `public/gambar/produk/pisang-kembung-double-layer-cokelat-keju.jpg`
- Create: `public/gambar/produk/pisang-kembung-strawberry.jpg`
- Modify: `lib/pos/gambar.ts`
- Test: `tests/pos-gambar.test.ts`

**Interfaces:**
- Consumes: `gambarProduk(kategori: string, varian: string): string | null` (sudah ada).
- Produces: lima entri baru di peta `GAMBAR`; tidak ada perubahan tanda tangan fungsi.

**Sumber foto (WhatsApp Desktop, Windows):**
`C:\Users\JAROT\AppData\Local\Packages\5319275A.WhatsAppDesktop_cv1g1gvanyjgm\LocalState\sessions\5E395EC3DA434AEA958C4AA553BDE656F81B1042\transfers\2026-51\`
(di WSL: `/mnt/c/Users/JAROT/...`)

| Berkas sumber | Varian tujuan |
|---|---|
| `WhatsApp Image 2026-12-16 at 2.22.33 PM.jpeg` | Pisang Pasir / Taro |
| `WhatsApp Image 2026-12-16 at 2.22.33 PM (1).jpeg` | Pisang Pasir / Cokelat + Keju |
| `WhatsApp Image 2026-12-16 at 2.22.33 PM (2).jpeg` | Pisang Pasir / Kappucino |
| `WhatsApp Image 2026-12-16 at 2.26.31 PM.jpeg` | Pisang Kembung / Double Layer Cokelat + Keju |
| `WhatsApp Image 2026-12-16 at 2.26.31 PM (1).jpeg` | Pisang Kembung / Strawberry |

- [ ] **Step 1: Perbarui test lebih dulu**

Pindahkan lima baris ini dari daftar `null` ke `ADA_FOTO` di `tests/pos-gambar.test.ts`:

```ts
["Pisang Kembung", "Strawberry", "pisang-kembung-strawberry.jpg"],
["Pisang Kembung", "Double Layer Cokelat + Keju", "pisang-kembung-double-layer-cokelat-keju.jpg"],
["Pisang Pasir", "Cokelat + Keju", "pisang-pasir-cokelat-keju.jpg"],
["Pisang Pasir", "Kappucino", "pisang-pasir-kappucino.jpg"],
["Pisang Pasir", "Taro", "pisang-pasir-taro.jpg"],
```

Sisakan `expect(gambarProduk("Kategori Asing", "Varian Asing")).toBeNull()` di test null.

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npx vitest run tests/pos-gambar.test.ts`
Expected: FAIL — `gambarProduk(...)` masih `null` untuk lima varian itu.

- [ ] **Step 3: Potong & perkecil lima foto**

Skrip sekali pakai (sharp): crop ke rasio 4:3 dengan strategi attention, resize 512×384, mozjpeg kualitas 82, tulis ke `public/gambar/produk/`. Periksa hasil secara visual; kalau crop memotong produk, geser jendela crop manual untuk foto itu lalu ulangi.

- [ ] **Step 4: Verifikasi ukuran & rasio**

Run: `identify -format '%f %wx%h %b\n' public/gambar/produk/*.jpg`
Expected: 26 berkas, semuanya `512x384`, tiap berkas < 120 KB.

- [ ] **Step 5: Tambah lima entri ke peta**

Di `lib/pos/gambar.ts`, tambahkan di bawah kelompok kategorinya:

```ts
"Pisang Kembung\u0000Strawberry": "/gambar/produk/pisang-kembung-strawberry.jpg",
"Pisang Kembung\u0000Double Layer Cokelat + Keju":
  "/gambar/produk/pisang-kembung-double-layer-cokelat-keju.jpg",

"Pisang Pasir\u0000Cokelat + Keju": "/gambar/produk/pisang-pasir-cokelat-keju.jpg",
"Pisang Pasir\u0000Kappucino": "/gambar/produk/pisang-pasir-kappucino.jpg",
"Pisang Pasir\u0000Taro": "/gambar/produk/pisang-pasir-taro.jpg",
```

- [ ] **Step 6: Jalankan seluruh verifikasi**

Run: `npm run verify`
Expected: seluruh test Vitest lolos dan `next build` sukses.

- [ ] **Step 7: Commit & push**

```bash
git add public/gambar/produk/pisang-pasir-*.jpg \
        public/gambar/produk/pisang-kembung-strawberry.jpg \
        public/gambar/produk/pisang-kembung-double-layer-cokelat-keju.jpg \
        lib/pos/gambar.ts tests/pos-gambar.test.ts \
        docs/superpowers/plans/2026-12-16-foto-produk-lengkap.md
git commit -m "feat(kasir): lengkapi foto lima varian katalog"
git push origin main
```

- [ ] **Step 8: Verifikasi setelah deploy**

Tunggu build Netlify selesai, lalu cek tiap berkas baru:

```bash
for f in pisang-pasir-taro pisang-pasir-cokelat-keju pisang-pasir-kappucino \
         pisang-kembung-double-layer-cokelat-keju pisang-kembung-strawberry; do
  curl -s -o /dev/null -w "%{http_code} /gambar/produk/$f.jpg\n" \
    "https://pos-jajanan-food.netlify.app/gambar/produk/$f.jpg"
done
```

Expected: lima baris `200`.
