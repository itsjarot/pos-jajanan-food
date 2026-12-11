import { describe, expect, it } from "vitest";
import type { Topping } from "@/lib/pos/types";
import {
  hapusItem,
  pulihkanItem,
  ringkasKeranjang,
  tambahItem,
  totalKeranjang,
  ubahItem,
  ubahQty,
  type ItemKeranjang,
} from "@/lib/pos/keranjang";

function topping(id: string, harga = 2000): Topping {
  return { id, nama: id, harga };
}

function item(over: Partial<ItemKeranjang> = {}): ItemKeranjang {
  return {
    key: "k1",
    varianId: "v1",
    kategoriNama: "Pisang Kembung",
    varianNama: "Original",
    hargaVarian: 10000,
    topping: [],
    qty: 1,
    catatan: "",
    ...over,
  };
}

describe("tambahItem", () => {
  it("menambah item baru", () => {
    const hasil = tambahItem([], item());
    expect(hasil).toHaveLength(1);
    expect(hasil[0].key).toBe("k1");
  });

  it("menggabungkan item identik", () => {
    const awal = [item({ key: "k1", qty: 1 })];
    const hasil = tambahItem(awal, item({ key: "k2", qty: 2 }));
    expect(hasil).toHaveLength(1);
    expect(hasil[0].key).toBe("k1");
    expect(hasil[0].qty).toBe(3);
  });

  it("menggabungkan walau urutan topping berbeda", () => {
    const awal = [item({ topping: [topping("a"), topping("b")] })];
    const hasil = tambahItem(awal, item({ key: "k2", topping: [topping("b"), topping("a")] }));
    expect(hasil).toHaveLength(1);
  });

  it("memisahkan item dengan topping berbeda", () => {
    const awal = [item({ topping: [topping("a")] })];
    const hasil = tambahItem(awal, item({ key: "k2", topping: [topping("b")] }));
    expect(hasil).toHaveLength(2);
  });

  it("memisahkan item dengan catatan berbeda", () => {
    const awal = [item({ catatan: "" })];
    const hasil = tambahItem(awal, item({ key: "k2", catatan: "tanpa gula" }));
    expect(hasil).toHaveLength(2);
  });
});

describe("ubahQty", () => {
  it("mengubah qty item", () => {
    const hasil = ubahQty([item()], "k1", 4);
    expect(hasil[0].qty).toBe(4);
  });

  it("menolak qty kurang dari 1 dan mengembalikan daftar lama", () => {
    const awal = [item({ qty: 2 })];
    expect(ubahQty(awal, "k1", 0)).toBe(awal);
    expect(ubahQty(awal, "k1", -1)).toBe(awal);
  });
});

describe("hapusItem", () => {
  it("menghapus item berdasarkan key", () => {
    const hasil = hapusItem([item({ key: "k1" }), item({ key: "k2" })], "k1");
    expect(hasil).toHaveLength(1);
    expect(hasil[0].key).toBe("k2");
  });
});

describe("ubahItem", () => {
  it("mengubah qty, topping, dan catatan item", () => {
    const hasil = ubahItem([item()], "k1", {
      qty: 3,
      topping: [topping("a", 2000)],
      catatan: "tanpa gula",
    });

    expect(hasil[0]).toMatchObject({ qty: 3, catatan: "tanpa gula" });
    expect(hasil[0].topping.map((baris) => baris.id)).toEqual(["a"]);
    expect(hasil[0].key).toBe("k1");
  });

  it("menolak qty kurang dari 1 dan mengembalikan daftar lama", () => {
    const awal = [item({ qty: 2 })];
    expect(ubahItem(awal, "k1", { qty: 0 })).toBe(awal);
    expect(ubahItem(awal, "k1", { qty: 1.5 })).toBe(awal);
  });

  it("tidak menyentuh item lain", () => {
    const awal = [item({ key: "k1" }), item({ key: "k2", qty: 2 })];
    const hasil = ubahItem(awal, "k1", { qty: 5 });

    expect(hasil[0].qty).toBe(5);
    expect(hasil[1]).toBe(awal[1]);
  });
});

describe("totalKeranjang", () => {
  it("menjumlahkan harga varian dan topping", () => {
    const items = [
      item({ qty: 2, topping: [topping("a", 2000)] }),
      item({ key: "k2", hargaVarian: 5000, qty: 1 }),
    ];
    expect(totalKeranjang(items)).toBe(29000);
  });

  it("mengembalikan nol untuk keranjang kosong", () => {
    expect(totalKeranjang([])).toBe(0);
  });
});

describe("pulihkanItem", () => {
  it("mengembalikan beberapa item yang dihapus", () => {
    const a = item({ key: "k1" });
    const b = item({ key: "k2", varianId: "v2", varianNama: "Taro" });

    const hasil = pulihkanItem([], [a, b]);

    expect(hasil.map((baris) => baris.key)).toEqual(["k1", "k2"]);
  });

  it("menggabungkan qty dengan item yang sudah ada", () => {
    const hasil = pulihkanItem(
      [item({ key: "k1", qty: 2 })],
      [item({ key: "k9", qty: 1 })],
    );

    expect(hasil).toHaveLength(1);
    expect(hasil[0].qty).toBe(3);
  });
});

describe("ringkasKeranjang", () => {
  it("menghitung jenis baris dan total qty", () => {
    const hasil = ringkasKeranjang([
      item({ key: "k1", qty: 2 }),
      item({ key: "k2", varianId: "v2", qty: 3 }),
    ]);

    expect(hasil).toEqual({ jenis: 2, item: 5 });
  });

  it("mengembalikan nol untuk keranjang kosong", () => {
    expect(ringkasKeranjang([])).toEqual({ jenis: 0, item: 0 });
  });
});
