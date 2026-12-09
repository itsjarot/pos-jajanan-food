"use client";

import { useState } from "react";
import type { Kategori } from "@/lib/pos/types";
import {
  hapusItem,
  tambahItem,
  totalKeranjang,
  ubahQty,
  type ItemKeranjang,
} from "@/lib/pos/keranjang";
import { Katalog } from "./Katalog";
import { Keranjang } from "./Keranjang";

export function KasirClient({ katalog }: { katalog: Kategori[] }) {
  const [items, setItems] = useState<ItemKeranjang[]>([]);

  function handleTambah(item: Omit<ItemKeranjang, "key">) {
    setItems((prev) =>
      tambahItem(prev, { ...item, key: crypto.randomUUID() }),
    );
  }

  return (
    <div className="cashier-layout">
      <Katalog katalog={katalog} onTambah={handleTambah} />
      <Keranjang
        items={items}
        total={totalKeranjang(items)}
        onUbahQty={(key, qty) => setItems((prev) => ubahQty(prev, key, qty))}
        onHapus={(key) => setItems((prev) => hapusItem(prev, key))}
        onKosongkan={() => setItems([])}
      />
    </div>
  );
}
