# Desain: Redesign "Etalase" + Konsolidasi CSS POS Jajanan Fooddd

**Tanggal:** 11 Desember 2026
**Status:** disetujui (foto produk ditunda; keputusan teknis kecil didelegasikan ke builder)
**Konteks:** Tampilan aplikasi dinilai "terasa biasa dan seperti keluaran AI biasa". Diagnosis menemukan tiga sebab teknis (lihat §1). Arah yang dipilih: **Etalase** (opsi A) dengan **struk sebagai signature moment** (dari opsi B), didahului **konsolidasi tiga lapis CSS** menjadi satu sistem.

---

## 1. Intent dan alasan

Yang dikeluhkan bukan soal selera, dan bisa dilacak ke tiga sebab konkret:

1. **Tampilan adalah hasil tambal, bukan desain.** Ada tiga lapis CSS yang saling menimpa: `app/styles/style.css` (tema hijau lama), blok `/* Operational polish */` di file yang sama, lalu `app/styles/theme.css` (tema hangat) yang di dalamnya masih menimpa dirinya sendiri lewat blok `/* Keterbacaan */` dan `/* Kartu produk dengan foto */`. `.product-card` didefinisikan **lima kali** (`style.css:105`, `style.css:276`, `theme.css:152`, `theme.css:~250`, `theme.css:~400`). Setiap detail di layar adalah kompromi antar definisi, bukan keputusan.
2. **Kerangkanya kerangka dashboard generik.** Sidebar gelap + topbar sticky + eyebrow kapital + grid 4 kartu statistik berikon + dua kolom grafik/terlaris + kartu putih radius 12px bergaris 1px. Palet sudah diganti, kerangka tidak. Yang dibaca orang adalah bentuknya, bukan warnanya.
3. **Semua permukaan bobotnya sama.** Kartu statistik, panel, baris antrean, dialog, kartu produk: `#fffaf2`, radius 11–12px, border `#e7dac9`, shadow whisper. Tidak ada yang berani menonjol, sehingga tidak ada hierarki. Fraunces hanya jadi hiasan judul karena body tetap 13px DM Sans di semua tempat.

Aset yang sudah kuat dan harus dipertahankan/dinaikkan: **21 foto produk asli** di `public/gambar/produk/`, **struk** dengan nomor antrean 56px Fraunces, dan `DESIGN.md` yang sudah berisi token serta named rules.

**Koreksi penting:** foto-foto itu **belum terhubung ke UI**. `Katalog.tsx` selalu merender `product-photo-kosong` ("Gambar menyusul") untuk setiap varian; tidak ada field foto di `Varian`, tidak ada kolom gambar di `ambilKatalog`, dan tidak ada helper pemetaan.

**Keputusan kamu: penyambungan foto ditunda.** Konsekuensinya nyata — arah Etalase tidak boleh bergantung pada foto. Katalog karena itu dirancang sebagai kartu **tipografi-led** yang berdiri sendiri; foto nanti masuk sebagai **varian kartu**, bukan sebagai kotak kosong yang menunggu terisi (§7.2.1).

Tujuan akhir: tampilan punya satu sudut pandang yang dipegang konsisten sampai ke detail, tanpa mengorbankan prinsip produk #1 — "Kecepatan melayani pembeli mengalahkan hiasan."

## 2. Goals

