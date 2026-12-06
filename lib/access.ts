import type { Role, Session } from "./types";

export type AccessDecision =
  | { type: "allow" }
  | { type: "redirect"; to: string }
  | { type: "unauthorized" }
  | { type: "forbidden" };

const ADMIN_PAGES = ["/", "/kasir", "/produk", "/riwayat"];
const KASIR_PAGES = ["/kasir", "/riwayat"];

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
    if (pathname === "/api/checkout") {
      return session.role === "kasir" ? { type: "allow" } : { type: "forbidden" };
    }
    return { type: "allow" };
  }

  if (session.role === "kasir" && !KASIR_PAGES.includes(pathname)) {
    return { type: "redirect", to: "/kasir" };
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
