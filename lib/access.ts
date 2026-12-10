import type { Role, Session } from "./types";

export type AccessDecision =
  | { type: "allow" }
  | { type: "redirect"; to: string }
  | { type: "unauthorized" }
  | { type: "forbidden" };

const ADMIN_PAGES = ["/", "/kasir"];
const KASIR_PAGES = ["/kasir"];
const API_PREFIXES = ["/api/transaksi", "/api/antrean"];

export type PosAccess = "ok" | "unauthorized";

export function posAccess(session: Session | null): PosAccess {
  return session ? "ok" : "unauthorized";
}

const EKSTENSI_ASET =
  /\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|webmanifest|woff2?|map)$/i;

/**
 * Aset publik (gambar, metadata, berkas statis) tidak boleh melewati
 * allowlist halaman; kalau tidak, file baru akan ter-redirect ke login.
 */
export function asetPublik(pathname: string): boolean {
  return (
    pathname.startsWith("/gambar/") ||
    pathname.startsWith("/.well-known/") ||
    EKSTENSI_ASET.test(pathname)
  );
}

export function decideAccess(
  pathname: string,
  session: Session | null,
): AccessDecision {
  if (pathname === "/login") {
    if (!session) return { type: "allow" };
    return { type: "redirect", to: session.role === "admin" ? "/" : "/kasir" };
  }

  if (!session) {
    if (pathname.startsWith("/api/")) return { type: "unauthorized" };
    return { type: "redirect", to: `/login?next=${encodeURIComponent(pathname)}` };
  }

  if (pathname.startsWith("/api/")) {
    const allowed = API_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
    return allowed ? { type: "allow" } : { type: "forbidden" };
  }

  const pages = session.role === "admin" ? ADMIN_PAGES : KASIR_PAGES;
  if (!pages.includes(pathname)) {
    if (session.role === "kasir") {
      return { type: "redirect", to: "/kasir?denied=1" };
    }
    return { type: "redirect", to: "/" };
  }

  return { type: "allow" };
}

export function safeNext(next: string, role: Role): string | null {
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/login")) {
    return null;
  }

  const allowed = role === "admin" ? ADMIN_PAGES : KASIR_PAGES;
  return allowed.includes(next) ? next : null;
}
