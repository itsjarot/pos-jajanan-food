export function hitungSubtotal(
  hargaVarian: number,
  hargaTopping: number[],
  qty: number,
): number {
  const hargaSatuan =
    hargaVarian + hargaTopping.reduce((total, harga) => total + harga, 0);
  return hargaSatuan * qty;
}

export function hitungTotal(
  items: { hargaVarian: number; hargaTopping: number[]; qty: number }[],
): number {
  return items.reduce(
    (total, item) =>
      total + hitungSubtotal(item.hargaVarian, item.hargaTopping, item.qty),
    0,
  );
}
