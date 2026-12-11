# PRD — POS & Admin Dashboard Jajanan Fooddd

**Status:** MVP v0.1 implemented di branch `kasir-nextjs-auth` (10 Des 2026); Fase 2 belum dikerjakan.
**Tanggal:** 9 Desember 2026
**Pemilik produk:** Pemilik Jajanan Fooddd
**Sumber:** Requirements Document v2 + keputusan sesi 9 Des 2026
**Target rilis pertama:** MVP inti POS (v0.1)

---

## 1. Latar & Masalah

Jajanan Fooddd (`@jajanan_fooddd`, Jl. Pettarani 2) adalah bisnis kuliner satu booth yang menjual jajanan berbahan dasar pisang (Pisang Kembung, Piscok Lumer, Pisang Pasir), Risol, dan Es Teh. Pesanan di tempat maupun lewat WhatsApp (*Order WA*), dan sebagian dibayar saat diambil.

Pencatatan manual membuat tiga hal rawan salah: harga topping yang berbeda per kategori, antrean masak yang tidak sesuai urutan, dan kas shift yang tidak bisa direkonsiliasi. Aplikasi ini menggantikan pencatatan manual dengan POS web + panel admin, tanpa printer fisik.

## 2. Tujuan & Non-goals

### Tujuan
- Mencatat transaksi di tempat dan Order WA dengan harga yang dihitung server, bukan browser.
- Menjaga antrean masak tetap FIFO dan tidak salah topping.
- Mengakui uang pada saat dibayar, sehingga omzet dan kas konsisten.
- Menyediakan rekap shift yang bisa diaudit pemilik (fase 2).

### Non-goals (tidak dikerjakan)
- Printer struk fisik.
- Integrasi payment gateway QRIS dinamis. QRIS statis **ditampilkan** sebagai gambar dari mitra; konfirmasi pembayaran tetap manual oleh kasir.
- Mode offline.
- Diskon, pajak, service charge.
- Multi-outlet / multi-booth.
- Database pelanggan, poin loyalitas, notifikasi otomatis.
- Manajemen stok berupa angka (lihat §10.4).

## 3. Pengguna & Peran

| Peran | Bisa |
|---|---|
| **Kasir** (`KASIR`) | Membuka shift, membuat transaksi, melunasi open bill, menandai pesanan selesai, menutup shift. |
| **Admin** (`ADMIN`) | Semua yang bisa dilakukan Kasir, ditambah dashboard, manajemen menu, void, laporan, dan riwayat shift. |

Keduanya memakai satu aplikasi web di booth. Admin tidak lagi read-only di POS.

## 4. Keputusan Produk (decision log)

| # | Keputusan | Alasan |
|---|---|---|
| D1 | Omzet dan kas dihitung dari **`paid_at`** | Uang diakui saat diterima; open bill lintas hari/shift tetap akurat. |
| D2 | Order `BELUM_BAYAR`/`DIPROSES` **carry-over** ke shift berikutnya saat shift ditutup | Tidak memaksa void dan tidak memblokir tutup shift. |
| D3 | Rilis pertama = **MVP inti POS**; shift/void/laporan menyusul | Booth bisa segera dipakai tanpa menunggu seluruh sistem. |
| D4 | **Nomor antrean** per hari (WITA), tampil di struk dan papan antrean | Memudahkan memanggil pelanggan. |
| D5 | **Dua akun tetap** (`admin`, `kasir`); lockout ditunda ke fase 2 | Cukup untuk satu booth; tidak perlu manajemen pengguna. |
| D6 | Order WA masuk antrean **FIFO berdasarkan waktu input** | Pesanan WA diproses saat itu juga; jadwal ambil dicatat sebagai catatan, bukan pengurut. |
| D7 | Menu **soft delete** (`aktif=false`) dan transaksi menyimpan snapshot nama/harga | Riwayat tidak berubah saat menu diedit/dinonaktifkan. |

## 5. Ruang Lingkup Rilis

### 5.1 MVP v0.1
1. Katalog 3 lapis + seed menu (§7 R1)
2. Pemilihan item + topping per kategori (§7 R2)
3. Keranjang, catatan item, kuantitas, total (§7 R3)
4. Sumber pesanan di tempat / Order WA + open bill (§7 R4)
5. Pembayaran tunai & QRIS (QR statis ditampilkan di layar) (§7 R5, R6)
6. Struk digital + salin teks WA + antrean FIFO + nomor antrean (§7 R7)
7. Login admin/kasir; admin boleh operasi POS (§7 R8)
8. Batalkan order `BELUM_BAYAR` (alasan opsional) agar antrean tidak penuh order mati (§7 R9)
9. Dashboard admin ringkas: omzet hari ini/bulan ini dari transaksi `LUNAS` berdasarkan `paid_at`, jumlah transaksi, grafik 7 hari, dan 5 varian terlaris 30 hari (§7 R13 sebagai acuan isi)

