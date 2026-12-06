import { describe, expect, it } from "vitest";
import { tambahStokAman, type StokStore } from "@/lib/stok";

describe("tambahStokAman", () => {
  it("mengulang sekali saat update bentrok dengan transaksi lain", async () => {
    let stok = 10;
    let percobaan = 0;
    const db: StokStore = {
      ambil: async () => stok,
      update: async (_id, lama, baru) => {
        percobaan += 1;
        if (percobaan === 1) {
          stok = 15;
          return false;
        }
        if (lama !== stok) return false;
        stok = baru;
        return true;
      },
    };

    const hasil = await tambahStokAman(db, "p1", 2);
    expect(hasil).toEqual({ ok: true, stok: 17 });
    expect(percobaan).toBe(2);
  });

  it("mengembalikan tidak_ditemukan bila produk hilang", async () => {
    const db: StokStore = {
      ambil: async () => null,
      update: async () => true,
    };
    expect(await tambahStokAman(db, "p1", 2)).toEqual({
      ok: false,
      alasan: "tidak_ditemukan",
    });
  });

  it("mengembalikan konflik setelah tiga percobaan", async () => {
    let percobaan = 0;
    const db: StokStore = {
      ambil: async () => 10,
      update: async () => {
        percobaan += 1;
        return false;
      },
    };
    expect(await tambahStokAman(db, "p1", 2)).toEqual({
      ok: false,
      alasan: "konflik",
    });
    expect(percobaan).toBe(3);
  });
});
