import { describe, expect, it } from "vitest";
import { awalBulanWITA, awalHariWITA } from "@/lib/waktu";
import { ambilRingkasan, ringkasDari } from "@/lib/pos/ringkasan";

type Call = { method: string; args: unknown[] };

function fakeDb(
  dataByTable: Record<string, unknown[] | null>,
  error: { message: string } | null = null,
) {
  const calls: Call[] = [];

  const from = (nama: string) => {
    calls.push({ method: "from", args: [nama] });
    let dari = 0;
    let sampai = Number.POSITIVE_INFINITY;

    const chain: Record<string, unknown> = {};
    for (const method of ["select", "eq", "gte", "in", "order", "limit"]) {
      chain[method] = (...args: unknown[]) => {
        calls.push({ method, args });
        return chain;
      };
    }

    chain.range = (from: number, to: number) => {
      calls.push({ method: "range", args: [from, to] });
      dari = from;
      sampai = to;
      return chain;
    };

    chain.then = (
      resolve: (value: unknown) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => {
      const isi = dataByTable[nama] ?? null;
      const data = isi === null ? null : isi.slice(dari, sampai + 1);
      return Promise.resolve({ data, error }).then(resolve, reject);
    };

    return chain;
  };

  return { db: { from } as never, calls };
}

const SEKARANG = new Date("2026-12-10T10:00:00+08:00");

describe("ringkasDari", () => {
  it("mengembalikan nol dan grafik kosong saat belum ada transaksi", () => {
    const hasil = ringkasDari([], [], SEKARANG);

    expect(hasil).toMatchObject({
      omzetHari: 0,
      transaksiHari: 0,
      omzetBulan: 0,
      transaksiBulan: 0,
      rataBulan: 0,
      terlaris: [],
    });
    expect(hasil.grafik).toHaveLength(7);
    expect(hasil.grafik.every((titik) => titik.total === 0)).toBe(true);
    expect(hasil.deltaHari).toEqual({ nilai: 0, persen: null, kemarin: 0 });
  });

  it("membandingkan omzet hari ini dengan kemarin", () => {
    const hasil = ringkasDari(
      [
        { total: "15000", paid_at: "2026-12-10T09:00:00+08:00" },
        { total: "10000", paid_at: "2026-12-09T09:00:00+08:00" },
      ],
      [],
      SEKARANG,
    );

    expect(hasil.deltaHari).toEqual({
      nilai: 5000,
      persen: 50,
      kemarin: 10000,
    });
  });

  it("menandai penurunan dan kemarin tanpa penjualan", () => {
    const turun = ringkasDari(
      [
        { total: "8000", paid_at: "2026-12-10T09:00:00+08:00" },
        { total: "10000", paid_at: "2026-12-09T09:00:00+08:00" },
      ],
      [],
      SEKARANG,
    );
    expect(turun.deltaHari).toEqual({ nilai: -2000, persen: -20, kemarin: 10000 });

    const tanpaKemarin = ringkasDari(
      [{ total: "8000", paid_at: "2026-12-10T09:00:00+08:00" }],
      [],
      SEKARANG,
    );
    expect(tanpaKemarin.deltaHari).toEqual({
      nilai: 8000,
      persen: null,
      kemarin: 0,
    });
  });

  it("memisahkan omzet hari ini, bulan ini, dan bulan lalu", () => {
    const hasil = ringkasDari(
      [
        { total: "10000", paid_at: "2026-12-10T09:00:00+08:00" },
        { total: "5000", paid_at: "2026-12-10T08:00:00+08:00" },
        { total: "2000", paid_at: "2026-12-09T23:59:00+08:00" },
        { total: "99999", paid_at: "2026-11-30T23:59:00+08:00" },
      ],
      [],
      SEKARANG,
    );

    expect(hasil.omzetHari).toBe(15000);
    expect(hasil.transaksiHari).toBe(2);
    expect(hasil.omzetBulan).toBe(17000);
    expect(hasil.transaksiBulan).toBe(3);
    expect(hasil.rataBulan).toBe(5666);
  });

  it("memakai tanggal WITA untuk transaksi malam UTC", () => {
    // 2026-12-09T18:00Z = 10 Des 2026 01:00 WITA
    const hasil = ringkasDari(
      [{ total: 25000, paid_at: "2026-12-09T18:00:00Z" }],
      [],
      SEKARANG,
    );

    expect(hasil.omzetHari).toBe(25000);
    expect(hasil.transaksiHari).toBe(1);
    expect(hasil.grafik[6]).toEqual({
      label: "10/12",
      tanggal: "2026-12-10",
      total: 25000,
    });
  });

  it("memasukkan transaksi 1 Desember dini hari WITA ke bulan berjalan", () => {
    // 2026-11-30T17:00Z = 1 Des 2026 00:00 WITA
    const hasil = ringkasDari(
      [{ total: 40000, paid_at: "2026-11-30T17:00:00Z" }],
      [],
      SEKARANG,
    );

    expect(hasil.omzetHari).toBe(0);
    expect(hasil.omzetBulan).toBe(40000);
    expect(hasil.transaksiBulan).toBe(1);
  });

  it("menempatkan transaksi ke bucket 7 hari dengan label dd/mm", () => {
    const hasil = ringkasDari(
      [
        { total: 15000, paid_at: "2026-12-10T09:00:00+08:00" },
        { total: 2000, paid_at: "2026-12-04T21:00:00+08:00" },
      ],
      [],
      SEKARANG,
    );

    expect(hasil.grafik[6]).toEqual({ label: "10/12", tanggal: "2026-12-10", total: 15000 });
    expect(hasil.grafik[0]).toEqual({ label: "04/12", tanggal: "2026-12-04", total: 2000 });
  });

  it("tidak mengulang nama kategori yang sama dengan varian", () => {
    const hasil = ringkasDari(
      [],
      [{ nama_kategori: "Es Teh", nama_varian: "Es Teh", qty: 2 }],
      SEKARANG,
    );

    expect(hasil.terlaris).toEqual([{ nama: "Es Teh", qty: 2 }]);
  });

  it("menggabungkan varian sama dan mengambil lima terlaris", () => {
    const hasil = ringkasDari(
      [],
      [
        { nama_kategori: "Pisang Kembung", nama_varian: "Original", qty: 2 },
        { nama_kategori: "Pisang Kembung", nama_varian: "Original", qty: 1 },
        { nama_kategori: "Pisang Kembung", nama_varian: "Taro", qty: 3 },
        { nama_kategori: "Pisang Kembung", nama_varian: "Keju", qty: 1 },
        { nama_kategori: "Pisang Kembung", nama_varian: "Cokelat", qty: 1 },
        { nama_kategori: "Pisang Kembung", nama_varian: "Matcha", qty: 1 },
        { nama_kategori: "Pisang Kembung", nama_varian: "Strawberry", qty: 1 },
      ],
      SEKARANG,
    );

    expect(hasil.terlaris).toHaveLength(5);
    expect(hasil.terlaris[0]).toEqual({ nama: "Pisang Kembung · Original", qty: 3 });
    expect(hasil.terlaris[1]).toEqual({ nama: "Pisang Kembung · Taro", qty: 3 });
    expect(hasil.terlaris.map((baris) => baris.qty)).toEqual([3, 3, 1, 1, 1]);
  });

  it("memisahkan varian bernama sama dari kategori berbeda", () => {
    const hasil = ringkasDari(
      [],
      [
        { nama_kategori: "Pisang Kembung", nama_varian: "Original", qty: 2 },
        { nama_kategori: "Pisang Pasir", nama_varian: "Original", qty: 1 },
      ],
      SEKARANG,
    );

    expect(hasil.terlaris).toEqual([
      { nama: "Pisang Kembung · Original", qty: 2 },
      { nama: "Pisang Pasir · Original", qty: 1 },
    ]);
  });

  it("mengabaikan baris dengan paid_at tidak valid", () => {
    const hasil = ringkasDari(
      [
        { total: 10000, paid_at: "2026-12-10T09:00:00+08:00" },
        { total: 5000, paid_at: "bukan-tanggal" },
      ],
      [],
      SEKARANG,
    );

    expect(hasil.omzetHari).toBe(10000);
    expect(hasil.transaksiHari).toBe(1);
    expect(Number.isNaN(hasil.omzetBulan)).toBe(false);
  });
});

describe("ambilRingkasan", () => {
  it("memfilter transaksi lunas berdasarkan paid_at dan item lewat transaksi!inner", async () => {
    const { db, calls } = fakeDb({
      transaksi: [{ total: "15000", paid_at: new Date().toISOString() }],
      transaksi_item: [{ nama_kategori: "Pisang Kembung", nama_varian: "Original", qty: 2 }],
    });

    const hasil = await ambilRingkasan(db);

    expect(hasil.omzetHari).toBe(15000);
    expect(hasil.terlaris).toEqual([{ nama: "Pisang Kembung · Original", qty: 2 }]);

    expect(calls).toContainEqual({ method: "from", args: ["transaksi"] });
    expect(calls).toContainEqual({ method: "select", args: ["total,paid_at"] });
    expect(calls).toContainEqual({ method: "eq", args: ["status_bayar", "LUNAS"] });
    expect(calls).toContainEqual({
      method: "gte",
      args: ["paid_at", awalHariWITA(6) < awalBulanWITA() ? awalHariWITA(6) : awalBulanWITA()],
    });

    expect(calls).toContainEqual({ method: "from", args: ["transaksi_item"] });
    expect(
      calls.some(
        (call) =>
          call.method === "select" &&
          String(call.args[0]).includes("transaksi!inner"),
      ),
    ).toBe(true);
    expect(calls).toContainEqual({
      method: "eq",
      args: ["transaksi.status_bayar", "LUNAS"],
    });
    expect(calls).toContainEqual({
      method: "gte",
      args: ["transaksi.paid_at", awalHariWITA(29)],
    });
  });

  it("mengambil semua halaman saat data melebihi batas 1000 baris", async () => {
    const banyak = Array.from({ length: 1001 }, () => ({
      total: 1,
      paid_at: new Date().toISOString(),
    }));
    const { db, calls } = fakeDb({ transaksi: banyak, transaksi_item: [] });

    const hasil = await ambilRingkasan(db);

    expect(hasil.omzetHari).toBe(1001);
    expect(calls).toContainEqual({ method: "range", args: [0, 999] });
    expect(calls).toContainEqual({ method: "range", args: [1000, 1999] });
  });

  it("melempar Error saat query gagal", async () => {
    const { db } = fakeDb({}, { message: "boom" });
    await expect(ambilRingkasan(db)).rejects.toThrow("boom");
  });

  it("melempar Error saat data null tanpa pesan error", async () => {
    const { db } = fakeDb({ transaksi: null, transaksi_item: null });
    await expect(ambilRingkasan(db)).rejects.toThrow("Data ringkasan tidak tersedia");
  });
});
