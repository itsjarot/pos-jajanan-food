"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tautan = { href: string; label: string; ico: React.ReactNode };

const TAUTAN: Tautan[] = [
  {
    href: "/",
    label: "Ringkasan",
    ico: (
      <svg viewBox="0 0 24 24">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/kasir",
    label: "Kasir",
    ico: (
      <svg viewBox="0 0 24 24">
        <path d="M4 8h16l-1 12H5L4 8Z" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2M8 12h.01M12 12h.01M16 12h.01" />
      </svg>
    ),
  },
  {
    href: "/produk",
    label: "Produk & stok",
    ico: (
      <svg viewBox="0 0 24 24">
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
        <path d="m4.5 7.7 7.5 4.4 7.5-4.4M12 12.1V21M8 5.2l8 4.5" />
      </svg>
    ),
  },
  {
    href: "/riwayat",
    label: "Riwayat transaksi",
    ico: (
      <svg viewBox="0 0 24 24">
        <path d="M3.5 12a8.5 8.5 0 1 0 2.2-5.7L3.5 8.5" />
        <path d="M3.5 4.5v4h4M12 7v5l3.2 2" />
      </svg>
    ),
  },
];

function tautanAktif(pathname: string): Tautan | undefined {
  return TAUTAN.find((t) => (t.href === "/" ? pathname === "/" : pathname.startsWith(t.href)));
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="sidebar-nav" aria-label="Navigasi utama">
      {TAUTAN.map((t) => {
        const aktif = tautanAktif(pathname)?.href === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`nav-item ${aktif ? "active" : ""}`}
            aria-current={aktif ? "page" : "false"}
          >
            <span className="nav-ico" aria-hidden="true">
              {t.ico}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TopbarPage() {
  const pathname = usePathname();
  return <span className="topbar-page">{tautanAktif(pathname)?.label ?? ""}</span>;
}
