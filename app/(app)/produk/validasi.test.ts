import { describe, expect, it } from "vitest";
import { parseProduk, parseTambahStok } from "./validasi";

function form(data: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

describe("parseProduk", () => {
  it("menerima input valid dan merapikan spasi", () => {
    const hasil = parseProduk(form({ nama: "  Kopi Susu ", kategori: " Minuman ", harga: "18000", stok: "12" }));
    expect(hasil).toEqual({
      ok: true,
      nilai: { nama: "Kopi Susu", kategori: "Minuman", harga: 18000, stok: 12 },
    });
  });

  it("kategori kosong menjadi null", () => {
    const hasil = parseProduk(form({ nama: "Teh", kategori: "  ", harga: "7000", stok: "0" }));
    expect(hasil.ok && hasil.nilai.kategori).toBeNull();
  });

  it("menolak nama kosong", () => {
    const hasil = parseProduk(form({ nama: "   ", harga: "7000", stok: "1" }));
    expect(hasil).toEqual({ ok: false, error: "Nama produk wajib diisi." });
  });

  it("menolak harga bukan angka", () => {
    const hasil = parseProduk(form({ nama: "Teh", harga: "seribu", stok: "1" }));
    expect(hasil).toEqual({ ok: false, error: "Harga jual harus berupa angka." });
  });

  it("menolak harga negatif", () => {
    const hasil = parseProduk(form({ nama: "Teh", harga: "-1", stok: "1" }));
    expect(hasil).toEqual({ ok: false, error: "Harga jual tidak boleh negatif." });
  });

  it("menolak stok bukan angka atau negatif", () => {
    expect(parseProduk(form({ nama: "Teh", harga: "1000", stok: "x" }))).toEqual({
      ok: false,
      error: "Stok awal harus berupa angka.",
    });
    expect(parseProduk(form({ nama: "Teh", harga: "1000", stok: "-2" }))).toEqual({
      ok: false,
      error: "Stok awal tidak boleh negatif.",
    });
  });
});

describe("parseTambahStok", () => {
  it("menerima angka positif", () => {
    expect(parseTambahStok(form({ tambah: "5" }))).toEqual({ ok: true, nilai: 5 });
  });

  it("menolak nol, negatif, dan bukan angka", () => {
    for (const nilai of ["0", "-3", "abc", ""]) {
      expect(parseTambahStok(form({ tambah: nilai })).ok).toBe(false);
    }
  });
});
