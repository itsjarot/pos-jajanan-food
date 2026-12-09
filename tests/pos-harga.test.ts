import { describe, expect, it } from "vitest";
import { hitungSubtotal, hitungTotal } from "@/lib/pos/harga";

describe("hitungSubtotal", () => {
  it("menghitung harga varian tanpa topping", () => {
    expect(hitungSubtotal(10000, [], 2)).toBe(20000);
  });

  it("menjumlahkan topping, termasuk yang gratis", () => {
    expect(hitungSubtotal(10000, [0, 2000, 5000], 1)).toBe(17000);
  });

  it("mengalikan total dengan kuantitas", () => {
    expect(hitungSubtotal(15000, [2000], 3)).toBe(51000);
  });
});

describe("hitungTotal", () => {
  it("menjumlahkan subtotal semua item", () => {
    expect(
      hitungTotal([
        { hargaVarian: 10000, hargaTopping: [2000], qty: 2 },
        { hargaVarian: 5000, hargaTopping: [], qty: 1 },
      ]),
    ).toBe(29000);
  });

  it("mengembalikan nol untuk keranjang kosong", () => {
    expect(hitungTotal([])).toBe(0);
  });
});
