# Panduan Operator — POS Jajanan Fooddd (MVP)

**Berlaku untuk:** MVP v0.1
**Terakhir diperbarui:** 10 Desember 2026

## 1. Akses

- Buka aplikasi di browser (Chrome/Safari), lalu login.
- Akun: `admin` atau `kasir`. Password disimpan sebagai environment variable (`ADMIN_PASSWORD`, `KASIR_PASSWORD`); minta ke pemilik jika lupa.
- Admin dan kasir sama-sama boleh membuat transaksi. Hanya admin yang punya dashboard ringkasan; laporan lengkap (per metode, filter periode) menyusul di fase 2.

## 2. Dashboard Admin

Halaman ini hanya terbuka untuk akun `admin`; kasir yang membuka `/` langsung dialihkan ke POS.

- **Pendapatan hari ini / bulan ini** dihitung dari transaksi berstatus `LUNAS` berdasarkan waktu bayar (`paid_at`), bukan waktu pesanan dibuat. Order WA yang masih `BELUM_BAYAR` belum masuk omzet sampai ditandai lunas; order `DIBATALKAN` tidak pernah masuk.
- **Rata-rata transaksi** = omzet bulan ini dibagi jumlah transaksi lunas bulan ini.
- **Grafik 7 hari** memakai hari kalender WITA.
- **Produk terlaris** memakai 30 hari terakhir berdasarkan unit terjual (bukan omzet), maksimal 5 varian.
- Dashboard belum punya filter periode atau rincian per metode bayar; itu bagian fase 2. Untuk melihat antrean dan riwayat hari ini, buka **Kasir**.

## 3. Alur di tempat

1. Pilih kategori (Pisang Kembung, Piscok Lumer, Pisang Pasir, Risol, Es Teh).
2. Ketuk varian; item langsung masuk keranjang dengan jumlah 1.
3. Untuk topping, jumlah lain, atau catatan: tekan **Catatan** pada baris keranjang, atur (topping boleh lebih dari satu, harga mengikuti kategori), lalu **Simpan**.
4. Di panel Pembayaran: sumber **Di tempat**, metode **Tunai** atau **QRIS**.
   - Tunai: masukkan uang diterima; kembalian muncul otomatis.
   - QRIS: tunjukkan gambar QR, lalu konfirmasi setelah pelanggan membayar.
5. **Simpan transaksi**. Struk muncul dengan nomor antrean.
6. Tekan **Salin teks** untuk mengirim ringkasan ke WhatsApp pelanggan.

> Di layar kecil, bar bawah menampilkan jumlah item, total, dan tombol **Lanjut bayar** kapan pun keranjang berisi item.

## 4. Alur Order WA

**Sudah bayar (transfer/QRIS):**
1. Input item seperti pesanan di tempat.
2. Pilih sumber **Order WA**, isi nama pemesan.
3. Status **Lunas sekarang**, pilih metode, lalu simpan.

**Bayar saat ambil (open bill):**
1. Input item, pilih **Order WA**, isi nama pemesan.
2. Pilih **Bayar saat ambil**, lalu **Simpan open bill**.
3. Pesanan tetap masuk antrean masak dengan badge `BELUM BAYAR`.
4. Saat pelanggan tiba, tekan **Bayar** pada baris antrean, pilih metode, lalu **Tandai lunas**.

## 5. Antrean Masak

- Pesanan baru otomatis masuk **Antrean masak**, urut waktu masuk (FIFO).
- Setiap baris menampilkan nomor antrean, sumber/nama pemesan, item + topping + catatan, total, dan status bayar.
- Tekan **Selesai** setelah pesanan diserahkan. Pesanan pindah ke **Selesai hari ini**.
- Nomor antrean reset setiap hari (WITA). Jika masih ada pesanan dari hari sebelumnya, nomornya diberi tanggal (contoh `#12 · 09/12`).

## 6. Membatalkan Order Belum Bayar

- Hanya order `BELUM BAYAR` yang bisa dibatalkan.
- Tekan **Batalkan**, isi alasan (opsional, maksimal 250 karakter).
- Order hilang dari antrean dan tidak dihitung di laporan. Transaksi yang sudah lunas belum bisa di-void di MVP.

## 7. Mengganti Gambar QRIS

1. Minta gambar QRIS resmi dari mitra.
2. Simpan sebagai `public/qris.svg` (ganti file placeholder yang ada).
3. Refresh halaman kasir. Tidak perlu mengubah kode.

## 8. Batasan MVP

- Belum ada shift, modal awal, dan rekap kas (fase 2).
- Dashboard baru menampilkan ringkasan; rincian omzet per metode bayar, filter periode, topping terlaris, dan riwayat shift menyusul (fase 2).
- Belum ada void untuk transaksi lunas (fase 2).
- Tidak ada stok angka; ketersediaan hanya `Tersedia/Habis` yang diatur admin lewat database/menu (CRUD admin menyusul).
- Tidak ada printer fisik; struk berupa teks yang bisa disalin.

## 9. Jika Data Gagal

- Pastikan koneksi internet booth stabil.
- Jika muncul pesan “Tidak dapat menghubungi server”, coba lagi setelah beberapa detik. Jangan menutup struk sebelum transaksi tersimpan.
- Jika transaksi tersimpan tetapi tidak muncul di antrean, refresh halaman.
- Jika masalah berlanjut, hubungi pengelola teknis dan sertakan waktu kejadian + nomor antrean.
