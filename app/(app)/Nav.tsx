"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Role } from "@/lib/types";

type Item = { href: string; label: string; icon: ReactNode };

const ringkasanIcon = (
  <svg viewBox="0 0 24 24">
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </svg>
);

const kasirIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M4 8h16l-1 12H5L4 8Z" />
    <path d="M8 8V6a4 4 0 0 1 8 0v2M8 12h.01M12 12h.01M16 12h.01" />
  </svg>
);

const produkIcon = (
  <svg viewBox="0 0 24 24">
    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
    <path d="m4.5 7.7 7.5 4.4 7.5-4.4M12 12.1V21M8 5.2l8 4.5" />
  </svg>
);

const riwayatIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M3.5 12a8.5 8.5 0 1 0 2.2-5.7L3.5 8.5" />
    <path d="M3.5 4.5v4h4M12 7v5l3.2 2" />
  </svg>
);

const MENU: Record<Role, Item[]> = {
  admin: [
    { href: "/", label: "Ringkasan", icon: ringkasanIcon },
    { href: "/kasir", label: "Kasir", icon: kasirIcon },
    { href: "/produk", label: "Produk & stok", icon: produkIcon },
    { href: "/riwayat", label: "Riwayat transaksi", icon: riwayatIcon },
  ],
  kasir: [
    { href: "/kasir", label: "Kasir", icon: kasirIcon },
    { href: "/riwayat", label: "Riwayat hari ini", icon: riwayatIcon },
  ],
};

export function Nav({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <nav className="sidebar-nav" aria-label="Navigasi utama">
      {MENU[role].map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item${active ? " active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="nav-ico" aria-hidden="true">
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