### 5.2 Fase 2
- Shift: modal awal, tutup shift, carry-over, rekap, selisih kas
- Void transaksi `LUNAS` dengan alasan + audit
- Admin CRUD kategori/varian/topping + toggle `Tersedia/Habis`
- Rincian omzet per metode bayar + filter periode kustom
- Laporan topping terlaris (dashboard MVP baru menghitung varian)
- Riwayat rekap shift
- Halaman `/antrean` read-only untuk tablet/TV terpisah (opsional, data sudah tersedia)
- Lockout login 5×/15 menit dengan penyimpanan persisten

## 6. Alur Utama

### 6.1 Di tempat
1. Kasir membuka POS, memilih kategori, lalu mengetuk varian; item langsung masuk keranjang dengan qty 1.
2. Topping (opsional), qty, dan catatan diatur lewat tombol **Catatan** pada baris keranjang; total dihitung ulang otomatis.
3. Kasir memilih `Di tempat`, nama pemesan opsional, metode `TUNAI` atau `QRIS`.
4. Simpan → transaksi `LUNAS`, `paid_at` terisi, nomor antrean diberikan, status dapur `DIPROSES`.
5. Struk digital tampil; kasir dapat menyalin teks untuk WhatsApp.

### 6.2 Order WA lunas di muka
Sama seperti pesanan di tempat, tetapi sumber `Order_WA`, nama pemesan wajib, dan status `LUNAS` dengan metode `TUNAI`/`QRIS`.

### 6.3 Order WA bayar saat ambil (open bill)
1. Kasir membuat transaksi `Order_WA` dengan status `BELUM_BAYAR`; `paid_at` kosong.
2. Pesanan tetap masuk antrean dapur (`DIPROSES`).
3. Saat pelanggan tiba, kasir memilih **Bayar**, memilih metode, mengisi uang diterima bila tunai, lalu melunasi.
4. `status_bayar` menjadi `LUNAS`, `paid_at` diisi pada waktu pembayaran, bukan waktu pesanan dibuat.

### 6.4 Dapur & antrean
- Papan antrean menampilkan transaksi `DIPROSES` urut FIFO waktu dibuat, dengan nomor antrean, nama pemesan (jika ada), item/topping/catatan, dan status bayar.
- Kasir menandai `SELESAI`; transaksi pindah ke riwayat selesai hari ini tanpa mengubah status bayar.

## 7. Requirement Fungsional — MVP

### R1. Katalog & seed menu
1. Sistem menyimpan tiga lapis: `kategori_menu` → `varian_rasa` (harga) → `topping` (harga per kategori).
2. Seed awal:
   - **Pisang Kembung** — 8 varian: Original, Cokelat + Keju, Tiramisu, Kappucino, Strawberry, Taro, Greentie (Rp 10.000); Double Layer Cokelat + Keju (Rp 15.000). Topping: Keju Rp 0, Oreo Rp 2.000, Palm Sugar Rp 2.000, Cokelat Batang Parut Rp 5.000.
   - **Piscok Lumer** — 6 varian: Cokelat, Tiramisu, Kappucino, Strawberry, Taro, Greentie (Rp 10.000). Topping: Keju Rp 2.000, Oreo Rp 2.000, Palm Sugar Rp 2.000, Cokelat Batang Parut Rp 5.000.
   - **Pisang Pasir** — 6 varian: Tiramisu, Kappucino, Strawberry, Taro (Rp 10.000); Greentie (Rp 12.000); Cokelat + Keju (Rp 15.000). Topping: Meses Rp 2.000, Oreo Rp 2.000, Palm Sugar Rp 2.000, Cokelat Batang Parut Rp 5.000.
   - **Risol** — 5 varian: Mayo, Spicy, Ayam Suwir, Cokelat, Matcha (Rp 5.000), tanpa topping.
   - **Es Teh** — 1 varian: Es Teh (Rp 5.000), tanpa topping.
3. Varian/topping dengan `aktif=false` tidak dapat dipilih dan ditolak server.
4. Harga yang dipakai selalu harga di database, bukan nilai dari browser.

