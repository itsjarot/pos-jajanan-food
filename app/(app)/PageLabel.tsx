"use client";

import { usePathname } from "next/navigation";

const LABELS: Record<string, string> = {
  "/": "Ringkasan",
  "/kasir": "Kasir",
  "/produk": "Produk & stok",
  "/riwayat": "Riwayat transaksi",
};

export function PageLabel() {
  const pathname = usePathname();
  return <span className="topbar-page">{LABELS[pathname] ?? ""}</span>;
}
