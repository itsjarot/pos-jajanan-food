import { describe, expect, it } from "vitest";
import { checkoutErrorResponse, parseCheckout } from "@/lib/checkout";

const ID = "0b6f3c8e-6a1a-4f2b-9c3d-2e1f0a9b8c7d";

describe("parseCheckout", () => {
  it("menerima payload valid", () => {
    expect(parseCheckout({ items: [{ id: ID, qty: 2 }], metode: "tunai" })).toEqual({
      ok: true,
      value: { items: [{ id: ID, qty: 2 }], metode: "tunai" },
    });
  });

  it("menolak keranjang kosong", () => {
    expect(parseCheckout({ items: [], metode: "tunai" }).ok).toBe(false);
  });

  it.each([0, -1, 1.5, "2", null])("menolak qty tidak valid: %s", (qty) => {
    expect(parseCheckout({ items: [{ id: ID, qty }], metode: "tunai" }).ok).toBe(false);
  });

  it("menolak id bukan UUID", () => {
    expect(parseCheckout({ items: [{ id: "abc", qty: 1 }], metode: "tunai" }).ok).toBe(false);
  });

  it("menolak metode asing", () => {
    expect(parseCheckout({ items: [{ id: ID, qty: 1 }], metode: "bitcoin" }).ok).toBe(false);
  });

  it("menolak payload bukan objek", () => {
    expect(parseCheckout(null).ok).toBe(false);
    expect(parseCheckout("x").ok).toBe(false);
    expect(parseCheckout({ items: "x" }).ok).toBe(false);
  });

  it("menolak item lebih dari 50", () => {
    const items = Array.from({ length: 51 }, () => ({ id: ID, qty: 1 }));
    expect(parseCheckout({ items, metode: "tunai" }).ok).toBe(false);
  });

  it("menolak qty di atas 999", () => {
    expect(parseCheckout({ items: [{ id: ID, qty: 1000 }], metode: "tunai" }).ok).toBe(false);
  });

  it("menolak produk duplikat", () => {
    expect(
      parseCheckout({
        items: [
          { id: ID, qty: 1 },
          { id: ID, qty: 1 },
        ],
        metode: "tunai",
      }).ok,
    ).toBe(false);
  });
});

describe("checkoutErrorResponse", () => {
  it("memetakan error bisnis P0001 ke 400", () => {
    expect(
      checkoutErrorResponse({ code: "P0001", message: "Stok tidak cukup" }),
    ).toEqual({ status: 400, message: "Stok tidak cukup" });
  });

  it("menyembunyikan error internal", () => {
    const hasil = checkoutErrorResponse({ code: "XX000", message: "fetch failed" });
    expect(hasil.status).toBe(500);
    expect(hasil.message).not.toContain("fetch failed");
  });
});
