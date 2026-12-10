import { hitungSubtotal } from "./harga";
import type { ItemKeranjang } from "./keranjang";
import type {
  ItemTransaksi,
  MetodeBayar,
  StatusBayar,
  Sumber,
  TransaksiAntrean,
} from "./types";

export type BarisStruk = {
  key: string;
  nama: string;
  qty: number;
  hargaSatuan: number;
  topping: { nama: string; harga: number }[];
  catatan: string | null;
  subtotal: number;
};

export type StrukData = {
  nomorAntrean: number;
  sumber: Sumber;
  namaPemesan: string | null;
  statusBayar: StatusBayar;
  metode: MetodeBayar | null;
  total: number;
  masukPada: string;
  lunasPada: string | null;
  selesaiPada: string | null;
  diterima: number | null;
  kembalian: number | null;
  items: BarisStruk[];
};

type TransaksiBaru = {
  nomorAntrean: number;
  total: number;
  items: ItemKeranjang[];
  sumber: Sumber;
  namaPemesan: string | null;
  statusBayar: StatusBayar;
  metode: MetodeBayar | null;
  diterima?: number | null;
  kembalian?: number | null;
  lunasPada?: string | null;
  waktu: string;
};

export function strukDariKeranjang(transaksi: TransaksiBaru): StrukData {
  const items = transaksi.items.map((item) => ({
    key: item.key,
    nama: item.varianNama,
    qty: item.qty,
    hargaSatuan: item.hargaVarian,
    topping: item.topping.map((topping) => ({
      nama: topping.nama,
      harga: topping.harga,
    })),
    catatan: item.catatan || null,
    subtotal: hitungSubtotal(
      item.hargaVarian,
      item.topping.map((topping) => topping.harga),
      item.qty,
    ),
  }));

  const diterima = transaksi.diterima ?? null;
  const kembalian =
    transaksi.kembalian !== undefined
      ? transaksi.kembalian
      : diterima !== null && diterima >= transaksi.total
        ? diterima - transaksi.total
        : null;

  return {
    nomorAntrean: transaksi.nomorAntrean,
    sumber: transaksi.sumber,
    namaPemesan: transaksi.namaPemesan,
    statusBayar: transaksi.statusBayar,
    metode: transaksi.metode,
    total: transaksi.total,
    masukPada: transaksi.waktu,
    lunasPada:
      transaksi.lunasPada !== undefined
        ? transaksi.lunasPada
        : transaksi.statusBayar === "LUNAS"
          ? transaksi.waktu
          : null,
    selesaiPada: null,
    diterima,
    kembalian,
    items,
  };
}

function barisDariTransaksi(item: ItemTransaksi): BarisStruk {
  return {
    key: item.id,
    nama: item.nama_varian,
    qty: item.qty,
    hargaSatuan: item.harga_varian,
    topping: item.topping,
    catatan: item.catatan,
    subtotal: item.subtotal,
  };
}

export function strukDariTransaksi(transaksi: TransaksiAntrean): StrukData {
  return {
    nomorAntrean: transaksi.nomor_antrean,
    sumber: transaksi.sumber,
    namaPemesan: transaksi.nama_pemesan,
    statusBayar: transaksi.status_bayar,
    metode: transaksi.metode_bayar,
    total: transaksi.total,
    masukPada: transaksi.created_at,
    lunasPada: transaksi.paid_at,
    selesaiPada: transaksi.selesai_at ?? null,
    diterima: transaksi.diterima ?? null,
    kembalian: transaksi.kembalian ?? null,
    items: transaksi.items.map(barisDariTransaksi),
  };
}
