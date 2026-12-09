"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/types";

const kasirIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M4 8h16l-1 12H5L4 8Z" />
    <path d="M8 8V6a4 4 0 0 1 8 0v2M8 12h.01M12 12h.01M16 12h.01" />
  </svg>
);

export function Nav({ role }: { role: Role }) {
  void role;
  const pathname = usePathname();
  const active = pathname === "/" || pathname === "/kasir";

  return (
    <nav className="sidebar-nav" aria-label="Navigasi utama">
      <Link
        href="/kasir"
        className={`nav-item${active ? " active" : ""}`}
        aria-current={active ? "page" : undefined}
      >
        <span className="nav-ico" aria-hidden="true">
          {kasirIcon}
        </span>
        Kasir
      </Link>
    </nav>
  );
}
