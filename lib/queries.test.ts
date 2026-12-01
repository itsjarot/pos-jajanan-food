import { describe, expect, it } from "vitest";
import { ringkas, susunGrafik, urutkanTerlaris } from "./queries";

// 1 Desember 2026, 10:00 WIB
const SEKARANG = new Date("2026-12-01T03:00:00Z");

describe("susunGrafik", () => {
  it("selalu menghasilkan 7 titik dari 6 hari lalu sampai hari ini", () => {
    const grafik = susunGrafik([], SEKARANG);
    expect(grafik).toHaveLength(7);
    expect(grafik[0].label).toBe("25/11");
    expect(grafik[6].label).toBe("01/12");
    expect(grafik.map((g) => g.total)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it("menjumlahkan total yang datang sebagai string", () => {
    const grafik = susunGrafik(
      [
        { total: "18000", created_at: "2026-12-01T02:00:00Z" },
        { total: "7000", created_at: "2026-12-01T02:30:00Z" },
      ],
      SEKARANG,
    );
    expect(grafik[6].total).toBe(25000);
  });

  it("memakai tanggal WIB, bukan UTC (transaksi 00:30 WIB masuk hari ini)", () => {
    const grafik = susunGrafik(
      [{ total: "5000", created_at: "2026-11-30T17:30:00Z" }],
      SEKARANG,
    );
    expect(grafik[6].total).toBe(5000);
    expect(grafik[5].total).toBe(0);
  });
});

describe("ringkas", () => {
  it("memisahkan hari ini dan bulan ini", () => {
    const pertengahanDesember = new Date("2026-12-15T03:00:00Z");
    const hasil = ringkas(
      [
        { total: "10000", created_at: "2026-12-15T01:00:00Z" },
        { total: "25000", created_at: "2026-12-05T01:00:00Z" },
        { total: "40000", created_at: "2026-11-20T01:00:00Z" },
      ],
      pertengahanDesember,
    );
    expect(hasil).toEqual({
      pendapatanHari: 10000,
      transaksiHari: 1,
      pendapatanBulan: 35000,
      transaksiBulan: 2,
    });
  });

  it("aman saat tidak ada transaksi", () => {
    expect(ringkas([], SEKARANG)).toEqual({
      pendapatanHari: 0,
      transaksiHari: 0,
      pendapatanBulan: 0,
      transaksiBulan: 0,
    });
  });
});

describe("urutkanTerlaris", () => {
  it("menjumlahkan qty per nama produk dan mengambil lima teratas", () => {
    const hasil = urutkanTerlaris([
      { nama_produk: "Kopi", qty: 2 },
      { nama_produk: "Teh", qty: 5 },
      { nama_produk: "Kopi", qty: 4 },
      { nama_produk: "Roti", qty: 1 },
      { nama_produk: "Air", qty: 3 },
      { nama_produk: "Pisang", qty: 9 },
      { nama_produk: "Nasi", qty: 2 },
    ]);
    expect(hasil).toHaveLength(5);
    expect(hasil[0]).toEqual(["Pisang", 9]);
    expect(hasil[1]).toEqual(["Kopi", 6]);
    expect(hasil[2]).toEqual(["Teh", 5]);
  });

  it("kosong kalau belum ada item", () => {
    expect(urutkanTerlaris([])).toEqual([]);
  });
});