1. **CSS jadi satu sistem.** `style.css` + `theme.css` (773 baris, banyak duplikasi) menjadi satu file dengan urutan: token → base → layout → surface → komponen → state → responsive. Tidak ada deklarasi yang ditimpa oleh deklarasi lain di file yang sama.
2. **Etalase ditegakkan.** Tiga tingkat permukaan yang jelas (kanvas / panel / panggung), katalog punya struktur yang tetap terbaca **tanpa** foto dan siap menerima varian kartu berfoto nanti, dan dashboard berhenti berbentuk grid kartu statistik.
3. **Struk jadi signature moment** dan bahasa visualnya menyebar ke ringkasan pesanan serta baris antrean (konsistensi sistem, bukan efek terisolasi).
4. **Hierarki tipografi nyata.** Fraunces membentuk hierarki (judul, nominal, nomor antrean), bukan hanya menghias; body tetap DM Sans.
5. **Angka selalu jujur dan stabil.** Semua nominal/statistik `tabular-nums`.
6. **Tetap cepat.** Tidak ada dependency runtime baru; satu font lebih sedikit (Manrope dihapus); target first view < 3 MB, LCP < 1.5 s pada build produksi lokal.
7. **Aksesibel.** Kontras teks ≥ 4.5:1, target sentuh ≥ 44px di ponsel, fokus keyboard terlihat, `prefers-reduced-motion` dihormati.
8. **Halaman error ikut disamakan.** `app/error.tsx` dan `app/global-error.tsx` memakai bahasa visual dan copy yang konsisten (memperbaiki copy "Periksa koneksi Supabase" yang membocorkan istilah internal).

## 3. Non-goals

- Tidak mengubah alur bisnis, IA, jumlah langkah transaksi, label fungsional, atau urutan field.
- Tidak mengubah skema database, RPC, aturan peran, atau kode `lib/pos/*`.
- Tidak menambah dependency runtime (tidak ada GSAP, Lenis, Three.js, framer-motion, atau UI kit).
- Tidak membuat halaman marketing/landing terpisah.
- Tidak mengubah copy produk/nama bisnis; hanya copy error yang disebut di Goal 8.
- **Tidak menghubungkan foto produk ke varian** — ditunda atas keputusan pemilik proyek. Katalog harus selesai dan layak dipakai tanpa foto; varian kartu berfoto disiapkan di dokumen, bukan dikerjakan (§7.2.1).

## 4. Anti-goals (kegagalan walau secara teknis jalan)

- Arah visual baru diterapkan sebagai **lapis keempat** di atas lapisan lama.
- Menambah efek (parallax, preloader, kursor kustom, animasi scroll) untuk mengompensasi kerangka yang lemah.
- Kartu katalog tanpa foto terlihat seperti kotak kosong atau halaman yang belum jadi.
- Kartu katalog jadi lebih cantik tetapi lebih sulit dipindai saat antrean panjang, atau target sentuh mengecil.
- Dua sistem token hidup berdampingan (mis. sebagian memakai `--green`, sebagian `--forest`) sehingga warna menyimpang perlahan.
- Dedupe CSS dan perubahan visual dicampur dalam satu commit, sehingga regresi tidak bisa dilacak.

## 5. Constraints

- **Next.js 16 App Router**, `app/globals.css` meng-`@import` dua file CSS; font lewat `next/font/google` (`DM_Sans`, `Fraunces`, `Manrope`).
- **DESIGN.md adalah sumber token.** Warna, radius, spacing, shadow yang sudah ada dipertahankan kecuali dinyatakan berubah di §7.
- **Blocker verifikasi:** skema Supabase belum diperbarui ke zona WITA. Pekerjaan visual tidak bergantung pada RPC, tetapi audit alur (bayar, antrean, struk) baru bisa tuntas setelah skema diperbaiki. Rencana harus memisahkan verifikasi visual dari verifikasi alur.
- Repo publik; tidak boleh menambah kredensial atau data pelanggan.
- Bahasa antarmuka Indonesia; Rupiah; zona waktu WITA.

## 6. Pendekatan yang dipertimbangkan

| Opsi | Isi | Trade-off |
|---|---|---|
| **A. Etalase** | Katalog jadi bintang: tipografi nama+harga sebagai jangkar, kategori sebagai pita counter, foto bila ada; dashboard ikut logika yang sama | Bertumpu pada struktur dan tipografi, jadi tetap kuat walau foto ditunda. Beban kerja terkonsentrasi di kasir |
| **B. Buku Kas** | Seluruh aplikasi memakai bahasa struk: angka tabular, garis, stempel, label kecil; struk sebagai signature | Murah performa, jujur pada "angka adalah bintangnya". Risiko kaku/muram kalau berlebihan |
| **C. Awwwards penuh** | Satu momen kinetik, tipografi editorial, transisi, mungkin WebGL | Paling "wow", tetapi bertabrakan dengan prinsip #1 dan paling mahal |

