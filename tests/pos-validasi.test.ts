import { describe, expect, it } from "vitest";
import { parseBatal, parseBayar, parseTransaksi } from "@/lib/pos/validasi";

const VARIAN = "0b6f3c8e-6a1a-4f2b-9c3d-2e1f0a9b8c7d";
const TOPPING = "1c7e4d9f-7b2b-4a3c-8d4e-3f2a1b0c9d8e";

function uuid(i: number): string {
  return `${String(i).padStart(8, "0")}-1111-4111-8111-111111111111`;
}

const walkIn = {
  items: [{ varian_id: VARIAN, qty: 1, toppings: [] }],
  sumber: "WALK_IN",
  status_bayar: "LUNAS",
  metode: "TUNAI",
  diterima: 20000,
};

describe("parseTransaksi", () => {
  it("menerima walk-in tunai", () => {
    const hasil = parseTransaksi(walkIn);
    expect(hasil.ok).toBe(true);
    if (hasil.ok) {
      expect(hasil.value.items).toHaveLength(1);
      expect(hasil.value.items[0].qty).toBe(1);
    }
  });

  it("menerima Order WA open bill", () => {
    const hasil = parseTransaksi({
      items: [{ varian_id: VARIAN, qty: 2, toppings: [TOPPING], catatan: "  tanpa oreo  " }],
      sumber: "ORDER_WA",
      nama_pemesan: "  Budi  ",
      status_bayar: "BELUM_BAYAR",
    });
    expect(hasil.ok).toBe(true);
    if (hasil.ok) {
      expect(hasil.value.nama_pemesan).toBe("Budi");
      expect(hasil.value.items[0].catatan).toBe("tanpa oreo");
    }
  });

  it("menolak keranjang kosong", () => {
    expect(parseTransaksi({ ...walkIn, items: [] }).ok).toBe(false);
  });

  it.each([0, -1, 1.5, "2", null])("menolak qty tidak valid: %s", (qty) => {
    expect(
      parseTransaksi({ ...walkIn, items: [{ varian_id: VARIAN, qty, toppings: [] }] }).ok,
    ).toBe(false);
  });

  it("menolak varian bukan UUID", () => {
    expect(
      parseTransaksi({ ...walkIn, items: [{ varian_id: "abc", qty: 1, toppings: [] }] }).ok,
    ).toBe(false);
  });

  it("menolak topping duplikat", () => {
    expect(
      parseTransaksi({
        ...walkIn,
        items: [{ varian_id: VARIAN, qty: 1, toppings: [TOPPING, TOPPING] }],
      }).ok,
    ).toBe(false);
  });

  it("menolak lebih dari 20 topping", () => {
    const toppings = Array.from({ length: 21 }, (_, i) => uuid(i + 1));
    expect(
      parseTransaksi({ ...walkIn, items: [{ varian_id: VARIAN, qty: 1, toppings }] }).ok,
    ).toBe(false);
  });

  it("menolak toppings bukan array", () => {
    expect(
      parseTransaksi({ ...walkIn, items: [{ varian_id: VARIAN, qty: 1, toppings: "x" }] }).ok,
    ).toBe(false);
  });

  it("menolak catatan lebih dari 100 karakter", () => {
    expect(
      parseTransaksi({
        ...walkIn,
        items: [{ varian_id: VARIAN, qty: 1, toppings: [], catatan: "a".repeat(101) }],
      }).ok,
    ).toBe(false);
  });

  it("menolak Order WA tanpa nama pemesan", () => {
    expect(
      parseTransaksi({ ...walkIn, sumber: "ORDER_WA", status_bayar: "BELUM_BAYAR" }).ok,
    ).toBe(false);
  });

  it("menolak walk-in yang belum bayar", () => {
    expect(
      parseTransaksi({ ...walkIn, status_bayar: "BELUM_BAYAR" }).ok,
    ).toBe(false);
  });

  it("menolak tunai tanpa uang diterima", () => {
    const { diterima: _, ...tanpaDiterima } = walkIn;
    expect(parseTransaksi(tanpaDiterima).ok).toBe(false);
  });

  it("menolak uang diterima negatif", () => {
    expect(parseTransaksi({ ...walkIn, diterima: -1 }).ok).toBe(false);
  });

  it("menolak metode asing", () => {
    expect(parseTransaksi({ ...walkIn, metode: "bitcoin" }).ok).toBe(false);
  });
});

describe("parseBayar", () => {
  it("menerima tunai dengan uang diterima", () => {
    expect(parseBayar({ metode: "TUNAI", diterima: 20000 })).toEqual({
      ok: true,
      value: { metode: "TUNAI", diterima: 20000 },
    });
  });

  it("menerima QRIS tanpa uang diterima", () => {
    expect(parseBayar({ metode: "QRIS" }).ok).toBe(true);
  });

  it("menolak tunai negatif dan bukan integer", () => {
    expect(parseBayar({ metode: "TUNAI", diterima: -1 }).ok).toBe(false);
    expect(parseBayar({ metode: "TUNAI", diterima: 1.5 }).ok).toBe(false);
  });

  it("menolak metode asing", () => {
    expect(parseBayar({ metode: "bitcoin" }).ok).toBe(false);
  });
});

describe("parseBatal", () => {
  it("default alasan kosong", () => {
    expect(parseBatal({})).toEqual({ ok: true, value: { alasan: "" } });
  });

  it("memangkas alasan", () => {
    expect(parseBatal({ alasan: "  salah input  " })).toEqual({
      ok: true,
      value: { alasan: "salah input" },
    });
  });

  it("menolak alasan lebih dari 250 karakter", () => {
    expect(parseBatal({ alasan: "a".repeat(251) }).ok).toBe(false);
  });
});
