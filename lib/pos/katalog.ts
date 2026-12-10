import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { awalHariWITA } from "@/lib/waktu";
import type {
  Kategori,
  MetodeBayar,
  StatusBayar,
  StatusDapur,
  Sumber,
  TransaksiAntrean,
} from "./types";

type Db = Pick<SupabaseClient, "from">;

type VarianRow = { id: string; nama: string; harga: number | string; aktif: boolean };
type ToppingRow = { id: string; nama: string; harga: number | string; aktif: boolean };
type KatalogRow = {
  id: string;
  nama: string;
  urutan: number;
  varian_rasa?: VarianRow[] | null;
  topping?: ToppingRow[] | null;
};

type ItemToppingRow = { nama_topping: string; harga: number | string };
type ItemRow = {
  id: string;
  nama_kategori: string;
  nama_varian: string;
  harga_varian: number | string;
  qty: number;
  catatan: string | null;
  subtotal: number | string;
  transaksi_item_topping?: ItemToppingRow[] | null;
};
type TransaksiRow = {
  id: string;
  nomor_antrean: number;
  tanggal_antrean: string;
  sumber: Sumber;
  nama_pemesan: string | null;
  status_bayar: StatusBayar;
  metode_bayar: MetodeBayar | null;
  total: number | string;
  status_dapur: StatusDapur;
  created_at: string;
  paid_at: string | null;
  selesai_at: string | null;
  diterima: number | string | null;
  kembalian: number | string | null;
  transaksi_item?: ItemRow[] | null;
};

const KATALOG_SELECT =
  "id,nama,urutan,aktif,varian_rasa(id,nama,harga,aktif),topping(id,nama,harga,aktif)";

const TRANSAKSI_SELECT =
  "id,nomor_antrean,tanggal_antrean,sumber,nama_pemesan,status_bayar,metode_bayar,total,status_dapur,created_at,paid_at,selesai_at,diterima,kembalian," +
  "transaksi_item(id,nama_kategori,nama_varian,harga_varian,qty,catatan,subtotal,transaksi_item_topping(nama_topping,harga))";

function mapTransaksi(row: TransaksiRow): TransaksiAntrean {
  return {
    id: row.id,
    nomor_antrean: row.nomor_antrean,
    tanggal_antrean: row.tanggal_antrean,
    sumber: row.sumber,
    nama_pemesan: row.nama_pemesan,
    status_bayar: row.status_bayar,
    metode_bayar: row.metode_bayar,
    total: Number(row.total),
    status_dapur: row.status_dapur,
    created_at: row.created_at,
    paid_at: row.paid_at,
    selesai_at: row.selesai_at,
    diterima: row.diterima == null ? null : Number(row.diterima),
    kembalian: row.kembalian == null ? null : Number(row.kembalian),
    items: (row.transaksi_item ?? []).map((item) => ({
      id: item.id,
      nama_kategori: item.nama_kategori,
      nama_varian: item.nama_varian,
      harga_varian: Number(item.harga_varian),
      qty: item.qty,
      catatan: item.catatan,
      subtotal: Number(item.subtotal),
      topping: (item.transaksi_item_topping ?? []).map((topping) => ({
        nama: topping.nama_topping,
        harga: Number(topping.harga),
      })),
    })),
  };
}

export async function ambilKatalog(db: Db = getSupabase()): Promise<Kategori[]> {
  const { data, error } = await db
    .from("kategori_menu")
    .select(KATALOG_SELECT)
    .eq("aktif", true)
    .order("urutan");

  if (error) throw new Error(error.message);

  return ((data ?? []) as unknown as KatalogRow[]).map((kategori) => ({
    id: kategori.id,
    nama: kategori.nama,
    urutan: kategori.urutan,
    varian: (kategori.varian_rasa ?? [])
      .filter((varian) => varian.aktif)
      .map((varian) => ({
        id: varian.id,
        nama: varian.nama,
        harga: Number(varian.harga),
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    topping: (kategori.topping ?? [])
      .filter((topping) => topping.aktif)
      .map((topping) => ({
        id: topping.id,
        nama: topping.nama,
        harga: Number(topping.harga),
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id")),
  }));
}

export async function ambilAntreanHariIni(
  db: Db = getSupabase(),
): Promise<TransaksiAntrean[]> {
  const { data, error } = await db
    .from("transaksi")
    .select(TRANSAKSI_SELECT)
    .eq("status_dapur", "DIPROSES")
    .neq("status_bayar", "DIBATALKAN")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  return ((data ?? []) as unknown as TransaksiRow[]).map(mapTransaksi);
}

export async function ambilSelesaiHariIni(
  db: Db = getSupabase(),
): Promise<TransaksiAntrean[]> {
  const { data, error } = await db
    .from("transaksi")
    .select(TRANSAKSI_SELECT)
    .eq("status_dapur", "SELESAI")
    .neq("status_bayar", "DIBATALKAN")
    .gte("selesai_at", awalHariWITA())
    .order("selesai_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);

  return ((data ?? []) as unknown as TransaksiRow[]).map(mapTransaksi);
}