### R2. Pemilihan item
1. Varian yang tampil hanya milik kategori terpilih.
2. Mengetuk varian langsung menambahkan 1 item ke keranjang tanpa langkah konfirmasi.
3. Topping, qty, dan catatan diatur lewat dialog **Catatan** pada baris keranjang; kasir dapat memilih 0 hingga seluruh topping aktif kategori tersebut, satu topping maksimal sekali per item.
4. Subtotal item = (harga varian + jumlah harga topping terpilih) × qty; berubah <500 ms saat topping/qty diubah di dialog.
5. Item dengan varian, topping, dan catatan identik digabung qty-nya.
6. Kategori/varian `Habis` tidak dapat ditambahkan.

### R3. Keranjang
1. Keranjang menampilkan kategori, varian, topping, catatan (≤100 karakter), qty, harga satuan, subtotal.
2. Total transaksi = jumlah subtotal item; berubah <500 ms saat qty/hapus.
3. Qty <1 ditolak dengan pesan; nilai sebelumnya dipertahankan.
4. Mengosongkan keranjang mereset transaksi aktif dan menampilkan empty state.

### R4. Sumber pesanan
1. Pilihan `Di tempat` atau `Order_WA` per transaksi.
2. `Order_WA` wajib nama pemesan 1–50 karakter; status awal `LUNAS` atau `BELUM_BAYAR`.
3. `Walk_in` boleh tanpa nama; wajib `LUNAS` saat simpan.
4. Open bill (`BELUM_BAYAR`) dapat dilunasi dari daftar pesanan aktif; setelah lunas status dan `paid_at` diperbarui dan tidak dapat diubah kembali.

### R5. Pembayaran tunai
1. Input uang diterima kosong, maksimum Rp 999.999.999.
2. Jika uang ≥ total, kembalian dihitung dan ditampilkan.
3. Jika uang < total, tampilkan kekurangan dan nonaktifkan tombol konfirmasi.
4. Saat sukses, simpan `total`, `diterima`, `kembalian`, `paid_at`.

### R6. Pembayaran QRIS
1. Ketika QRIS dipilih, layar menampilkan **gambar QR statis** dari mitra beserta daftar item dan total; tanpa input uang atau kembalian.
2. Kasir mengonfirmasi pembayaran secara **manual** setelah pelanggan membayar; sistem mencatat `LUNAS`, metode `QRIS`, dan `paid_at`.
3. Gambar QR disimpan sebagai aset publik (mis. `public/qris.png`) dan dapat diganti tanpa mengubah kode. Sebelum aset tersedia, tampilkan placeholder yang jelas.
4. Total ≤0 ditolak.
5. Metode tidak dapat diubah setelah `LUNAS`.

### R7. Struk, nomor antrean, dan papan dapur
1. Setelah simpan, tampilkan struk: identitas outlet (*Jajanan Fooddd — Jl. Pettarani 2*), nomor antrean, sumber, nama pemesan, item/varian/topping/catatan, total, status bayar, metode (jika lunas), jam `HH:MM`.
2. Sediakan tombol **Salin teks struk** untuk dikirim via WhatsApp.
3. Nomor antrean berurutan per hari WITA, mulai 1, unik per tanggal; diberikan atomik saat transaksi dibuat.
4. Transaksi baru berstatus dapur `DIPROSES`; papan antrean mengurutkan FIFO berdasarkan `created_at`.
5. Menandai `SELESAI` memindahkan transaksi ke riwayat selesai hari ini; status bayar tidak berubah.
6. Papan antrean menampilkan indikator `LUNAS`/`BELUM BAYAR`.
7. Transaksi `DIBATALKAN` tidak tampil di antrean.
8. Papan antrean MVP berupa panel di POS. Halaman read-only terpisah untuk tablet/TV dapur disiapkan di fase 2; datanya sudah tersedia di MVP.

### R8. Autentikasi & otorisasi
1. Login username + password; akun `admin` dan `kasir`; password dari environment, minimal 12 karakter dan berbeda.
2. Sesi cookie bertanda tangan; belum login → redirect ke `/login`.
3. Kasir diarahkan ke POS; admin boleh membuka POS dan dashboard.
4. Kasir yang membuka halaman admin ditolak dengan pesan izin.
5. Logout menghapus sesi dan kembali ke login.
6. Lockout 5×/15 menit **tidak** termasuk MVP.

### R9. Pembatalan order belum bayar (MVP)
1. Hanya transaksi `BELUM_BAYAR` yang dapat dibatalkan.
2. Alasan opsional, maksimum 250 karakter.
3. Status menjadi `DIBATALKAN`; transaksi keluar dari antrean dan tidak dihitung pada laporan mana pun.
4. Transaksi `LUNAS` tidak dapat dibatalkan di MVP (void menyusul di fase 2).

## 8. Requirement Fungsional — Fase 2

