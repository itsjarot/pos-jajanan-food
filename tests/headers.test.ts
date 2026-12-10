import { describe, expect, it } from "vitest";
import {
  bangunCsp,
  cacheAsetGambar,
  headerKeamanan,
  perluRedirectHttps,
} from "@/lib/headers";

describe("bangunCsp", () => {
  it("memakai nonce dan strict-dynamic untuk script", () => {
    const csp = bangunCsp("abc123", false);

    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("img-src 'self' blob: data:");
    expect(csp).toContain("font-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("menambah unsafe-eval hanya di dev", () => {
    expect(bangunCsp("n", true)).toContain("'unsafe-eval'");
  });

  it("tetap menghasilkan satu baris tanpa newline", () => {
    expect(bangunCsp("n", false)).not.toContain("\n");
  });
});

describe("headerKeamanan", () => {
  it("mengirim HSTS hanya di production", () => {
    const prod = headerKeamanan(true).map((header) => header.key);
    const dev = headerKeamanan(false).map((header) => header.key);

    expect(prod).toContain("Strict-Transport-Security");
    expect(dev).not.toContain("Strict-Transport-Security");
  });

  it("memuat header wajib dengan nilai yang benar", () => {
    const map = Object.fromEntries(
      headerKeamanan(true).map((header) => [header.key, header.value]),
    );

    expect(map["X-Frame-Options"]).toBe("DENY");
    expect(map["X-Content-Type-Options"]).toBe("nosniff");
    expect(map["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(map["Permissions-Policy"]).toContain("camera=()");
    expect(map["Permissions-Policy"]).toContain("geolocation=()");
    expect(map["Strict-Transport-Security"]).toContain("max-age=63072000");
  });
});

describe("cacheAsetGambar", () => {
  it("memakai cache satu hari yang boleh revalidasi", () => {
    expect(cacheAsetGambar()).toEqual({
      key: "Cache-Control",
      value: "public, max-age=86400, stale-while-revalidate=604800",
    });
    expect(cacheAsetGambar().value).not.toContain("immutable");
  });
});

describe("perluRedirectHttps", () => {
  it("hanya true untuk http di production", () => {
    expect(perluRedirectHttps({ isProd: true, protokol: "http" })).toBe(true);
    expect(perluRedirectHttps({ isProd: true, protokol: "https" })).toBe(false);
    expect(perluRedirectHttps({ isProd: false, protokol: "http" })).toBe(false);
    expect(perluRedirectHttps({ isProd: true, protokol: null })).toBe(false);
  });

  it("tidak mengalihkan host lokal saat uji produksi", () => {
    expect(
      perluRedirectHttps({ isProd: true, protokol: "http", host: "localhost:3000" }),
    ).toBe(false);
    expect(
      perluRedirectHttps({ isProd: true, protokol: "http", host: "127.0.0.1:3000" }),
    ).toBe(false);
    expect(
      perluRedirectHttps({
        isProd: true,
        protokol: "http",
        host: "kasir.netlify.app",
      }),
    ).toBe(true);
  });
});
