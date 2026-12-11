# Audit — Kasir & Dashboard

Tanggal: 2026-12-11
Ruang lingkup: `app/(app)/kasir/*`, `app/(app)/page.tsx`, `app/styles/style.css`, `app/styles/theme.css`
Metode: baca sumber + hitung kontras WCAG + inventaris selector CSS. Tanpa perubahan kode.

## Ringkasan angka

| Ukuran | Nilai |
|---|---|
| Selector di `theme.css` yang sudah didefinisikan di `style.css` | **103 dari 202 (51%)** |
| Blok palet warna (`:root`) | **3** (dua di `style.css`, satu di `theme.css`) |
| Kelas CSS yang tidak dipakai lagi | **14** |
| Font yang dimuat | **3** (DM Sans, Fraunces, Manrope) |
| Selector yang benar-benar memakai Manrope | **1** (`.seller-rank`) |
| Ukuran font berbeda di kedua stylesheet | **±20** (klaster 9/10/11/12/13 px) |
| Rasio kontras di bawah 4,5:1 | **2** (teks placeholder gambar 3,56; teks tombol disabled 3,35 — yang kedua dikecualikan WCAG) |
| Katalog saat ini | 5 kategori, 26 varian, maks 8 kartu per kategori |
| Test & build terakhir | 141 lolos, build sukses |

## Yang sudah kuat — jangan disentuh

- `lib/useDialog.ts`: focus trap, Escape, kunci saat proses, dan pemulihan fokus. Ini sudah di atas rata-rata.
- Semua state kosong ada: keranjang, antrean, grafik, produk terlaris, katalog.
- `app/error.tsx`: batas error dengan tombol coba lagi.
- `Pembayaran.tsx:33` + `loading`: tombol terkunci saat menyimpan, tidak ada risiko double-submit.
- `lib/pos/keranjang.ts:21-37`: ketuk varian yang sama menggabung qty, bukan membuat baris ganda.
- Navigasi kategori sudah punya roving tabindex + panah (`Katalog.tsx:19-47`).
- `prefers-reduced-motion` dihormati, termasuk untuk `scrollIntoView` (`KasirClient.tsx:85-93`).
- Angka total keranjang dan bar bawah sudah `tabular-nums`.

---

## P0 — berisiko membuat uang salah

### P0-1. Angka terpenting di langkah bayar justru paling kecil

- **Apa:** Total hanya muncul sebagai caption 11px (`Pembayaran.tsx:105`), dan kembalian/kekurangan dirender sebagai `.form-help` 11px (`Pembayaran.tsx:202-208`, `theme.css:176,182`).
- **Kenapa:** Ini satu-satunya angka yang dibaca kasir sambil menyerahkan uang. 11px abu-abu di bawah input adalah tempat paling lemah di seluruh layar.
- **Usaha:** Kecil. Naikkan total jadi angka utama panel; jadikan kembalian angka besar berwarna; pertahankan status `role="status"`.

### P0-2. Input uang tanpa pemisah ribuan

- **Apa:** `event.target.value.replace(/\D/g, "").slice(0, 9)` (`Pembayaran.tsx:173-177`) menampilkan `50000`, bukan `50.000`.
- **Kenapa:** Satu nol lebih/kurang tidak terlihat. Ini penyebab langsung salah kembalian.
- **Usaha:** Kecil. Format saat mengetik (titik ribuan) + tampilkan nilai terformat besar di samping field.

---

## P1 — menghambat kecepatan/kejelasan harian, atau akar drift

| # | Temuan | Bukti | Kenapa penting | Usaha |
|---|---|---|---|---|
| P1-1 | Tidak ada loading state | Tidak ada `loading.tsx`; kedua halaman `force-dynamic` + 2–3 query Supabase | Layar membeku tanpa umpan balik saat jaringan lambat. | Sedang |
| P1-2 | Undo hanya 6 detik dan tidak bisa dijeda | `KasirClient.tsx:51-55` | Item terhapus tidak bisa dipulihkan oleh tangan yang lambat. | Kecil |
| P1-3 | Manrope dimuat untuk 1 selector | `layout.tsx:14-18`; `style.css:255` (`font: 600 10px var(--font-manrope)`); `theme.css:180` hanya menimpa `color` + `font-size`, keluarga font tetap Manrope | Satu request font terbuang + angka kolom "terlaris" memakai huruf berbeda dari seluruh app. | Kecil |
| P1-4 | Tidak ada skala tipografi | ±20 ukuran; 9/10/11/12/13 px berdampingan | Empat ukuran dalam jarak 4px tidak terbaca sebagai hierarki, hanya sebagai ketidakkonsistenan. | Sedang |
| P1-5 | Dashboard tidak punya pembanding | `page.tsx:29-30` hanya total 7 hari; `ringkasan.ts:76-86` sudah menyimpan data harian | Pertanyaan admin sebenarnya "hari ini di atas atau di bawah biasanya?", bukan "berapa totalnya". | Kecil (data sudah ada) |
| P1-6 | `theme.css` adalah lapisan override, bukan sistem | 103/202 selector didefinisikan dua kali; 3 blok `:root` | Setiap perubahan kecil harus dicek di dua tempat. Ini penyebab drift yang sudah terjadi (DESIGN.md vs kode). | Besar — gelombang lanjut |