### R10. Shift kasir
1. Tanpa shift aktif, POS meminta modal awal Rp 0–99.999.999 sebelum transaksi.
2. Simpan modal → shift aktif, catat waktu buka.
3. Setiap transaksi menyimpan `shift_dibuat_id`; setiap pembayaran menyimpan `shift_dibayar_id`.
4. Tutup shift meminta uang tunai fisik Rp 0–99.999.999; jika masih ada `BELUM_BAYAR`/`DIPROSES`, tampilkan peringatan; order tersebut carry-over ke shift berikutnya.
5. Rekap: modal awal, total `TUNAI` lunas, total `QRIS` lunas, total bersih, uang fisik, selisih = fisik − (modal + tunai lunas).
6. Rekap disimpan permanen; satu shift aktif pada satu waktu.

### R11. Void transaksi lunas
1. Admin (atau kasir pada shift yang sama) dapat void dengan alasan 1–250 karakter.
2. Simpan `voided_by`, `voided_at`, `void_reason`; status `DIBATALKAN`; keluarkan dari antrean dan omzet.
3. Aturan refund tunai dan pengaruhnya ke selisih kas harus ditampilkan sebelum konfirmasi.

### R12. Manajemen menu admin
1. CRUD kategori/varian/topping; nama unik per lingkup; nama ≤100 karakter; harga Rp 0–999.999.
2. Nonaktifkan (`aktif=false`) alih-alih hard delete; item nonaktif tidak bisa dipilih.
3. Perubahan harga hanya berlaku untuk transaksi baru; transaksi lama memakai snapshot.
4. Duplikasi nama ditolak dengan pesan jelas.

### R13. Laporan
1. Omzet harian/bulanan dari transaksi `LUNAS` berdasarkan `paid_at`, dirinci per metode.
2. Tampilkan jumlah transaksi lunas dan rata-rata; nol jika tidak ada.
3. Terlaris varian dan topping dari transaksi `LUNAS` (terlepas status dapur), maksimal 20, filter harian/bulanan/kustom 1–365 hari, default 30 hari.
4. Empty state jelas bila tidak ada data; error pemuatan data ditampilkan tanpa angka palsu.

### R14. Riwayat shift & lockout
1. Riwayat rekap shift urut waktu tutup terbaru; detail lengkap; selisih ≠0 diberi indikator visual.
2. Lockout login 5 kali gagal berturut-turut selama 15 menit, disimpan persisten.

## 9. Model Data

> Nama tabel mengikuti skema saat ini (Bahasa Indonesia, snake_case).

### 9.1 Tabel
- `kategori_menu`: `id`, `nama`, `urutan`, `aktif`, `created_at`
- `varian_rasa`: `id`, `kategori_id`, `nama`, `harga`, `aktif`, `created_at`
- `topping`: `id`, `kategori_id`, `nama`, `harga`, `aktif`, `created_at`
- `transaksi`: `id`, `nomor_antrean`, `tanggal_antrean`, `sumber`, `nama_pemesan`, `status_bayar`, `metode_bayar`, `total`, `diterima`, `kembalian`, `status_dapur`, `created_at`, `paid_at`, `selesai_at`, `created_by`, `shift_dibuat_id`, `shift_dibayar_id`, `voided_by`, `voided_at`, `void_reason`
- `transaksi_item`: `id`, `transaksi_id`, `varian_id`, `nama_kategori`, `nama_varian`, `harga_varian`, `qty`, `catatan`, `subtotal`
- `transaksi_item_topping`: `id`, `item_id`, `topping_id`, `nama_topping`, `harga`
- Fase 2: `shift` (`id`, `dibuka_oleh`, `modal_awal`, `dibuka_at`, `ditutup_oleh`, `uang_fisik`, `ditutup_at`, `selisih`)

### 9.2 Invariant
- `nomor_antrean` unik per (`tanggal_antrean`); dibuat atomik di transaksi database.
- `paid_at` wajib terisi jika `status_bayar = LUNAS`; wajib kosong jika `BELUM_BAYAR`.
- `metode_bayar` wajib terisi jika `LUNAS`; boleh kosong jika `BELUM_BAYAR`.
- Snapshot nama dan harga varian/topping disimpan di item; tidak boleh ikut berubah saat menu diedit.
- `total` dihitung ulang di server; nilai dari browser tidak dipercaya.
- `DIBATALKAN` tidak pernah dihitung di omzet, kas, atau antrean.

