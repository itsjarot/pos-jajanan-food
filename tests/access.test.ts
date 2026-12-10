import { describe, expect, it } from "vitest";
import { decideAccess, posAccess, safeNext } from "@/lib/access";
import { sameOrigin } from "@/lib/pos/http";
import type { Session } from "@/lib/types";

const admin: Session = { role: "admin", exp: 9999999999 };
const kasir: Session = { role: "kasir", exp: 9999999999 };

describe("decideAccess", () => {
  it("mengalihkan halaman tanpa sesi ke login", () => {
    expect(decideAccess("/", null)).toEqual({ type: "redirect", to: "/login?next=%2F" });
  });

  it("membalas 401 untuk API tanpa sesi", () => {
    expect(decideAccess("/api/transaksi", null)).toEqual({ type: "unauthorized" });
  });

  it("mengizinkan halaman login tanpa sesi", () => {
    expect(decideAccess("/login", null)).toEqual({ type: "allow" });
  });

  it("mengalihkan pengguna yang sudah login dari halaman login", () => {
    expect(decideAccess("/login", admin)).toEqual({ type: "redirect", to: "/" });
    expect(decideAccess("/login", kasir)).toEqual({ type: "redirect", to: "/kasir" });
  });

  it("mengizinkan admin membuka dashboard dan kasir", () => {
    expect(decideAccess("/", admin)).toEqual({ type: "allow" });
    expect(decideAccess("/kasir", admin)).toEqual({ type: "allow" });
  });

  it("mengalihkan kasir dari dashboard ke POS dengan pesan izin", () => {
    expect(decideAccess("/", kasir)).toEqual({ type: "redirect", to: "/kasir?denied=1" });
    expect(decideAccess("/kasir", kasir)).toEqual({ type: "allow" });
  });

  it("mengalihkan halaman lama yang sudah dipensiunkan", () => {
    expect(decideAccess("/produk", admin)).toEqual({ type: "redirect", to: "/" });
    expect(decideAccess("/produk", kasir)).toEqual({
      type: "redirect",
      to: "/kasir?denied=1",
    });
  });

  it("mengizinkan kedua peran memanggil API POS", () => {
    for (const path of [
      "/api/transaksi",
      "/api/transaksi/abc/bayar",
      "/api/transaksi/abc/batal",
      "/api/antrean/abc/selesai",
    ]) {
      expect(decideAccess(path, admin)).toEqual({ type: "allow" });
      expect(decideAccess(path, kasir)).toEqual({ type: "allow" });
    }
  });

  it("menolak API lain", () => {
    expect(decideAccess("/api/checkout", admin)).toEqual({ type: "forbidden" });
    expect(decideAccess("/api/lain", kasir)).toEqual({ type: "forbidden" });
  });
});

describe("posAccess", () => {
  it("mengizinkan kedua peran", () => {
    expect(posAccess(admin)).toBe("ok");
    expect(posAccess(kasir)).toBe("ok");
  });

  it("menolak tanpa sesi", () => {
    expect(posAccess(null)).toBe("unauthorized");
  });
});

describe("safeNext", () => {
  it("mengizinkan path POS untuk kedua peran", () => {
    expect(safeNext("/kasir", "admin")).toBe("/kasir");
    expect(safeNext("/kasir", "kasir")).toBe("/kasir");
    expect(safeNext("/", "admin")).toBe("/");
    expect(safeNext("/", "kasir")).toBeNull();
  });

  it("menolak URL eksternal dan path lama", () => {
    expect(safeNext("https://evil.example", "admin")).toBeNull();
    expect(safeNext("//evil.example", "admin")).toBeNull();
    expect(safeNext("/produk", "admin")).toBeNull();
    expect(safeNext("/login", "kasir")).toBeNull();
  });
});

describe("sameOrigin", () => {
  it("menerima request tanpa Origin", () => {
    expect(sameOrigin(new Request("https://kasir.test/api/transaksi"))).toBe(true);
  });

  it("menerima Origin yang sama dengan Host", () => {
    const request = new Request("https://kasir.test/api/transaksi", {
      headers: { origin: "https://kasir.test", host: "kasir.test" },
    });
    expect(sameOrigin(request)).toBe(true);
  });

  it("menolak Origin yang berbeda", () => {
    const request = new Request("https://kasir.test/api/transaksi", {
      headers: { origin: "https://evil.test", host: "kasir.test" },
    });
    expect(sameOrigin(request)).toBe(false);
  });

  it("menolak Origin yang tidak valid", () => {
    const request = new Request("https://kasir.test/api/transaksi", {
      headers: { origin: "bukan-url", host: "kasir.test" },
    });
    expect(sameOrigin(request)).toBe(false);
  });
});
