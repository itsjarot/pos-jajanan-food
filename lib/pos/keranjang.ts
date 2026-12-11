import type { Topping } from "./types";
import { hitungTotal } from "./harga";

export type ItemKeranjang = {
  key: string;
  varianId: string;
  kategoriNama: string;
  varianNama: string;
  hargaVarian: number;
  topping: Topping[];
  qty: number;
  catatan: string;
};

function toppingSama(a: Topping[], b: Topping[]): boolean {
  if (a.length !== b.length) return false;
  const ids = new Set(a.map((topping) => topping.id));
  return b.every((topping) => ids.has(topping.id));
}

export function tambahItem(
  items: ItemKeranjang[],
  item: ItemKeranjang,
): ItemKeranjang[] {
  const index = items.findIndex(
    (existing) =>
      existing.varianId === item.varianId &&
      existing.catatan === item.catatan &&
      toppingSama(existing.topping, item.topping),
  );

  if (index === -1) return [...items, item];

  return items.map((existing, i) =>
    i === index ? { ...existing, qty: existing.qty + item.qty } : existing,
  );
}

export function ubahQty(
  items: ItemKeranjang[],
  key: string,
  qty: number,
): ItemKeranjang[] {
  if (!Number.isInteger(qty) || qty < 1) return items;
  return items.map((item) => (item.key === key ? { ...item, qty } : item));
}

export function hapusItem(items: ItemKeranjang[], key: string): ItemKeranjang[] {
  return items.filter((item) => item.key !== key);
}

export type PerubahanItem = Partial<
  Pick<ItemKeranjang, "topping" | "qty" | "catatan">
>;

export function ubahItem(
  items: ItemKeranjang[],
  key: string,
  perubahan: PerubahanItem,
): ItemKeranjang[] {
  if (
    perubahan.qty !== undefined &&
    (!Number.isInteger(perubahan.qty) || perubahan.qty < 1)
  ) {
    return items;
  }
  return items.map((item) =>
    item.key === key ? { ...item, ...perubahan } : item,
  );
}

export function pulihkanItem(
  items: ItemKeranjang[],
  dihapus: ItemKeranjang[],
): ItemKeranjang[] {
  return dihapus.reduce((hasil, item) => tambahItem(hasil, item), items);
}

export function totalKeranjang(items: ItemKeranjang[]): number {
  return hitungTotal(
    items.map((item) => ({
      hargaVarian: item.hargaVarian,
      hargaTopping: item.topping.map((topping) => topping.harga),
      qty: item.qty,
    })),
  );
}

export function ringkasKeranjang(items: ItemKeranjang[]): {
  jenis: number;
  item: number;
} {
  return {
    jenis: items.length,
    item: items.reduce((jumlah, baris) => jumlah + baris.qty, 0),
  };
}