### 9.3 Operasi atomik (RPC)
- `buat_transaksi(p_items, p_sumber, p_nama, p_status_bayar, p_metode, p_diterima)`: validasi varian/topping aktif, hitung harga server-side, ambil nomor antrean, simpan transaksi + item + topping.
- `bayar_transaksi(p_id, p_metode, p_diterima)`: idempotent; set `LUNAS`, `paid_at`, kembalian.
- `batalkan_transaksi(p_id, p_alasan)`: hanya `BELUM_BAYAR`.

## 10. Aturan Bisnis & Edge Cases

1. **Waktu:** semua tanggal/jam memakai Asia/Makassar; nomor antrean reset pukul 00:00 WITA.
2. **Open bill lintas hari:** tetap `BELUM_BAYAR`, tetap di antrean; `paid_at` mengikuti hari pembayaran.
3. **Carry-over shift (fase 2):** `shift_dibuat_id` tetap shift lama, `shift_dibayar_id` shift saat dibayar; rekap kas memakai `shift_dibayar_id`.
4. **Stok:** tidak ada angka stok; ketersediaan hanya `Tersedia/Habis`.
5. **Pembatalan:** hanya `BELUM_BAYAR` di MVP; void `LUNAS` fase 2.
6. **Duplikasi:** nama kategori unik global; varian/topping unik dalam kategori.
7. **Pembulatan:** semua nominal Rupiah bulat; tidak ada desimal.
8. **Konkurensi:** dua perangkat boleh membuka POS; pembuatan nomor antrean dan pembayaran harus aman terhadap request bersamaan.

## 11. Non-Functional

- **Perangkat:** phone-first (390px) hingga desktop kasir; target sentuh ≥44px.
- **Browser:** Chrome/Safari versi terkini; tanpa IE.
- **Bahasa & format:** Bahasa Indonesia, Rupiah (`Rp 10.000`), WITA.
- **Performa:** subtotal <500 ms; tambah item <1 detik; simpan transaksi ≤3 detik pada koneksi wajar.
- **Keamanan:** service key Supabase hanya di server; RLS aktif; cookie sesi HttpOnly/SameSite; validasi ulang semua harga dan status di server.
- **Ketersediaan:** Supabase sebagai sumber data; tidak ada mode offline.
- **Backup:** mengandalkan backup Supabase; tidak ada ekspor manual di MVP.

## 12. Metrik Keberhasilan

- 100% transaksi booth tercatat di sistem (tidak ada buku manual).
- 0 transaksi dengan total/harga yang tidak cocok dengan database.
- Waktu input satu item <30 detik bagi kasir terlatih.
- Open bill yang belum lunas >24 jam <5% dari total order WA.
- Selisih kas shift (fase 2) dapat dijelaskan; tidak ada rekap yang hilang.

## 13. Rencana Implementasi

### Fase 0 — Fondasi
- Skema & seed: `supabase/migrations/2026-12-10-mvp-schema.sql` (jalankan di SQL Editor; tabel lama dipindah ke schema `legacy`).
- RPC atomik (`buat_transaksi`, `bayar_transaksi`, `batalkan_transaksi`, `selesaikan_transaksi`) + test.

### Fase 1 — MVP
- Katalog & pemilihan item, keranjang, sumber pesanan, pembayaran, struk, nomor antrean, papan dapur, auth, pembatalan order belum bayar.
- Uji end-to-end di 390px dan desktop.

### Fase 2 — Kas & laporan
- Shift + modal + carry-over + rekap.
- Void, laporan omzet/terlaris, admin CRUD menu, riwayat shift, lockout.

### Fase 3 — Penyempurnaan
- Audit performa, empty/error states, dokumentasi operator.

## 14. Keputusan Tambahan

1. **Stok:** toggle `Tersedia/Habis` per varian/topping. Tidak ada angka stok, pengurangan otomatis, atau peringatan menipis di MVP.
2. **Papan antrean:** panel di POS untuk MVP; halaman `/antrean` read-only untuk tablet/TV menyusul di fase 2.
3. **Ejaan seed:** mengikuti data operasional saat ini (Kappucino, Greentie, Piscok Lumer).
4. **QRIS:** gambar QR statis dari mitra ditampilkan di layar; konfirmasi pembayaran manual; aset dapat diganti tanpa mengubah kode.

Tidak ada pertanyaan terbuka yang menghambat Fase 0.

## 15. Definisi Selesai (MVP)

- Semua R1–R9 lulus acceptance criteria dan diuji di perangkat target.
- Transaksi di tempat dan open bill WA dapat dibuat, dibayar, dan ditampilkan struknya.
- Nomor antrean unik per hari dan urutan FIFO benar.
- Tidak ada perhitungan harga di klien yang dipercaya server.
- `npm test` dan build lulus; tidak ada error konsol pada alur utama.
