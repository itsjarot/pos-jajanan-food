# Rencana: Dashboard Ringkas Admin

**Tujuan:** Admin punya layar ringkasan sendiri; kasir tetap hanya POS.

**Spec:** `docs/product/PRD.md` (R8 otorisasi; R13 laporan sebagai acuan isi dashboard).
**Basis:** data `transaksi` MVP (`paid_at`, `total`, `status_bayar`) dan `transaksi_item` (`nama_varian`, `qty`). Tanpa perubahan skema.

**Global Constraints**
- Omzet hanya dari `status_bayar = 'LUNAS'` dan memakai `paid_at` (keputusan PRD D1).
- Tanggal dihitung dengan `tanggalWIB`, `awalHariWIB`, `awalBulanWIB` dari `lib/waktu.ts`.
- Tanpa dependency baru. Bahasa Indonesia, Rupiah.
- Kasir tidak boleh melihat dashboard; admin boleh POS + dashboard.
- Pertahankan palet/font `DESIGN.md` dan komponen `app/styles/theme.css` yang sudah ada.

---

### Task 1: Data ringkasan + agregasi

**Files:**
- Create: `lib/pos/ringkasan.ts`
- Test: `tests/pos-ringkasan.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type BarisLunas = { total: number | string; paid_at: string };
  type BarisItemTerjual = { nama_varian: string; qty: number };
  type TitikGrafik = { label: string; tanggal: string; total: number };
  type Ringkasan = {
    omzetHari: number;
    transaksiHari: number;
    omzetBulan: number;
    transaksiBulan: number;
    rataBulan: number;
    grafik: TitikGrafik[];
    terlaris: { nama: string; qty: number }[];
  };
  function ringkasDari(transaksi: BarisLunas[], item: BarisItemTerjual[], sekarang: Date): Ringkasan;
  function ambilRingkasan(db?): Promise<Ringkasan>;
  ```
- `ringkasDari` murni: filter `paid_at` ke hari/bulan WIB, grafik 7 hari (terlama → hari ini, `label` `dd/mm`), terlaris urut qty desc maksimal 5, `rataBulan = floor(omzetBulan / transaksiBulan)` atau 0.
- `ambilRingkasan`:
  - `transaksi`: `select("total,paid_at").eq("status_bayar","LUNAS").gte("paid_at", sejak)`; `sejak = min(awalHariWIB(6), awalBulanWIB())`.
  - `transaksi_item`: `select("nama_varian,qty,transaksi!inner(status_bayar,paid_at)").eq("transaksi.status_bayar","LUNAS").gte("transaksi.paid_at", awalHariWIB(29))`.
  - Error query → `throw new Error(error.message)`.
  - Bila nested filter ditolak PostgREST, ruling: ambil id transaksi `LUNAS` 30 hari lalu `.in("transaksi_id", ids)`.

- [ ] **Step 1: Tulis test yang gagal**

