export type Hasil<T> = { ok: true; nilai: T } | { ok: false; error: string };

export type ProdukBaru = {
  nama: string;
  kategori: string | null;
  harga: number;
  stok: number;
};

function teks(form: FormData, kunci: string): string {
  return String(form.get(kunci) ?? "").trim();
}

function bilanganBulat(nilai: string): number | null {
  if (!/^-?\d+$/.test(nilai)) return null;
  return Number(nilai);
}

export function parseProduk(form: FormData): Hasil<ProdukBaru> {
  const nama = teks(form, "nama");
  if (!nama) return { ok: false, error: "Nama produk wajib diisi." };

  const hargaMentah = teks(form, "harga");
  const harga = bilanganBulat(hargaMentah);
  if (harga === null) return { ok: false, error: "Harga jual harus berupa angka." };
  if (harga < 0) return { ok: false, error: "Harga jual tidak boleh negatif." };

  const stokMentah = teks(form, "stok") || "0";
  const stok = bilanganBulat(stokMentah);
  if (stok === null) return { ok: false, error: "Stok awal harus berupa angka." };
  if (stok < 0) return { ok: false, error: "Stok awal tidak boleh negatif." };

  const kategori = teks(form, "kategori");

  return { ok: true, nilai: { nama, kategori: kategori || null, harga, stok } };
}

export function parseTambahStok(form: FormData): Hasil<number> {
  const tambah = bilanganBulat(teks(form, "tambah"));
  if (tambah === null) return { ok: false, error: "Jumlah stok harus berupa angka." };
  if (tambah <= 0) return { ok: false, error: "Jumlah stok harus lebih dari nol." };
  return { ok: true, nilai: tambah };
}
