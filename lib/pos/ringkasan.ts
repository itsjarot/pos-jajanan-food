import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { awalBulanWITA, awalHariWITA } from "@/lib/waktu";

type Db = Pick<SupabaseClient, "from">;

export type BarisLunas = { total: number | string; paid_at: string };
export type BarisItemTerjual = {
  nama_kategori: string;
  nama_varian: string;
  qty: number;
};
export type TitikGrafik = { label: string; tanggal: string; total: number };

export type Ringkasan = {
  omzetHari: number;
  transaksiHari: number;
  omzetBulan: number;
  transaksiBulan: number;
  rataBulan: number;
  deltaHari: { nilai: number; persen: number | null; kemarin: number };
  grafik: TitikGrafik[];
  terlaris: { nama: string; qty: number }[];
};

const WITA_OFFSET_MS = 8 * 60 * 60 * 1000;
const UKURAN_HALAMAN = 1000;

type HasilHalaman = {
  data: unknown[] | null;
  error: { message: string } | null;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function tanggalDari(date: Date): string {
  const wita = new Date(date.getTime() + WITA_OFFSET_MS);
  return `${wita.getUTCFullYear()}-${pad(wita.getUTCMonth() + 1)}-${pad(wita.getUTCDate())}`;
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
    const waktu = new Date(baris.paid_at);
    if (Number.isNaN(waktu.getTime())) continue;

    const nilai = Number(baris.total);
    const tanggal = tanggalDari(waktu);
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
    const tanggalStr = tanggal.toISOString().slice(0, 10);
    const [, bulan, hari] = tanggalStr.split("-");
    return {
      label: `${hari}/${bulan}`,
      tanggal: tanggalStr,
      total: perHari.get(tanggalStr) ?? 0,
    };
  });

  const kemarin = new Date(dasar);
  kemarin.setUTCDate(kemarin.getUTCDate() - 1);
  const omzetKemarin = perHari.get(kemarin.toISOString().slice(0, 10)) ?? 0;
  const nilaiDelta = omzetHari - omzetKemarin;

  const terjual = new Map<string, number>();
  for (const baris of item) {
    const kunci = `${baris.nama_kategori}\u0000${baris.nama_varian}`;
    terjual.set(kunci, (terjual.get(kunci) ?? 0) + baris.qty);
  }

  const terlaris = Array.from(terjual.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "id"))
    .slice(0, 5)
    .map(([kunci, qty]) => {
      const [kategori, varian] = kunci.split("\u0000");
      return {
        nama: kategori === varian ? varian : `${kategori} · ${varian}`,
        qty,
      };
    });

  return {
    omzetHari,
    transaksiHari,
    omzetBulan,
    transaksiBulan,
    rataBulan: transaksiBulan ? Math.floor(omzetBulan / transaksiBulan) : 0,
    deltaHari: {
      nilai: nilaiDelta,
      persen: omzetKemarin > 0 ? Math.round((nilaiDelta / omzetKemarin) * 100) : null,
      kemarin: omzetKemarin,
    },
    grafik,
    terlaris,
  };
}

async function ambilSemuaHalaman<T>(
  halaman: (dari: number, sampai: number) => PromiseLike<HasilHalaman>,
): Promise<T[]> {
  const baris: T[] = [];

  for (let mulai = 0; ; mulai += UKURAN_HALAMAN) {
    const { data, error } = await halaman(mulai, mulai + UKURAN_HALAMAN - 1);
    if (error) throw new Error(error.message);
    if (data === null) throw new Error("Data ringkasan tidak tersedia");

    baris.push(...(data as T[]));
    if (data.length < UKURAN_HALAMAN) return baris;
  }
}

export async function ambilRingkasan(db: Db = getSupabase()): Promise<Ringkasan> {
  const sejak = awalHariWITA(6) < awalBulanWITA() ? awalHariWITA(6) : awalBulanWITA();

  const [transaksi, item] = await Promise.all([
    ambilSemuaHalaman<BarisLunas>((dari, sampai) =>
      db
        .from("transaksi")
        .select("total,paid_at")
        .eq("status_bayar", "LUNAS")
        .gte("paid_at", sejak)
        .order("paid_at", { ascending: true })
        .order("id", { ascending: true })
        .range(dari, sampai),
    ),
    ambilSemuaHalaman<BarisItemTerjual>((dari, sampai) =>
      db
        .from("transaksi_item")
        .select("nama_kategori,nama_varian,qty,transaksi!inner(status_bayar,paid_at)")
        .eq("transaksi.status_bayar", "LUNAS")
        .gte("transaksi.paid_at", awalHariWITA(29))
        .order("id", { ascending: true })
        .range(dari, sampai),
    ),
  ]);

  return ringkasDari(transaksi, item, new Date());
}
