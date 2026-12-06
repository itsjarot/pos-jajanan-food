import { describe, expect, it } from "vitest";
import { checkoutAccess, decideAccess, safeNext } from "@/lib/access";
import type { Session } from "@/lib/types";

const admin: Session = { role: "admin", exp: 9999999999 };
const kasir: Session = { role: "kasir", exp: 9999999999 };

describe("decideAccess", () => {
  it("mengalihkan halaman tanpa sesi ke login", () => {
    expect(decideAccess("/", null)).toEqual({ type: "redirect", to: "/login?next=%2F" });
  });

  it("membalas 401 untuk API tanpa sesi", () => {
    expect(decideAccess("/api/checkout", null)).toEqual({ type: "unauthorized" });
  });

  it("mengizinkan halaman login tanpa sesi", () => {
    expect(decideAccess("/login", null)).toEqual({ type: "allow" });
  });

  it("mengalihkan pengguna yang sudah login dari halaman login", () => {
    expect(decideAccess("/login", admin)).toEqual({ type: "redirect", to: "/" });
    expect(decideAccess("/login", kasir)).toEqual({ type: "redirect", to: "/kasir" });
  });

  it("mengalihkan kasir dari halaman admin", () => {
    expect(decideAccess("/", kasir)).toEqual({ type: "redirect", to: "/kasir" });
    expect(decideAccess("/produk", kasir)).toEqual({ type: "redirect", to: "/kasir" });
  });

  it("mengizinkan kasir membuka kasir dan riwayat", () => {
    expect(decideAccess("/kasir", kasir)).toEqual({ type: "allow" });
    expect(decideAccess("/riwayat", kasir)).toEqual({ type: "allow" });
  });

  it("menolak admin memanggil checkout", () => {
    expect(decideAccess("/api/checkout", admin)).toEqual({ type: "forbidden" });
  });

  it("mengizinkan kasir memanggil checkout", () => {
    expect(decideAccess("/api/checkout", kasir)).toEqual({ type: "allow" });
  });
});

describe("safeNext", () => {
  it("mengizinkan path internal yang sesuai peran", () => {
    expect(safeNext("/produk", "admin")).toBe("/produk");
    expect(safeNext("/riwayat", "kasir")).toBe("/riwayat");
  });

  it("menolak URL eksternal dan path di luar peran", () => {
    expect(safeNext("https://evil.example", "admin")).toBeNull();
    expect(safeNext("//evil.example", "admin")).toBeNull();
    expect(safeNext("/produk", "kasir")).toBeNull();
    expect(safeNext("/login", "admin")).toBeNull();
  });
});

describe("default-deny API", () => {
  it("menolak API lain selain checkout", () => {
    expect(decideAccess("/api/lain", admin)).toEqual({ type: "forbidden" });
    expect(decideAccess("/api/lain", kasir)).toEqual({ type: "forbidden" });
  });

  it("checkoutAccess memetakan sesi dengan benar", () => {
    expect(checkoutAccess(null)).toBe("unauthorized");
    expect(checkoutAccess(admin)).toBe("forbidden");
    expect(checkoutAccess(kasir)).toBe("ok");
  });
});