**Dipilih: A, dengan struk dari B sebagai signature moment, didahului konsolidasi CSS.** Alasan: A bertumpu pada struktur dan tipografi sehingga tetap berdiri tanpa foto, B menyumbang satu momen yang bisa diceritakan tanpa biaya performa, dan konsolidasi CSS adalah syarat agar arah apa pun tidak menjadi tambalan baru.

## 7. Desain

### 7.1 Konsolidasi CSS (dikerjakan lebih dulu, commit terpisah)

- File tujuan tunggal: **`app/styles/app.css`**. `app/globals.css` hanya `@import "./styles/app.css";`. `style.css` dan `theme.css` dihapus setelah migrasi.
- Urutan bagian di dalam file, wajib: token (`:root`) → reset/base → layout (sidebar, topbar, content) → surface (canvas/panel/stage) → komponen (button, input, card, badge, product, order, queue, receipt, dialog, toast) → state (hover/focus/disabled/selected/empty/error) → media queries → reduced-motion.
- Metode: untuk setiap selector, ambil deklarasi efektif terakhir (yang menang saat ini) dan tulis **sekali**. Tidak ada dua blok untuk selector yang sama.
- **Dua fase commit, tidak boleh digabung:**
  - **Fase 0a — dedupe mekanis, nol perubahan visual.** Setelah selesai, screenshot setiap layar di 1440/860/390 px harus identik dengan sebelumnya.
  - **Fase 0b — arah visual Etalase.** Baru setelah 0a terbukti tidak mengubah tampilan.
- Manrope dihapus dari `app/layout.tsx` (tidak dipakai DESIGN.md; menyisakan satu sans yang bertarung).
- Tidak ada `!important` baru. Setiap `!important` yang tersisa harus punya alasan tertulis di komentar.

### 7.2 Bahasa visual Etalase

**Tiga tingkat permukaan** (menggantikan "semua kartu sama"):

| Tingkat | Fungsi | Perlakuan |
|---|---|---|
| Kanvas | latar halaman | `--canvas` + tekstur titik 8px, seperti sekarang |
| Panel | wadah data padat (tabel, dialog, ringkasan) | `--surface`, border 1px `--line`, radius 11px, tanpa shadow |
| Panggung | **satu** elemen per layar yang berhak menonjol | kontras penuh, radius berbeda, boleh warna pekat |

Panggung per **layar nyata** — `/kasir` adalah satu rute yang memuat katalog, keranjang, pembayaran, dan antrean sekaligus, jadi panggungnya harus dipilih, bukan dihitung per fitur:

| Layar | Panggung |
|---|---|
| Login | panel papan nama |
| Kasir (`/kasir`) | **ringkasan pesanan** (uang). Monogram katalog adalah tekstur permukaan, bukan panggung |
| Antrean & selesai (bagian bawah `/kasir`) | nomor antrean |
| Struk | nomor + kertas struk |
| Dashboard (`/`) | papan angka |

Aturan **Satu Aksen** dijaga secara kontekstual, bukan dengan menurunkan semua tombol permanen: selama keranjang kosong, "Tambah ke keranjang" adalah satu-satunya terakota dan "Simpan transaksi" disabled; begitu keranjang berisi item, aksen berpindah ke "Simpan transaksi" dan "Tambah" turun jadi sekunder. Tombol "Bayar" di baris antrean memakai sekunder. Tidak pernah ada dua terakota tampil bersamaan.

