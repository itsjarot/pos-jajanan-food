const GAMBAR: Record<string, string> = {
  "Pisang Kembung\u0000Original": "/gambar/produk/pisang-kembung-original.jpg",
  "Pisang Kembung\u0000Cokelat + Keju":
    "/gambar/produk/pisang-kembung-cokelat-keju.jpg",
  "Pisang Kembung\u0000Tiramisu": "/gambar/produk/pisang-kembung-tiramisu.jpg",
  "Pisang Kembung\u0000Kappucino": "/gambar/produk/pisang-kembung-kappucino.jpg",
  "Pisang Kembung\u0000Taro": "/gambar/produk/pisang-kembung-taro.jpg",
  "Pisang Kembung\u0000Greentie": "/gambar/produk/pisang-kembung-greentie.jpg",
  "Pisang Kembung\u0000Strawberry": "/gambar/produk/pisang-kembung-strawberry.jpg",
  "Pisang Kembung\u0000Double Layer Cokelat + Keju":
    "/gambar/produk/pisang-kembung-double-layer-cokelat-keju.jpg",

  "Piscok Lumer\u0000Cokelat": "/gambar/produk/piscok-lumer-cokelat.jpg",
  "Piscok Lumer\u0000Tiramisu": "/gambar/produk/piscok-lumer-tiramisu.jpg",
  "Piscok Lumer\u0000Kappucino": "/gambar/produk/piscok-lumer-kappucino.jpg",
  "Piscok Lumer\u0000Strawberry": "/gambar/produk/piscok-lumer-strawberry.jpg",
  "Piscok Lumer\u0000Taro": "/gambar/produk/piscok-lumer-taro.jpg",
  "Piscok Lumer\u0000Greentie": "/gambar/produk/piscok-lumer-greentie.jpg",

  "Pisang Pasir\u0000Tiramisu": "/gambar/produk/pisang-pasir-tiramisu.jpg",
  "Pisang Pasir\u0000Greentie": "/gambar/produk/pisang-pasir-greentie.jpg",
  "Pisang Pasir\u0000Strawberry": "/gambar/produk/pisang-pasir-strawberry.jpg",
  "Pisang Pasir\u0000Cokelat + Keju": "/gambar/produk/pisang-pasir-cokelat-keju.jpg",
  "Pisang Pasir\u0000Kappucino": "/gambar/produk/pisang-pasir-kappucino.jpg",
  "Pisang Pasir\u0000Taro": "/gambar/produk/pisang-pasir-taro.jpg",

  "Risol\u0000Mayo": "/gambar/produk/risol-mayo.jpg",
  "Risol\u0000Spicy": "/gambar/produk/risol-spicy.jpg",
  "Risol\u0000Ayam Suwir": "/gambar/produk/risol-ayam-suwir.jpg",
  "Risol\u0000Cokelat": "/gambar/produk/risol-cokelat.jpg",
  "Risol\u0000Matcha": "/gambar/produk/risol-matcha.jpg",

  "Es Teh\u0000Es Teh": "/gambar/produk/es-teh.jpg",
};

export function gambarProduk(
  kategori: string,
  varian: string,
): string | null {
  return GAMBAR[`${kategori}\u0000${varian}`] ?? null;
}
