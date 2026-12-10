export type Sumber = "WALK_IN" | "ORDER_WA";
export type StatusBayar = "LUNAS" | "BELUM_BAYAR" | "DIBATALKAN";
export type MetodeBayar = "TUNAI" | "QRIS";
export type StatusDapur = "DIPROSES" | "SELESAI";

export type Varian = {
  id: string;
  nama: string;
  harga: number;
};

export type Topping = {
  id: string;
  nama: string;
  harga: number;
};

export type Kategori = {
  id: string;
  nama: string;
  urutan: number;
  varian: Varian[];
  topping: Topping[];
};

export type ItemMasuk = {
  varian_id: string;
  qty: number;
  catatan?: string;
  toppings: string[];
};

export type TransaksiMasuk = {
  items: ItemMasuk[];
  sumber: Sumber;
  nama_pemesan?: string;
  status_bayar: "LUNAS" | "BELUM_BAYAR";
  metode?: MetodeBayar;
  diterima?: number;
};

export type HasilTransaksi = {
  id: string;
  nomor_antrean: number;
  total: number;
  kembalian: number | null;
  status_bayar: StatusBayar;
  paid_at: string | null;
};

export type ItemTransaksi = {
  id: string;
  nama_kategori: string;
  nama_varian: string;
  harga_varian: number;
  qty: number;
  catatan: string | null;
  subtotal: number;
  topping: { nama: string; harga: number }[];
};

export type TransaksiAntrean = {
  id: string;
  nomor_antrean: number;
  tanggal_antrean: string;
  sumber: Sumber;
  nama_pemesan: string | null;
  status_bayar: StatusBayar;
  metode_bayar: MetodeBayar | null;
  total: number;
  status_dapur: StatusDapur;
  created_at: string;
  paid_at: string | null;
  selesai_at?: string | null;
  diterima?: number | null;
  kembalian?: number | null;
  items: ItemTransaksi[];
};