**Katalog (kasir).** Tanpa foto, kartu tidak boleh terlihat seperti kotak yang gagal memuat gambar.
- Kartu menjadi **label etalase**: blok monogram inisial varian (Fraunces, dua huruf, di atas kertas bernada kategori) + nama + harga. Tipografi yang memimpin, bukan ruang kosong.
- Monogram adalah pengganti yang jujur. **Tidak** ada kotak abu-abu "Foto menyusul" dan tidak ada foto karangan.
- Harga memakai Fraunces + `tabular-nums`, warna terakota, sebaris dengan nama.
- Kategori menjadi **pita counter**: strip horizontal huruf kapital, jumlah item, garis bawah aktif. Menggantikan grup pill.
- Status terpilih: garis dalam (inset ring) + nada kertas lebih hangat; bukan sekadar opacity.
- Status habis: hanya kelas CSS (`is-habis`) — didesaturasi + label teks; **tidak** mengubah data/kueri, karena tidak ada jalur stok di aplikasi (lihat §7.5).
- Ukuran kartu tetap ≥ 44px target sentuh; grid tetap **4 kolom** di ≥ 1280px (sesuai perilaku sekarang, bukan 3).

#### 7.2.1 Slot foto (ditunda, disiapkan)

- Penyambungan foto **ditunda** atas keputusan pemilik proyek. Katalog harus selesai dan layak dipakai tanpa foto.
- Sekarang kartu **tidak** menyisakan kotak foto kosong; monogram menggantikannya. Ini disengaja supaya grid tidak berlubang dan tidak terasa belum jadi.
- Ketika foto disambungkan nanti: tambah varian kartu (`product-card--foto`) dengan slot `4/3` di atas pita nama/harga. Yang berubah hanya komponen kartu, bukan komposisi halaman. Slot tidak dijanjikan identik dengan kartu monogram sekarang — itu perubahan yang disadari.
- Pemetaan kelak memakai konvensi slug (`pisang-kembung-cokelat-keju.jpg`) di `public/gambar/produk/` (21 file tersedia). Varian tanpa file tetap memakai monogram. Tanpa kueri tambahan, tanpa kolom database baru.
- Render kelak memakai `next/image` dengan `sizes` sesuai grid dan `loading="lazy"`.

**Ringkasan pesanan.** Bahasa struk: header bergaris putus-putus, baris item rata kiri/kanan dengan `tabular-nums`, total sebagai satu-satunya angka Fraunces besar. **Tidak** mengembalikan perilaku sticky — sticky pernah dihapus sengaja di rencana UI/UX 11 Desember karena masalah scroll/keselarasan, dan urutan mobile tetap katalog → ringkasan. Perubahan hanya visual.

**Antrean.** Kartu per pesanan diganti baris dengan rel kiri berisi nomor besar (Fraunces, tabular). Tanpa border kartu per baris — pemisah garis tunggal. Aksi (Bayar/Selesai/Batal) tetap di kanan, target ≥ 44px di mobile.

**Dashboard.** Empat kartu statistik diganti **satu papan angka**: satu panel lebar berisi empat angka dipisah garis vertikal, dengan satu angka utama (omzet hari ini) berukuran paling besar. Grafik 7 hari dan 5 terlaris tetap, tetapi memakai garis dan tabular-nums yang sama dengan struk. Header dashboard (lingkaran + sun-art) dipertahankan sebagai satu-satunya dekorasi atmosferik.

**Login.** Satu panel "papan nama" dengan logo dan satu aksi utama; inline style dihapus, memakai pola `page-header`/`card` yang sama.

**Error.** `error.tsx` dan `global-error.tsx` memakai panel yang sama, copy diperbaiki: judul pendek + penjelasan yang menyebut tindakan yang bisa dilakukan kasir, tanpa nama vendor.

### 7.3 Signature moment: struk "keluar"

