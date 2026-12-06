export type Role = "admin" | "kasir";

export type Session = {
  role: Role;
  exp: number;
};

export type Produk = {
  id: string;
  nama: string;
  kategori: string | null;
  harga: number;
  stok: number;
};

export type TransaksiItem = {
  nama_produk: string;
  qty: number;
};

export type Transaksi = {
  id: string;
  total: number;
  metode_bayar: string;
  created_at: string;
  transaksi_item: TransaksiItem[];
};
