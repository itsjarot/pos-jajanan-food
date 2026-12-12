-- ---------------------------------------------------------------------------
-- Migrasi: Piscok Lumer tampil lebih dulu daripada Pisang Kembung.
--
-- Chip kategori di halaman kasir mengikuti kolom urutan. Jalankan di Supabase
-- SQL editor setelah migrasi WITA.
-- ---------------------------------------------------------------------------

update public.kategori_menu set urutan = 1 where nama = 'Piscok Lumer';
update public.kategori_menu set urutan = 2 where nama = 'Pisang Kembung';
