import { describe, expect, it } from "vitest";
import { awalBulanWIB, awalHariWIB } from "@/lib/waktu";
import { ambilRingkasan, ringkasDari } from "@/lib/pos/ringkasan";

type Call = { method: string; args: unknown[] };

function fakeDb(dataByTable: Record<string, unknown>, error: { message: string } | null = null) {
  const calls: Call[] = [];
  let table = "";

  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "gte", "in", "order", "limit"]) {
    chain[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      return chain;
    };
  }

  chain.then = (
    resolve: (value: unknown) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise.resolve({ data: dataByTable[table] ?? null, error }).then(resolve, reject);

  const from = (nama: string) => {
    table = nama;
    calls.push({ method: "from", args: [nama] });
    return chain;
  };

  return { db: { from } as never, calls };
}

const SEKARANG = new Date("2026-12-10T10:00:00+07:00");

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
  });

  it("memisahkan omzet hari ini, bulan ini, dan bulan lalu", () => {
    const hasil = ringkasDari(
      [
        { total: "10000", paid_at: "2026-12-10T09:00:00+07:00" },
        { total: "5000", paid_at: "2026-12-10T08:00:00+07:00" },
        { total: "2000", paid_at: "2026-12-09T23:59:00+07:00" },
        { total: "99999", paid_at: "2026-11-30T23:59:00+07:00" },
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

  it("menempatkan transaksi ke bucket 7 hari dengan label dd/mm", () => {
    const hasil = ringkasDari(
      [
        { total: 15000, paid_at: "2026-12-10T09:00:00+07:00" },
        { total: 2000, paid_at: "2026-12-04T21:00:00+07:00" },
      ],
      [],
      SEKARANG,
    );

    expect(hasil.grafik[6]).toEqual({ label: "10/12", tanggal: "2026-12-10", total: 15000 });
    expect(hasil.grafik[0]).toEqual({ label: "04/12", tanggal: "2026-12-04", total: 2000 });
  });

  it("menggabungkan varian yang sama dan mengambil lima terlaris", () => {
    const hasil = ringkasDari(
      [],
      [
        { nama_varian: "Original", qty: 2 },
        { nama_varian: "Original", qty: 1 },
        { nama_varian: "Taro", qty: 3 },
        { nama_varian: "Keju", qty: 1 },
        { nama_varian: "Cokelat", qty: 1 },
        { nama_varian: "Matcha", qty: 1 },
        { nama_varian: "Strawberry", qty: 1 },
      ],
      SEKARANG,
    );

    expect(hasil.terlaris).toHaveLength(5);
    expect(hasil.terlaris[0]).toEqual({ nama: "Original", qty: 3 });
    expect(hasil.terlaris[1]).toEqual({ nama: "Taro", qty: 3 });
    expect(hasil.terlaris.map((baris) => baris.qty)).toEqual([3, 3, 1, 1, 1]);
  });
});

describe("ambilRingkasan", () => {
  it("memfilter transaksi lunas berdasarkan paid_at dan item lewat transaksi!inner", async () => {
    const { db, calls } = fakeDb({
      transaksi: [{ total: "15000", paid_at: new Date().toISOString() }],
      transaksi_item: [{ nama_varian: "Original", qty: 2 }],
    });

    const hasil = await ambilRingkasan(db);

    expect(hasil.omzetHari).toBe(15000);
    expect(hasil.terlaris).toEqual([{ nama: "Original", qty: 2 }]);

    expect(calls).toContainEqual({ method: "from", args: ["transaksi"] });
    expect(calls).toContainEqual({ method: "select", args: ["total,paid_at"] });
    expect(calls).toContainEqual({ method: "eq", args: ["status_bayar", "LUNAS"] });
    expect(calls).toContainEqual({
      method: "gte",
      args: ["paid_at", awalHariWIB(6) < awalBulanWIB() ? awalHariWIB(6) : awalBulanWIB()],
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
      args: ["transaksi.paid_at", awalHariWIB(29)],
    });
  });

  it("melempar Error saat query gagal", async () => {
    const { db } = fakeDb({}, { message: "boom" });
    await expect(ambilRingkasan(db)).rejects.toThrow("boom");
  });
});
