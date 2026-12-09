---
name: Jajanan Fooddd
description: Kasir web hangat untuk satu booth jajanan — cepat, rapi, jujur pada angka.
colors:
  terracotta: "#b6573d"
  terracotta-deep: "#98452f"
  forest: "#432e2a"
  forest-deep: "#35231f"
  sand: "#eee1cf"
  canvas: "#f3ede2"
  surface: "#fffaf2"
  cream: "#fff9f0"
  ink: "#342a25"
  muted: "#6f6258"
  line: "#e7dac9"
  olive: "#70794f"
  olive-soft: "#edf0e3"
  amber: "#c38a3c"
  amber-soft: "#f7efdf"
  red: "#b95840"
  red-soft: "#f8eae4"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.65px"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.4px"
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "1.2px"
rounded:
  sm: "7px"
  md: "8px"
  lg: "11px"
  xl: "12px"
  pill: "99px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "15px"
  lg: "19px"
  xl: "32px"
  2xl: "42px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "39px"
  button-primary-hover:
    backgroundColor: "{colors.terracotta-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "#645347"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "39px"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "#77685e"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "39px"
  button-danger:
    backgroundColor: "{colors.red-soft}"
    textColor: "{colors.red}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "39px"
  input:
    backgroundColor: "#fffdf9"
    textColor: "#453830"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "16px 17px"
  stat-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "16px 17px"
  badge-success:
    backgroundColor: "{colors.olive-soft}"
    textColor: "#5b6e44"
    rounded: "{rounded.pill}"
  badge-warning:
    backgroundColor: "{colors.amber-soft}"
    textColor: "#92652c"
    rounded: "{rounded.pill}"
  badge-danger:
    backgroundColor: "{colors.red-soft}"
    textColor: "#a84f3d"
    rounded: "{rounded.pill}"
---

# Design System: Jajanan Fooddd

## Overview

**Creative North Star: "Etalase Jajanan"**

Sistem ini terasa seperti etalase kaca di booth jajanan sore: hangat dan menggugah selera di permukaan, tetapi tertata rapi dan cepat dipindai saat antrean panjang. Kanvasnya kertas tua, bukan putih bersih; kartu-kartu duduk di atasnya dengan garis tipis dan bayangan yang nyaris tak terasa. Warna hangat dipakai hemat: terakota hanya untuk aksi utama, sementara hijau zaitun dan amber menjaga status tetap terbaca tanpa berteriak.

Ini permukaan **Operate**, jadi ambisinya presisi, bukan ekspresi. Komposisi mengikuti kebiasaan alat kerja: sidebar gelap sebagai jangkar, topbar tipis yang menempel saat menggulir, lalu konten yang lega dengan grid 4 kolom untuk ringkasan dan dua kolom untuk kasir (katalog + keranjang). Angka adalah bintangnya — nominal memakai Fraunces dengan `tabular-nums` supaya kolom uang tidak bergoyang, sementara tabel dan label memakai DM Sans yang netral.

Teksturnya halus dan terkendali: latar kanvas bertitik sangat tipis, sidebar cokelat-hutan dengan pendar amber lembut di sudut, dan header dashboard yang memuat lingkaran dekoratif tipis seperti etalase yang diterangi lampu. Tidak ada gradien mencolok, tidak ada neon, tidak ada bayangan tebal.

