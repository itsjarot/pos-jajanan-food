# Perbaikan UI/UX Kasir (top 5)

**Tanggal:** 11 Desember 2026
**Sumber:** critique 2026-12-11 (skor 18/40) + action summary yang disetujui.
**Keputusan user:** layout kasir dulu; nada visual dipertahankan (refinement); cakupan top 5; hapus data uji #4/#5.

## Batasan

- Tidak menambah dependency. Tidak mengubah RPC/skema/logika POS.
- Bahasa Indonesia, Rupiah, WITA.
- Tampilan warm-paper (theme.css) dipertahankan; hanya hierarki/feedback/aksesibilitas.
- Verifikasi browser via Playwright MCP di build produksi; screenshot ke /tmp atau .playwright-mcp (git-ignored).

## Task 1: Bersihkan data uji review

- Hapus `transaksi_item` lalu `transaksi` untuk #4 (`35122309-…`) dan #5 (`3c20cd88-…`).
- Set `antrean_counter` tanggal `2026-12-10` ke `3`.
- Verifikasi: query transaksi hari itu hanya #1–#3; omzet LUNAS = Rp 105.000.

## Task 2: Layout kasir dua kolom

**Files:** `app/styles/style.css`

- `.cashier-layout`: tambah `display: grid; align-items: start;` (pertahankan kolom 1fr/330px).
- Hapus `position: sticky` dari `.order-summary` dan semua `top` terkait.
- Hapus `order: -1` mobile yang tidak berpengaruh (keranjang bersarang di `.kasir-side`).
- Verifikasi: computed `display: grid` di 1440; katalog dan `.kasir-side` mulai di y yang sama; tinggi halaman 1 item < 1.400px di 1440; 0 overflow di 390/1440.

## Task 3: Struk modal + pengumuman nomor antrean

**Files:** `app/(app)/kasir/Struk.tsx`, `lib/useDialog.ts`, `app/styles/*.css`

- Hook `useDialog(onTutup)`: fokus awal `[data-autofocus]`, trap Tab, Escape menutup, kunci scroll body, kembalikan fokus.
- Struk jadi overlay `role="dialog" aria-modal="true"`, nomor antrean >=48px dan menjadi bagian dari accessible name dialog, tombol Salin/Tutup.
- Verifikasi: setelah simpan, modal tampil & fokus di dalamnya; Escape menutup; nomor antrean terbaca; 0 error konsol.

## Task 4: Guardrail aksi destruktif

**Files:** `app/(app)/kasir/KonfirmasiDialog.tsx`, `Keranjang.tsx`, `KasirClient.tsx`, `Antrean.tsx`, CSS

- Konfirmasi untuk "Kosongkan keranjang" dan "Selesai".
- "Batalkan" memakai dialog beralasan (textarea, maks 250), bukan `window.prompt`.
- "Hapus" item: toast "Item dihapus · Urungkan" yang mengembalikan semua item yang dihapus dalam 6 detik.
- Verifikasi: dialog muncul, Batal tidak mengubah state, konfirmasi menjalankan aksi; toast undo mengembalikan item.

## Task 5: Semantik kontrol, fokus, input uang

**Files:** `PilihanGrup.tsx`, `Katalog.tsx`, `Pembayaran.tsx`, `BayarDialog.tsx`, `lib/pos/uang.ts`, `tests/pos-uang.test.ts`, CSS, theme

- `PilihanGrup` memakai `role="radiogroup"` + `role="radio" aria-checked`; selected state netral (bukan terracotta).
- Fokus ring dua warna (gelap di permukaan terang, terang di permukaan gelap/terracotta).
- Uang: tombol "Uang pas", hingga 3 saran denominasi (`saranUang`), autofocus saat memilih Tunai, alasan inline saat uang kurang, font input 16px di mobile.
- TDD: tulis `tests/pos-uang.test.ts` RED dulu, lalu implementasi.
- Verifikasi: radios mengumumkan `aria-checked`; denominasi mengisi input; tombol disabled punya alasan; 0 error konsol.

