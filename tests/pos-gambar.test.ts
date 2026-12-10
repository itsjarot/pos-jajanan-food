import { describe, expect, it } from "vitest";
import { gambarProduk } from "@/lib/pos/gambar";

describe("gambarProduk", () => {
  it("mengembalikan path foto untuk varian yang punya gambar", () => {
    expect(gambarProduk("Pisang Kembung", "Cokelat + Keju")).toBe(
      "/gambar/produk/pisang-kembung-cokelat-keju.jpg",
    );
    expect(gambarProduk("Risol", "Matcha")).toBe(
      "/gambar/produk/risol-matcha.jpg",
    );
  });

  it("memakai nama kategori untuk varian yang namanya sama", () => {
    expect(gambarProduk("Es Teh", "Es Teh")).toBe("/gambar/produk/es-teh.jpg");
  });

  it("mengembalikan null untuk varian yang belum ada fotonya", () => {
    expect(gambarProduk("Pisang Kembung", "Strawberry")).toBeNull();
    expect(gambarProduk("Piscok Lumer", "Tiramisu")).toBeNull();
  });

  it("mengembalikan null untuk pasangan yang tidak dikenal", () => {
    expect(gambarProduk("Tidak Ada", "Apa Saja")).toBeNull();
  });
});
