import { describe, expect, it } from "vitest";
import { awalHariWITA } from "@/lib/waktu";
import { ambilKatalog, ambilAntreanHariIni, ambilSelesaiHariIni } from "@/lib/pos/katalog";

type Call = { method: string; args: unknown[] };

function fakeDb(data: unknown, error: { message: string } | null = null) {
  const calls: Call[] = [];
  const chain: Record<string, unknown> = {};

  for (const method of ["select", "eq", "neq", "gte", "order", "limit"]) {
    chain[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      return chain;
    };
  }

  chain.then = (
    resolve: (value: unknown) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise.resolve({ data, error }).then(resolve, reject);

  const from = (table: string) => {
    calls.push({ method: "from", args: [table] });
    return chain;
  };

  return { db: { from } as never, calls };
}

describe("ambilKatalog", () => {
  it("menormalisasi nested varian/topping dan membuang yang nonaktif", async () => {
    const { db, calls } = fakeDb([
      {
        id: "k1",
        nama: "Pisang Kembung",
        urutan: 1,
        aktif: true,
        varian_rasa: [
          { id: "v1", nama: "Original", harga: "10000", aktif: true },
          { id: "v2", nama: "Habis", harga: "10000", aktif: false },
        ],
        topping: [
          { id: "t1", nama: "Keju", harga: "0", aktif: true },
          { id: "t2", nama: "Off", harga: "2000", aktif: false },
        ],
      },
    ]);

    const hasil = await ambilKatalog(db);

    expect(hasil).toEqual([
      {
        id: "k1",
        nama: "Pisang Kembung",
        urutan: 1,
        varian: [{ id: "v1", nama: "Original", harga: 10000 }],
        topping: [{ id: "t1", nama: "Keju", harga: 0 }],
      },
    ]);
    expect(calls[0]).toEqual({ method: "from", args: ["kategori_menu"] });
    expect(calls).toContainEqual({ method: "eq", args: ["aktif", true] });
    expect(calls).toContainEqual({ method: "order", args: ["urutan"] });
  });

  it("mengurutkan varian dan topping berdasarkan nama", async () => {
    const { db } = fakeDb([
      {
        id: "k1",
        nama: "Pisang Kembung",
        urutan: 1,
        aktif: true,
        varian_rasa: [
          { id: "v2", nama: "Taro", harga: 10000, aktif: true },
          { id: "v1", nama: "Original", harga: 10000, aktif: true },
        ],
        topping: [
          { id: "t2", nama: "Palm Sugar", harga: 2000, aktif: true },
          { id: "t1", nama: "Keju", harga: 0, aktif: true },
        ],
      },
    ]);

    const hasil = await ambilKatalog(db);

    expect(hasil[0].varian.map((item) => item.nama)).toEqual(["Original", "Taro"]);
    expect(hasil[0].topping.map((item) => item.nama)).toEqual(["Keju", "Palm Sugar"]);
  });
});

describe("ambilAntreanHariIni", () => {
  it("memfilter antrean hari ini dan mengonversi numeric", async () => {
    const { db, calls } = fakeDb([
      {
        id: "t1",
        nomor_antrean: 3,
        tanggal_antrean: "2026-12-09",
        sumber: "WALK_IN",
        nama_pemesan: null,
        status_bayar: "LUNAS",
        metode_bayar: "TUNAI",
        total: "17000",
        status_dapur: "DIPROSES",
        created_at: "2026-12-10T01:00:00+08:00",
        paid_at: "2026-12-10T01:00:00+08:00",
        transaksi_item: [
          {
            id: "i1",
            nama_kategori: "Pisang Kembung",
            nama_varian: "Original",
            harga_varian: "10000",
            qty: 1,
            catatan: null,
            subtotal: "17000",
            transaksi_item_topping: [
              { nama_topping: "Oreo", harga: "2000" },
              { nama_topping: "Keju", harga: "5000" },
            ],
          },
        ],
      },
    ]);

    const hasil = await ambilAntreanHariIni(db);

    expect(hasil[0].tanggal_antrean).toBe("2026-12-09");
    expect(hasil[0].total).toBe(17000);
    expect(hasil[0].items[0].harga_varian).toBe(10000);
    expect(hasil[0].items[0].subtotal).toBe(17000);
    expect(hasil[0].items[0].topping).toEqual([
      { nama: "Oreo", harga: 2000 },
      { nama: "Keju", harga: 5000 },
    ]);
    expect(calls).toContainEqual({ method: "from", args: ["transaksi"] });
    expect(
      calls.some(
        (call) => call.method === "eq" && call.args[0] === "tanggal_antrean",
      ),
    ).toBe(false);
    expect(calls).toContainEqual({ method: "eq", args: ["status_dapur", "DIPROSES"] });
    expect(calls).toContainEqual({ method: "neq", args: ["status_bayar", "DIBATALKAN"] });
    expect(calls).toContainEqual({
      method: "order",
      args: ["created_at", { ascending: true }],
    });
  });
});

describe("ambilSelesaiHariIni", () => {
  it("mengambil yang selesai terbaru, maksimal 50", async () => {
    const { db, calls } = fakeDb([]);

    await ambilSelesaiHariIni(db);

    expect(calls).toContainEqual({ method: "eq", args: ["status_dapur", "SELESAI"] });
    expect(calls).toContainEqual({ method: "neq", args: ["status_bayar", "DIBATALKAN"] });
    expect(calls).toContainEqual({ method: "gte", args: ["selesai_at", awalHariWITA()] });
    expect(
      calls.some(
        (call) => call.method === "eq" && call.args[0] === "tanggal_antrean",
      ),
    ).toBe(false);
    expect(calls).toContainEqual({
      method: "order",
      args: ["selesai_at", { ascending: false }],
    });
    expect(calls).toContainEqual({ method: "limit", args: [50] });
  });
});

describe("error", () => {
  it("dilempar sebagai Error", async () => {
    const { db } = fakeDb(null, { message: "boom" });
    await expect(ambilKatalog(db)).rejects.toThrow("boom");
    await expect(ambilAntreanHariIni(db)).rejects.toThrow("boom");
    await expect(ambilSelesaiHariIni(db)).rejects.toThrow("boom");
  });
});