## Task 6: Polish + verifikasi menyeluruh

- Kontras: `.crumb-divider`, inisial `.product-thumb` (warna lebih gelap), `.cart-empty-mark`.
- Target "Hapus" >=44px; hapus label kategori berulang di kartu produk; ganti "di sebelah kiri" jadi netral; hapus pill "SUPABASE TERHUBUNG" yang hardcoded.
- Verifikasi akhir: `npm test`, `npm run build`, Playwright 320/390/1440 (0 error konsol, 0 overflow), cek omzet dashboard.

---

# Lanjutan: polish alur & antrean (12 Des 2026)

**Konteks:** setelah commit `b7bc925`, user meminta polish tampilan/alur, antrean masuk yang lebih jelas, dan invoice yang bisa dibuka lagi setelah selesai.

## Task 7: Model struk bersama + data transaksi

**Files:** `lib/pos/struk.ts`, `lib/pos/keranjang.ts`, `lib/format.ts`, `lib/pos/katalog.ts`, `lib/pos/types.ts`, `app/(app)/kasir/Struk.tsx`, `app/(app)/kasir/KasirClient.tsx`, `tests/*`

- `StrukData` netral: dipakai untuk struk baru (dari keranjang) dan struk lama (dari transaksi).
- `strukDariKeranjang` + `strukDariTransaksi` (TDD), `ringkasKeranjang` (jenis + qty) TDD, `formatJamWIB` TDD.
- Ambil `selesai_at`, `diterima`, `kembalian` di `TRANSAKSI_SELECT` + tipe.
- Struk menampilkan item/topping/catatan, total, status, metode, uang diterima & kembalian, jam masuk/lunas/selesai.
- Verifikasi: unit test RED→GREEN, `tsc` bersih.

## Task 8: Antrean masuk jelas + invoice

**Files:** `app/(app)/kasir/Antrean.tsx`, `app/styles/theme.css`

- Pisahkan section "Antrean masuk" dan "Selesai hari ini" dengan header + hitungan.
- Baris antrean: nomor besar, pemesan/sumber, jam masuk, item+qty+topping+catatan, total, badge status, aksi mengelompok.
- Empty state ringkas (bukan kotak kosong 190px).
- "Lihat struk" pada baris selesai membuka `Struk` read-only.
- Mobile: baris menumpuk, aksi full-width, target ≥44px.
- Verifikasi: Playwright buka struk dari daftar selesai, Escape menutup, 0 error konsol.

## Task 9: Alur & konsistensi visual

**Files:** `Katalog.tsx`, `Pembayaran.tsx`, `KasirClient.tsx`, `Keranjang.tsx`, `app/(app)/page.tsx`, `app/login/page.tsx`, `app/login/PasswordInput.tsx`, `app/styles/theme.css`, `app/styles/style.css`, docs

- Pilih varian → panel rincian masuk viewport (hormati reduced motion); fokus qty hanya untuk pointer presisi.
- Form pembayaran diganti placeholder saat keranjang kosong; reset `sumber` setelah simpan.
- Hitungan keranjang "N jenis · M item" + aria-live; toast "ditambahkan".
- Tombol "Hapus" direset dari gaya native; target qty lebih besar.
- Kartu produk tanpa badge huruf; state terpilih lebih tegas.
- Legend chart redundan dihapus; titik status statis dihapus.
- Login: tekstur kertas kembali, kelas layout, tombol lihat password.
- Mobile: chip kategori satu baris scroll, caption tidak melayang, dekorasi matahari tidak menabrak CTA, kartu statistik terakhir selebar dua kolom.
- Sinkronkan `DESIGN.md` (order:-1, pill koneksi) dan `PRODUCT.md` (halaman/stok yang tidak ada).
- Verifikasi: 320/390/1440, keyboard, 0 overflow, 0 error konsol.

## Task 10: Verifikasi akhir

- `npm run verify` (125+ test, build), Playwright alur: tambah item → bayar → struk → selesai → lihat struk lagi.
- Commit terpisah per task.
