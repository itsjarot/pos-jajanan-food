import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { gambarProduk } from "@/lib/pos/gambar";

const publik = fileURLToPath(new URL("../public", import.meta.url));

const ADA_FOTO: [kategori: string, varian: string, file: string][] = [
  ["Pisang Kembung", "Original", "pisang-kembung-original.jpg"],
  ["Pisang Kembung", "Cokelat + Keju", "pisang-kembung-cokelat-keju.jpg"],
  ["Pisang Kembung", "Tiramisu", "pisang-kembung-tiramisu.jpg"],
  ["Pisang Kembung", "Kappucino", "pisang-kembung-kappucino.jpg"],
  ["Pisang Kembung", "Taro", "pisang-kembung-taro.jpg"],
  ["Pisang Kembung", "Greentie", "pisang-kembung-greentie.jpg"],
  ["Pisang Kembung", "Strawberry", "pisang-kembung-strawberry.jpg"],
  [
    "Pisang Kembung",
    "Double Layer Cokelat + Keju",
    "pisang-kembung-double-layer-cokelat-keju.jpg",
  ],

  ["Piscok Lumer", "Cokelat", "piscok-lumer-cokelat.jpg"],
  ["Piscok Lumer", "Tiramisu", "piscok-lumer-tiramisu.jpg"],
  ["Piscok Lumer", "Kappucino", "piscok-lumer-kappucino.jpg"],
  ["Piscok Lumer", "Strawberry", "piscok-lumer-strawberry.jpg"],
  ["Piscok Lumer", "Taro", "piscok-lumer-taro.jpg"],
  ["Piscok Lumer", "Greentie", "piscok-lumer-greentie.jpg"],

  ["Pisang Pasir", "Tiramisu", "pisang-pasir-tiramisu.jpg"],
  ["Pisang Pasir", "Greentie", "pisang-pasir-greentie.jpg"],
  ["Pisang Pasir", "Strawberry", "pisang-pasir-strawberry.jpg"],
  ["Pisang Pasir", "Cokelat + Keju", "pisang-pasir-cokelat-keju.jpg"],
  ["Pisang Pasir", "Kappucino", "pisang-pasir-kappucino.jpg"],
  ["Pisang Pasir", "Taro", "pisang-pasir-taro.jpg"],

  ["Risol", "Mayo", "risol-mayo.jpg"],
  ["Risol", "Spicy", "risol-spicy.jpg"],
  ["Risol", "Ayam Suwir", "risol-ayam-suwir.jpg"],
  ["Risol", "Cokelat", "risol-cokelat.jpg"],
  ["Risol", "Matcha", "risol-matcha.jpg"],

  ["Es Teh", "Es Teh", "es-teh.jpg"],
];

describe("gambarProduk", () => {
  it("memetakan varian yang punya foto ke berkasnya", () => {
    for (const [kategori, varian, file] of ADA_FOTO) {
      expect(gambarProduk(kategori, varian), `${kategori} / ${varian}`).toBe(
        `/gambar/produk/${file}`,
      );
    }
  });

  it("membedakan varian bernama sama di kategori berbeda", () => {
    expect(gambarProduk("Pisang Kembung", "Tiramisu")).not.toBe(
      gambarProduk("Piscok Lumer", "Tiramisu"),
    );
    expect(gambarProduk("Pisang Pasir", "Cokelat + Keju")).not.toBe(
      gambarProduk("Pisang Kembung", "Cokelat + Keju"),
    );
  });

  it("mengembalikan null untuk varian yang belum ada fotonya", () => {
    expect(gambarProduk("Kategori Asing", "Varian Asing")).toBeNull();
  });

  it("semua foto yang dipetakan benar-benar ada di public", () => {
    for (const [, varian, file] of ADA_FOTO) {
      expect(existsSync(`${publik}/gambar/produk/${file}`), varian).toBe(true);
    }
  });
});
