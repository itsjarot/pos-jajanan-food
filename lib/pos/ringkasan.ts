import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { awalBulanWIB, awalHariWIB } from "@/lib/waktu";

type Db = Pick<SupabaseClient, "from">;

export type BarisLunas = { total: number | string; paid_at: string };
export type BarisItemTerjual = { nama_varian: string; qty: number };
export type TitikGrafik = { label: string; tanggal: string; total: number };

export type Ringkasan = {
  omzetHari: number;
  transaksiHari: number;
  omzetBulan: number;
  transaksiBulan: number;
  rataBulan: number;
  grafik: TitikGrafik[];
  terlaris: { nama: string; qty: number }[];
};

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function tanggalDari(date: Date): string {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  return `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())}`;
}

export function ringkasDari(
  transaksi: BarisLunas[],
  item: BarisItemTerjual[],
  sekarang: Date,
): Ringkasan {
  const hariIni = tanggalDari(sekarang);
  const bulanIni = hariIni.slice(0, 7);

  const perHari = new Map<string, number>();
  let omzetHari = 0;
  let transaksiHari = 0;
  let omzetBulan = 0;
  let transaksiBulan = 0;

  for (const baris of transaksi) {
    const nilai = Number(baris.total);
    const tanggal = tanggalDari(new Date(baris.paid_at));
    perHari.set(tanggal, (perHari.get(tanggal) ?? 0) + nilai);

    if (tanggal === hariIni) {
      omzetHari += nilai;
      transaksiHari += 1;
    }
    if (tanggal.startsWith(bulanIni)) {
      omzetBulan += nilai;
      transaksiBulan += 1;
    }
  }

  const dasar = new Date(`${hariIni}T00:00:00Z`);
  const grafik = Array.from({ length: 7 }, (_, index) => {
    const tanggal = new Date(dasar);
    tanggal.setUTCDate(tanggal.getUTCDate() - (6 - index));
    const tanggalWib = new Date(tanggal.getTime() - WIB_OFFSET_MS);
    const tanggalStr = tanggalDari(tanggalWib);
    const [, bulan, hari] = tanggalStr.split("-");
    return {
      label: `${hari}/${bulan}`,
      tanggal: tanggalStr,
      total: perHari.get(tanggalStr) ?? 0,
    };
  });

  const terjual = new Map<string, number>();
  for (const baris of item) {
    terjual.set(baris.nama_varian, (terjual.get(baris.nama_varian) ?? 0) + baris.qty);
  }

  const terlaris = Array.from(terjual.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "id"))
    .slice(0, 5)
    .map(([nama, qty]) => ({ nama, qty }));

  return {
    omzetHari,
    transaksiHari,
    omzetBulan,
    transaksiBulan,
    rataBulan: transaksiBulan ? Math.floor(omzetBulan / transaksiBulan) : 0,
    grafik,
    terlaris,
  };
}

export async function ambilRingkasan(db: Db = getSupabase()): Promise<Ringkasan> {
  const sejak = awalHariWIB(6) < awalBulanWIB() ? awalHariWIB(6) : awalBulanWIB();

  const transaksi = await db
    .from("transaksi")
    .select("total,paid_at")
    .eq("status_bayar", "LUNAS")
    .gte("paid_at", sejak);

  if (transaksi.error) throw new Error(transaksi.error.message);

  const item = await db
    .from("transaksi_item")
    .select("nama_varian,qty,transaksi!inner(status_bayar,paid_at)")
    .eq("transaksi.status_bayar", "LUNAS")
    .gte("transaksi.paid_at", awalHariWIB(29));

  if (item.error) throw new Error(item.error.message);

  return ringkasDari(
    (transaksi.data ?? []) as BarisLunas[],
    (item.data ?? []) as BarisItemTerjual[],
    new Date(),
  );
}
