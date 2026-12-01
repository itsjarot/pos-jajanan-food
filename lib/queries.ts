import { angka } from "./format";
import { awalBulan, awalHari, tanggalWib } from "./waktu";

export type BarisTransaksi = { total: string | number; created_at: string };

export type Ringkasan = {
  pendapatanHari: number;
  transaksiHari: number;
  pendapatanBulan: number;
  transaksiBulan: number;
};

function labelTanggal(wib: string): string {
  return `${wib.slice(8, 10)}/${wib.slice(5, 7)}`;
}

export function susunGrafik(rows: BarisTransaksi[], now: Date) {
  const perHari = new Map<string, number>();
  for (const r of rows) {
    const kunci = tanggalWib(new Date(r.created_at));
    perHari.set(kunci, (perHari.get(kunci) ?? 0) + angka(r.total));
  }

  const grafik: { label: string; total: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const tanggal = tanggalWib(awalHari(now, i));
    grafik.push({ label: labelTanggal(tanggal), total: perHari.get(tanggal) ?? 0 });
  }
  return grafik;
}

export function ringkas(rows: BarisTransaksi[], now: Date): Ringkasan {
  const batasHari = awalHari(now).getTime();
  const batasBulan = awalBulan(now).getTime();

  const hasil: Ringkasan = {
    pendapatanHari: 0,
    transaksiHari: 0,
    pendapatanBulan: 0,
    transaksiBulan: 0,
  };

  for (const r of rows) {
    const waktu = new Date(r.created_at).getTime();
    const total = angka(r.total);
    if (waktu >= batasBulan) {
      hasil.pendapatanBulan += total;
      hasil.transaksiBulan += 1;
    }
    if (waktu >= batasHari) {
      hasil.pendapatanHari += total;
      hasil.transaksiHari += 1;
    }
  }

  return hasil;
}

/** PostgREST memotong hasil di 1000 baris; ambil per halaman sampai habis. */
export async function kumpulkanSemua<T>(
  ambil: (
    dari: number,
    sampai: number,
  ) => Promise<{ data: T[] | null; error: { message: string } | null }>,
  ukuran = 1000,
): Promise<T[]> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += ukuran) {
    const { data, error } = await ambil(dari, dari + ukuran - 1);
    if (error) throw new Error(error.message);
    const baris = data ?? [];
    hasil.push(...baris);
    if (baris.length < ukuran) break;
  }
  return hasil;
}

export function urutkanTerlaris(
  items: { nama_produk: string; qty: number }[],
  batas = 5,
): [string, number][] {
  const perProduk = new Map<string, number>();
  for (const it of items) {
    perProduk.set(it.nama_produk, (perProduk.get(it.nama_produk) ?? 0) + Number(it.qty));
  }
  return [...perProduk.entries()].sort((a, b) => b[1] - a[1]).slice(0, batas);
}

/** Baca-saja: dipakai dashboard, tidak menulis apa pun. */
export async function ambilRingkasan(now = new Date()) {
  const { db } = await import("./supabase");
  const mulai = new Date(Math.min(awalBulan(now).getTime(), awalHari(now, 6).getTime()));

  const rows = await kumpulkanSemua<BarisTransaksi>(async (dari, sampai) => {
    const jawab = await db()
      .from("transaksi")
      .select("total,created_at")
      .gte("created_at", mulai.toISOString())
      .order("created_at", { ascending: false })
      .range(dari, sampai);
    return jawab;
  });

  const items = await kumpulkanSemua<{ nama_produk: string; qty: number }>(async (dari, sampai) => {
    const jawab = await db().from("transaksi_item").select("nama_produk,qty").range(dari, sampai);
    return jawab;
  });

  return {
    grafik: susunGrafik(rows, now),
    ...ringkas(rows, now),
    terlaris: urutkanTerlaris(items),
  };
}
