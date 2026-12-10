"use client";

import { usePathname } from "next/navigation";

const LABELS: Record<string, string> = {
  "/": "Dashboard",
  "/kasir": "Kasir",
};

export function PageLabel() {
  const pathname = usePathname();
  return <span className="topbar-page">{LABELS[pathname] ?? ""}</span>;
}