**Key Characteristics:**
- Kertas tua (#f3ede2) sebagai kanvas, kertas susu (#fffaf2) sebagai permukaan.
- Terakota (#b6573d) hanya untuk satu aksi utama per layar.
- Fraunces untuk judul dan nominal; DM Sans untuk body, tabel, dan label.
- Sudut kecil-menengah (7–12px) dan pil 99px untuk status.
- Kedalaman berlapis halus: border hangat + bayangan whisper, bukan elevasi tebal.
- Status memakai pasangan warna lembut: zaitun (berhasil), amber (peringatan), bata (bahaya).

## Colors

Palet hangat berbasis kertas dengan satu aksen terakota dan tiga warna status yang saling menjaga kontras.

### Primary
- **Terakota Aksi** (#b6573d): satu-satunya warna untuk tombol aksi utama (checkout, simpan, tambah), tautan tegas, dan penanda fokus kuat.
- **Terakota Pekat** (#98452f): state hover/tekan dari Terakota Aksi; dipakai untuk menegaskan bahwa tombol sedang disentuh, bukan untuk teks panjang.

### Neutral
- **Kertas Kanvas** (#f3ede2): latar seluruh aplikasi; diberi titik radial `rgba(110,81,55,.035)` berjarak 8px agar terasa seperti kertas, bukan layar datar.
- **Kertas Susu** (#fffaf2): permukaan kartu, sidebar konten, dan panel keranjang.
- **Pasir Etalase** (#eee1cf): latar header dashboard dan blok sorotan; dipakai untuk area yang perlu terasa lebih "menyala" tanpa warna aksen.
- **Tinta Kayu** (#342a25): teks utama; cokelat gelap, bukan hitam, supaya tetap hangat.
- **Tinta Lembut** (#6f6258): deskripsi, caption, dan teks sekunder.
- **Garis Rotan** (#e7dac9): semua border kartu, pemisah baris, dan garis input.
- **Cokelat Hutan** (#432e2a): latar sidebar; **Cokelat Hutan Pekat** (#35231f) untuk area yang perlu lebih berat.

### Secondary
- **Zaitun Tenang** (#70794f) di atas **Zaitun Pucat** (#edf0e3): status berhasil, angka positif, dan aksen tenang yang tidak bersaing dengan terakota.

### Tertiary
- **Kunyit** (#c38a3c) di atas **Kunyit Pucat** (#f7efdf): peringatan stok rendah, status pratinjau, dan penanda yang perlu perhatian.
- **Bata Lembut** (#b95840) di atas **Bata Pucat** (#f8eae4): bahaya, hapus, stok habis, dan pesan error.

### Named Rules
**The Satu Aksen Rule.** Terakota dipakai pada maksimal satu aksi utama per layar. Kalau dua tombol berterakota muncul bersamaan, salah satunya harus jadi sekunder atau ghost.

**The Kertas Dulu Rule.** Permukaan aplikasi adalah kertas tua atau kertas susu. Jangan memakai putih murni (#fff) sebagai latar halaman; putih hanya boleh muncul sebagai permukaan input yang perlu terasa "kosong".

## Typography

**Display Font:** Fraunces (dengan fallback Georgia, serif)
**Body Font:** DM Sans (dengan fallback Segoe UI, sans-serif)

**Character:** Pasangan serif hangat + sans netral. Fraunces memberi rasa kedai pada judul dan angka uang; DM Sans menjaga tabel, label, dan kontrol tetap cepat dibaca di layar kecil.

### Hierarchy
- **Display** (600, 30–32px, line-height 1.25, tracking -0.65px): judul halaman dan header dashboard; ukuran turun ke 27px di layar sempit dan 23px di ponsel.
- **Headline** (600, 24–25px, 1.2): nominal besar di kartu statistik dan total keranjang; memakai `tabular-nums`.
- **Title** (600, 16px, 1.35): judul kartu, nama produk di ringkasan pesanan, harga produk.
- **Body** (400–600, 13px, 1.55): isi tabel, deskripsi halaman, baris ringkasan. Teks tabel turun ke 12px; caption ke 10–11px.
- **Label** (700, 11px, letter-spacing 1.15–1.35px, uppercase): kicker, label navigasi, header tabel, dan eyebrow.

### Named Rules
**The Angka Tabular Rule.** Semua nominal uang dan angka statistik wajib `font-variant-numeric: tabular-nums`; kolom rupiah tidak boleh bergoyang saat nilai berubah.

**The Judul Bukan Body Rule.** Fraunces hanya untuk judul dan nominal. Jangan memakai Fraunces untuk isi tabel, tombol, atau paragraf panjang.

## Layout

Model spasialnya sidebar tetap + konten lega:

- **Topbar** 68px, sticky di atas, memuat breadcrumb dua baris (kicker kecil + nama halaman) dan area kanan (status koneksi, user, tombol keluar). Di bawah 620px kicker dan pill koneksi disembunyikan agar topbar tetap satu baris setinggi 58px.
- **Sidebar** 244px, `position: fixed`, gelap; di bawah 860px berubah menjadi bar horizontal di atas konten dan `.main` kehilangan margin kiri. Di bawah 620px item nav menjadi grid dua kolom dengan tinggi 44px supaya semua tujuan tetap terlihat.
- **Konten** maksimal 1440px, padding 32px atas / 42px samping / 48px bawah; turun ke 28px, 20px, lalu 15px di breakpoint 1180 / 860 / 620.
- **Grid ringkasan** 4 kolom (`repeat(4, minmax(0,1fr))`) dengan gap 13px; menjadi 2 kolom di 1180px, dan di 620px kartu kuat melebar dua kolom.
- **Grid dashboard** `minmax(0,1.55fr) minmax(270px,.95fr)`; **kasir** `minmax(0,1fr) 330px`; **produk** `minmax(0,1fr) 310px`. Di 620px semua menjadi satu kolom, dan keranjang dipindah ke atas (`order: -1`).
- **Ritme vertikal** memakai skala 6/10/15/19/32/42px; jarak antar kartu 12–17px, jarak dalam kartu 14–19px.

## Elevation & Depth

Sistem ini **berlapis halus**, bukan terangkat. Kedalaman terutama datang dari perbedaan nada (kanvas kertas tua vs permukaan kertas susu) dan garis border hangat; bayangan hanya sinyal halus bahwa sebuah panel berdiri di atas kertas. Sidebar dan header dashboard memakai dekorasi cahaya (pendar radial, lingkaran tipis, ilustrasi matahari) untuk kedalaman atmosferik, bukan shadow.

### Shadow Vocabulary
- **Kartu istirahat** (`0 2px 8px rgba(68,46,34,.025)`): kartu, statistik, dan panel tabel saat diam.
- **Keranjang menempel** (`0 4px 16px rgba(27,46,35,.045)`): panel ringkasan pesanan yang sticky, supaya terpisah dari katalog di belakangnya.
- **Tombol utama** (`0 3px 8px rgba(129,60,40,.15)`): hanya pada tombol terakota, sebagai penekanan aksi.
- **Pendar sidebar** (`radial-gradient(ellipse at 12% 0%, rgba(215,159,84,.16), transparent 38%)`): bukan shadow, tapi lapisan cahaya amber di sudut sidebar.

### Named Rules
**The Whisper Shadow Rule.** Bayangan tidak boleh lebih tegas dari border. Kalau sebuah panel butuh perhatian, naikkan kontras nada atau beri aksen, jangan menebalkan shadow.

## Shapes

Bahasa bentuknya membulat kecil dan konsisten, seperti peralatan etalase:

- **Input** radius 7px; **tombol, nav, dan chip kecil** 8px; **kartu dan statistik** 10–12px; **header dashboard** 13px.
- **Pil status** (connection pill, badge) memakai radius 99px; **logo dan avatar** lingkaran penuh.
- Border selalu 1px dan berwarna hangat (Garis Rotan atau turunannya), tidak pernah hitam.
- Tidak ada sudut tajam 0px, tidak ada clipping diagonal, tidak ada bentuk dekoratif besar selain lingkaran tipis di header dashboard.

## Components

### Buttons
- **Shape:** radius 8px, tinggi minimum 39px, padding 0 14px, gap ikon 8px; varian kecil 32px/10px.
- **Primary:** Terakota Aksi dengan teks kertas susu, shadow lembut; hover ke Terakota Pekat dan naik 1px.
- **Secondary:** permukaan kertas susu, border Garis Rotan, teks cokelat; hover border lebih hangat dan latar krem.
- **Ghost:** seperti sekunder tetapi lebih ringan; dipakai untuk aksi tersier seperti "Keluar".
- **Danger:** latar Bata Pucat, teks Bata Lembut; hover latar lebih pekat. Tidak pernah memakai terakota.
- **Disabled:** opacity 0.5, `cursor: not-allowed`, tanpa transform hover.

### Inputs / Fields
- **Style:** tinggi 40px, radius 7px, latar #fffdf9, border 1px #e2d6c8, teks #453830, placeholder #b2a49a.
- **Focus:** border bergeser ke #b67a58 dengan glow `0 0 0 3px rgba(178,101,67,.12)`; `:focus-visible` global memakai outline 2px #bd7553.
- **Label:** DM Sans 11px 600 berwarna #6d5d52, jarak 6px ke kontrol; teks bantuan 10px #94857a; tanda wajib memakai Bata Lembut.

### Cards / Containers
- **Corner:** 11–12px; header dashboard 13px.
- **Background:** Kertas Susu; header dashboard memakai Pasir Etalase.
- **Border:** 1px Garis Rotan; pemisah internal #eee3d5.
- **Shadow:** sesuai Elevation (whisper).
- **Padding:** header kartu 18–19px horizontal dengan tinggi 57–62px; body 14–19px.

### Badges (Chips)
- **Style:** pil 99px, tinggi 23px, padding 0 8px, DM Sans 11px 700.
- **Berhasil:** Zaitun Pucat + #34734f; **Peringatan:** Kunyit Pucat + #9b6a22; **Bahaya:** Bata Pucat + #a94f49; **Netral:** #eef1ee + #647169.

### Navigation
- **Style:** sidebar gelap, item 43px dengan radius 8px, ikon 18px stroke 1.7, teks 13px 500.
- **Default:** teks #e1d1c3, ikon #d1a981; **Hover:** latar `rgba(255,245,231,.08)`; **Aktif:** latar `rgba(255,246,230,.12)`, teks #fff8ed, garis kiri 2px amber (#e6b36d).
- **Mobile (<860px):** sidebar jadi bar atas; di bawah 620px item nav menjadi grid dua kolom (44px) sehingga semua tujuan terlihat tanpa gulir horizontal, dan garis aktif pindah ke bawah.

### Product Cards (signature)
Kartu katalog kasir: radius 10px, min-height 130px, border hangat, latar kertas susu. Thumb 37px dengan radius 10px dan warna bergilir zaitun/amber/biru-violet lembut; nama 12px 700, kategori 9px, harga 13px Fraunces. Hover menaikkan kartu 2px, border ke #c99a72, dan shadow `0 7px 17px rgba(106,70,44,.09)`. Produk habis: opacity 0.63, thumb netral, tidak bisa diklik.

### Order Summary (signature)
Panel sticky di kanan (top 82px) dengan radius 11px, header 65px, dan mark 30px. Baris item memakai DM Sans 11px; total memakai Fraunces 20px tabular. Baris kembalian berwarna zaitun. Di ponsel panel berhenti sticky dan tampil paling atas.

## Do's and Don'ts

### Do:
- **Do** pakai kanvas #f3ede2 dan permukaan #fffaf2; pertahankan tekstur titik 8px di body.
- **Do** beri border 1px #e7dac9 pada kartu dan input sebelum menambah shadow.
- **Do** pakai terakota #b6573d untuk tepat satu aksi utama per layar.
- **Do** pakai Fraunces 600 untuk judul halaman, judul kartu, harga, dan nominal; sertakan `tabular-nums` pada angka uang.
- **Do** pakai label uppercase 11px dengan tracking 1.15–1.35px untuk kicker, nav, dan header tabel.
- **Do** pertahankan radius 7px input, 8px tombol, 11–12px kartu, 99px pil.
- **Do** gunakan pasangan warna lembut untuk status (zaitun/amber/bata) alih-alih warna pekat penuh.

### Don't:
- **Don't** memakai putih murni #fff sebagai latar halaman atau panel besar; itu mematahkan rasa kertas.
- **Don't** memakai palet dashboard SaaS biru/putih atau aksen neon; dunia ini hangat dan bersahaja.
- **Don't** menebalkan shadow melebihi border; kedalaman harus berbisik.
- **Don't** menaruh dua tombol terakota bersamaan; turunkan salah satu ke sekunder/ghost.
- **Don't** memakai Fraunces untuk body, tabel, atau tombol.
- **Don't** membuat judul halaman dengan style inline tanpa font display (halaman login saat ini menyimpang: h1-nya DM Sans 26px). Samakan dengan pola `page-header` saat disentuh.
- **Don't** memakai gradien ramai, glassmorphism, atau sudut 0px tajam.