`tests/pos-ringkasan.test.ts`:
1. Tanpa baris → semua omzet/count 0, grafik 7 titik bernilai 0, terlaris `[]`.
2. Hanya `LUNAS` dalam rentang yang dihitung (baris di luar `paid_at` tidak masuk — pemanggil sudah memfilter, uji batas hari/bulan di `ringkasDari`).
3. Grafik: transaksi hari ini dan 6 hari lalu masuk ke bucket yang benar, label `dd/mm`.
4. Terlaris: agregasi varian sama, urut desc, maksimal 5.
5. `rataBulan` dibulatkan ke bawah; nol saat tidak ada transaksi.
6. `ambilRingkasan` memakai fake query chain (`tests/pos-katalog.test.ts` sebagai pola): tabel `transaksi` difilter `status_bayar=LUNAS` + `gte paid_at`; tabel `transaksi_item` memakai `transaksi!inner`; error dilempar `Error`.

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npx vitest run tests/pos-ringkasan.test.ts`
Expected: FAIL (modul belum ada).

- [ ] **Step 3: Implementasi minimal**

Buat `lib/pos/ringkasan.ts` sesuai Interfaces.

- [ ] **Step 4: Jalankan test + suite**

Run: `npx vitest run tests/pos-ringkasan.test.ts`, lalu `npm test`
Expected: PASS semua.

- [ ] **Step 5: Commit**

```bash
git add lib/pos/ringkasan.ts tests/pos-ringkasan.test.ts
git commit -m "feat(admin): aggregate dashboard summary from paid transactions"
```

---

### Task 2: Halaman dashboard admin

**Files:**
- Modify: `app/(app)/page.tsx`

**Interfaces:**
- Consumes `ambilRingkasan()` dari Task 1.
- Page: `requireRole(["admin"])`, `export const dynamic = "force-dynamic"`.
- Isi: header "Ringkasan" + brand Jajanan Fooddd, 4 stat card (omzet hari ini, omzet bulan ini, rata-rata transaksi, rata-rata harian 7 hari), grafik batang 7 hari, "Produk terlaris" (30 hari). Empty state eksplisit. Tautan hanya ke `/kasir` (bukan `/produk` yang sudah dihapus).

- [ ] **Step 1: Implementasi halaman**

Tulis ulang `app/(app)/page.tsx` memakai kelas yang ada di `app/styles/theme.css` (`stats-grid`, `stat-card`, `chart-list`, `chart-row`, `best-sellers`, `seller-row`, `empty-state`).

- [ ] **Step 2: Verifikasi tipe & build**

Run: `npm run build`
Expected: sukses tanpa error tipe; rute `/` dinamis.

- [ ] **Step 3: Commit**

```bash
git add "app/(app)/page.tsx"
git commit -m "feat(admin): add summary dashboard"
```

---

### Task 3: Akses & navigasi per peran

**Files:**
- Modify: `lib/access.ts`
- Modify: `app/(app)/Nav.tsx`
- Modify: `app/(app)/PageLabel.tsx`
- Modify: `tests/access.test.ts`

**Interfaces:**
- `ADMIN_PAGES = ["/", "/kasir"]`, `KASIR_PAGES = ["/kasir"]`.
- Kasir membuka `/` → `{ type: "redirect", to: "/kasir" }`; admin `/` → allow.
- `safeNext("/", "kasir")` → `null`; `safeNext("/", "admin")` → `"/"`.
- Nav: admin melihat **Dashboard** (`/`) + **Kasir** (`/kasir`); kasir hanya **Kasir**; item aktif mengikuti pathname.
- `PageLabel`: `/` → "Dashboard", `/kasir` → "Kasir".

- [ ] **Step 1: Perbarui test akses (gagal dulu)**

Ubah `tests/access.test.ts`: kasir `/` dialihkan ke `/kasir`; admin `/` allow; menu/nav tidak diuji di sini. Jalankan `npx vitest run tests/access.test.ts` → FAIL pada asersi baru.

- [ ] **Step 2: Implementasi akses + nav**

Ubah `lib/access.ts`, `app/(app)/Nav.tsx`, `app/(app)/PageLabel.tsx`.

- [ ] **Step 3: Verifikasi**

Run: `npm test`
Expected: semua PASS.

- [ ] **Step 4: Commit**

```bash
git add lib/access.ts "app/(app)/Nav.tsx" "app/(app)/PageLabel.tsx" tests/access.test.ts
git commit -m "feat(auth): give admin dashboard access and navigation"
```

---

### Task 4: Dokumentasi + verifikasi end-to-end

**Files:**
- Modify: `docs/product/PRD.md`
- Modify: `docs/product/operator-guide.md`

- [ ] **Step 1: Perbarui dokumen**

- PRD §5.1: tambah butir "Dashboard admin ringkas (omzet `paid_at`, jumlah transaksi, grafik 7 hari, terlaris 30 hari)".
- PRD §5.2: laporan berfilter/per metode tetap Fase 2.
- `operator-guide.md`: bagian "Dashboard admin" — apa yang dihitung, mengapa open bill belum masuk omzet, cara membaca terlaris.

- [ ] **Step 2: E2E manual**

Run: `npm run dev`, lalu Playwright:
- Login `admin` → mendarat `/`, judul "Ringkasan", nav Dashboard + Kasir, angka tampil.
- Login `kasir` → mendarat `/kasir`, nav hanya Kasir; buka `/` → dialihkan ke `/kasir`.
- 390px & 1440px: tanpa overflow; tanpa error konsol.
Expected: sesuai. Bila ada transaksi uji, hapus setelah verifikasi dan catat ruling.

- [ ] **Step 3: Verifikasi penuh**

Run: `npm run verify`
Expected: test PASS + build sukses.

- [ ] **Step 4: Commit**

```bash
git add docs/product/PRD.md docs/product/operator-guide.md
git commit -m "docs: document admin dashboard"
```