- **Trigger:** pembayaran berhasil, modal struk dibuka.
- **Fase:** 0–240 ms kertas masuk dari atas (clip/translate 12px + opacity), 240–320 ms garis dan angka muncul (opacity). Total < 320 ms.
- **Fallback:** tanpa JS/animasi tetap tampil utuh seketika.
- **Reduced motion:** instan, tanpa translasi.
- **Mobile:** instan (tanpa animasi) untuk menjaga kecepatan di meja kasir.
- **Batas:** hanya ini satu-satunya animasi masuk di aplikasi. Umpan balik tekan tombol/kartu tetap transisi 120–180 ms yang sudah ada.

### 7.4 Motion dan state

- Anggaran gerak: (1) tekan/hover 120–180 ms, (2) struk keluar < 320 ms. Tidak ada animasi lain.
- Fokus keyboard: satu token `--focus` (gelap, kontras di atas kanvas/panel) dengan varian terang khusus untuk sidebar gelap dan permukaan terakota/pekat — forest di atas forest tidak terlihat. Outline 2px, offset 2px, di semua elemen interaktif termasuk kartu produk.
- Empty state memakai pola yang sama di semua tempat: mark + judul + satu kalimat + satu aksi.

### 7.5 Batas data (dicatat, bukan dikerjakan)

- **Status habis** tidak punya jalur data: `ambilKatalog` menyaring varian `aktif = false`, tidak ada UI untuk menandai habis, dan kelas `.sold-out` sekarang tidak dipakai. Redesign hanya menyiapkan kelas visualnya; menampilkan varian habis akan mengubah kueri dan perilaku → non-goal.
- **Jumlah varian** tidak bisa dipastikan dari repo (seed ada di Supabase, bukan di migrasi). Pemetaan foto kelak harus tahan terhadap varian tanpa file.
- **Zona waktu WITA** belum diterapkan di database; verifikasi alur menunggu perbaikan schema (§5).

## 8. Urutan kerja

1. **Fase 0a** — konsolidasi CSS tanpa perubahan visual. Verifikasi screenshot identik.
2. **Fase 1** — token & tipografi: hapus Manrope, tegakkan skala, pastikan tabular-nums.
3. **Fase 2** — surface: kanvas/panel/panggung, hapus border+shadow yang berlebihan.
4. **Fase 3** — katalog + ringkasan pesanan (layar kasir).
5. **Fase 4** — antrean + struk (signature moment).
6. **Fase 5** — dashboard + login + halaman error.
7. **Fase 6** — craft pass: focus, disabled, empty, error, copy.
8. **Fase 7** — hardening: performa, aksesibilitas, responsive, audit browser.

## 9. Verifikasi

- `npm test` dan `npm run build` lulus.
- **Fase 0a:** screenshot 1440/860/390 px untuk login, dashboard, kasir, antrean, struk; harus identik dengan baseline.
- **Setiap fase:** screenshot ulang di tiga lebar; tidak ada overflow horizontal; tidak ada teks terpotong.
- Aksesibilitas: kontras ≥ 4.5:1 (dicek dari nilai CSS), tab order logis, fokus terlihat, target sentuh ≥ 44px di ≤ 620px.
- Reduced motion: emulasi `prefers-reduced-motion: reduce`, struk tetap tampil utuh.
- Performa: build produksi lokal, ukur LCP/CLS dengan throttling; first view < 3 MB.
- Audit alur (bayar, antrean, struk) **menunggu** skema WITA diperbaiki; dicatat sebagai item terbuka, bukan dilewati diam-diam.

## 10. Diserahkan ke builder

- Nilai px/rem konkret untuk skala tipografi dan spacing.
- Keputusan apakah pita counter butuh scroll horizontal di mobile atau wrap.
- Desain monogram: cara menurunkan dua huruf dari nama varian (termasuk nama berspasi/tanda hubung) dan nadanya per kategori.
- Rasio foto untuk varian kartu `product-card--foto` di masa depan (bukan bagian pekerjaan ini).
- Cara teknis memindahkan `@import` ke satu file tanpa FOUC.
- Urutan commit di dalam setiap fase.
