# Panduan Operator — POS Jajanan Fooddd (MVP)

**Berlaku untuk:** MVP v0.1
**Terakhir diperbarui:** 10 Desember 2026

## 1. Akses

- Buka aplikasi di browser (Chrome/Safari), lalu login.
- Akun: `admin` atau `kasir`. Password disimpan sebagai environment variable (`ADMIN_PASSWORD`, `KASIR_PASSWORD`); minta ke pemilik jika lupa.
- Admin dan kasir sama-sama boleh membuat transaksi. Hanya admin yang nanti akan memakai panel laporan (fase 2).

## 2. Alur Walk-in

1. Pilih kategori (Pisang Kembung, Piscok Lumer, Pisang Pasir, Risol, Es Teh).
2. Pilih varian.
3. Pilih topping bila ada (boleh lebih dari satu; harga mengikuti kategori).
4. Atur jumlah dan isi catatan bila perlu, lalu **Tambah ke keranjang**.
5. Di panel Pembayaran: sumber **Walk-in**, metode **Tunai** atau **QRIS**.
   - Tunai: masukkan uang diterima; kembalian muncul otomatis.
   - QRIS: tunjukkan gambar QR, lalu konfirmasi setelah pelanggan membayar.
6. **Simpan transaksi**. Struk muncul dengan nomor antrean.
7. Tekan **Salin teks** untuk mengirim ringkasan ke WhatsApp pelanggan.

## 3. Alur Order WA

**Sudah bayar (transfer/QRIS):**
1. Input item seperti walk-in.
2. Pilih sumber **Order WA**, isi nama pemesan.
3. Status **Lunas sekarang**, pilih metode, lalu simpan.

**Bayar saat ambil (open bill):**
1. Input item, pilih **Order WA**, isi nama pemesan.
2. Pilih **Bayar saat ambil**, lalu **Simpan open bill**.
3. Pesanan tetap masuk antrean masak dengan badge `BELUM BAYAR`.
4. Saat pelanggan tiba, tekan **Bayar** pada baris antrean, pilih metode, lalu **Tandai lunas**.

## 4. Antrean Masak

- Pesanan baru otomatis masuk **Antrean masak**, urut waktu masuk (FIFO).
- Setiap baris menampilkan nomor antrean, sumber/nama pemesan, item + topping + catatan, total, dan status bayar.
- Tekan **Selesai** setelah pesanan diserahkan. Pesanan pindah ke **Selesai hari ini**.
- Nomor antrean reset setiap hari (WIB). Jika masih ada pesanan dari hari sebelumnya, nomornya diberi tanggal (contoh `#12 · 09/12`).

## 5. Membatalkan Order Belum Bayar

- Hanya order `BELUM BAYAR` yang bisa dibatalkan.
- Tekan **Batalkan**, isi alasan (opsional, maksimal 250 karakter).
- Order hilang dari antrean dan tidak dihitung di laporan. Transaksi yang sudah lunas belum bisa di-void di MVP.

## 6. Mengganti Gambar QRIS

1. Minta gambar QRIS resmi dari mitra.
2. Simpan sebagai `public/qris.svg` (ganti file placeholder yang ada).
3. Refresh halaman kasir. Tidak perlu mengubah kode.

## 7. Batasan MVP

- Belum ada shift, modal awal, dan rekap kas (fase 2).
- Belum ada laporan omzet/terlaris dan riwayat shift (fase 2).
- Belum ada void untuk transaksi lunas (fase 2).
- Tidak ada stok angka; ketersediaan hanya `Tersedia/Habis` yang diatur admin lewat database/menu (CRUD admin menyusul).
- Tidak ada printer fisik; struk berupa teks yang bisa disalin.

## 8. Jika Data Gagal

- Pastikan koneksi internet booth stabil.
- Jika muncul pesan “Tidak dapat menghubungi server”, coba lagi setelah beberapa detik. Jangan menutup struk sebelum transaksi tersimpan.
- Jika transaksi tersimpan tetapi tidak muncul di antrean, refresh halaman.
- Jika masalah berlanjut, hubungi pengelola teknis dan sertakan waktu kejadian + nomor antrean.