---

## P2 — polish & edge case

| # | Temuan | Bukti |
|---|---|---|
| P2-1 | 14 kelas CSS mati: `add-product-card, empty-products, form-layout, form-select, history-card, inventory-stat, product-category, product-layout, product-table, product-table-card, sold-out, stock-form, table-actions, table-empty` | inventaris selector |
| P2-2 | Teks placeholder gambar kontras 3,56:1 | `theme.css:438-446` |
| P2-3 | Teks tombol disabled 3,35:1 | `theme.css:382` — dikecualikan WCAG, tapi sulit dibaca |
| P2-4 | Input qty tidak bisa dikosongkan untuk ketik ulang | `Keranjang.tsx:91-101` menolak nilai < 1 tanpa mengubah tampilan |
| P2-5 | Setelah struk ditutup, fokus jatuh ke `<main>`, bukan kembali ke katalog | `useDialog.ts:81-85` + `(app)/layout.tsx:67` |
| P2-6 | Kategori tanpa varian → grid kosong tanpa pesan | `Katalog.tsx:96-116` |
| P2-7 | Antrean tidak punya refresh manual; hanya `router.refresh()` setelah aksi | `Antrean.tsx:68-90` |
| P2-8 | Dashboard tanpa auto-refresh & ekspor pembukuan | `page.tsx` |
| P2-9 | Belum ada jalur keyboard cepat (Enter tambah, shortcut bayar) | `Katalog.tsx`, `Pembayaran.tsx` |
| P2-10 | `rataHarian` membagi 7 termasuk hari tanpa penjualan | `page.tsx:29-30` |
| P2-11 | Angka uang belum seragam `tabular-nums` (`.price`, `.struk-rincian dd`, `.product-price`) | `theme.css:162,340`, `style.css:113` |
| P2-12 | Pesan `denied` di halaman kasir berbunyi "Halaman Dashboard hanya untuk admin." | `kasir/page.tsx:44-48` |

---

## Dinilai, lalu sengaja ditunda

| Item | Alasan |
|---|---|
| **Placeholder gambar 4:3** | Gambar produk akan menyusul. Ruangnya disiapkan sekarang supaya tidak ada layout shift saat gambar masuk. Bukan cacat; baru jadi masalah kalau gambar tertunda lama. |
| **Pencarian katalog** | Belum ada masalah yang dipecahkan. 5 kategori, 26 varian, maks 8 kartu per kategori — semuanya terlihat tanpa scroll. Chip = 1 ketuk, mengetik = 6–10 ketuk. Baru relevan kalau satu kategori melewati ±20 varian, atau kategori bertambah melewati ±10. Kalau nanti dipakai, harus mencari **lintas kategori**, bukan di dalam kategori aktif. |

---

## Peluang (bukan cacat) — biaya 0 KB

1. **View Transitions native** (React 19.3 + Next 16.5, tanpa config): morph kartu produk → baris keranjang; crossfade `/kasir` ↔ `/`.
2. **Momen nomor antrean.** Struk sudah memakai 56px Fraunces (`theme.css:286`). Angkat ini ke momen sukses supaya nomor yang harus diucapkan kasir langsung terbaca.
3. **Garis rata-rata di grafik 7 hari** — menjawab "di atas/bawah biasanya" tanpa query baru.
4. **Bagikan struk ke WhatsApp** — melengkapi "Salin teks" yang sudah ada.

---

## Usulan gelombang 1

**P0-1, P0-2, P1-2, P1-3, P1-5** + peluang nomor 2.
Alasan: semuanya kecil, tidak menambah dependency, dan langsung terasa saat dipakai. P1-1 (loading), P1-4 (skala tipografi), P1-6 (lapisan CSS) sengaja ditunda karena mengubah struktur dan butuh keputusan desain lebih dulu.

## Status gelombang 1 — selesai 2026-12-11

| Item | Hasil |
|---|---|
| P0-1 | Total 26px dan kembalian/kurang 22px di panel bayar (`Pembayaran`, `BayarDialog`); keterangan 11px dihapus |
| P0-2 | Isian uang berformat ribuan saat diketik; state tetap menyimpan digit |
| P1-2 | Undo 15 detik, berhenti saat kursor/fokus berada di toast |
| P1-3 | Manrope dihapus dari `layout.tsx` dan `style.css`; `.seller-rank` memakai DM Sans tabular |
| P1-5 | `deltaHari` di `ringkas.ts`; dashboard menampilkan selisih nominal vs kemarin |
| Peluang 2 | Nomor antrean 56px + animasi cap 0,3 detik; dimatikan oleh `prefers-reduced-motion` |

Verifikasi: 144 test lolos (naik 3), build sukses, dicek di 1440px dan 390px.
Catatan: persentase tidak dipakai di UI karena menyesatkan saat omzet kemarin kecil (contoh nyata: "+521%"). Nominal rupiah dipakai sebagai gantinya.

## Guardrail

- Tidak ada dependency baru.
- First Load JS `/kasir` tidak boleh naik.
- 141 test tetap lolos; `npm run build` sukses.
- Semua perubahan diverifikasi di 390px dan 1440px.
