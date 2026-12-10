"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/types";

const dashboardIcon = (
  <svg viewBox="0 0 24 24">
    <rect x="4" y="4" width="7" height="7" rx="1.2" />
    <rect x="13" y="4" width="7" height="7" rx="1.2" />
    <rect x="4" y="13" width="7" height="7" rx="1.2" />
    <rect x="13" y="13" width="7" height="7" rx="1.2" />
  </svg>
);

const kasirIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M4 8h16l-1 12H5L4 8Z" />
    <path d="M8 8V6a4 4 0 0 1 8 0v2M8 12h.01M12 12h.01M16 12h.01" />
  </svg>
);

export function Nav({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <nav className="sidebar-nav" aria-label="Navigasi utama">
      {role === "admin" ? (
        <Link
          href="/"
          className={`nav-item${pathname === "/" ? " active" : ""}`}
          aria-current={pathname === "/" ? "page" : undefined}
        >
          <span className="nav-ico" aria-hidden="true">
            {dashboardIcon}
          </span>
          Dashboard
        </Link>
      ) : null}
      <Link
        href="/kasir"
        className={`nav-item${pathname === "/kasir" ? " active" : ""}`}
        aria-current={pathname === "/kasir" ? "page" : undefined}
      >
        <span className="nav-ico" aria-hidden="true">
          {kasirIcon}
        </span>
        Kasir
      </Link>
    </nav>
  );
}
