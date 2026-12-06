import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  COOKIE_NAME,
  authConfigError,
  checkPassword,
  createSession,
  verifySession,
} from "@/lib/auth";

const NOW = Date.parse("2026-12-06T10:00:00Z");

beforeEach(() => {
  process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";
  process.env.ADMIN_PASSWORD = "admin-test-password";
  process.env.KASIR_PASSWORD = "kasir-test-password";
});

afterEach(() => {
  process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";
  process.env.ADMIN_PASSWORD = "admin-test-password";
  process.env.KASIR_PASSWORD = "kasir-test-password";
});

describe("auth", () => {
  it("membuat dan memverifikasi sesi", async () => {
    const token = await createSession("kasir", NOW);
    const session = await verifySession(token, NOW);
    expect(session?.role).toBe("kasir");
    expect(session?.exp).toBeGreaterThan(Math.floor(NOW / 1000));
  });

  it("menolak signature yang diubah", async () => {
    const token = await createSession("admin", NOW);
    const [payload, signature] = token.split(".");
    const tampered = `${payload}.${signature.slice(0, -2)}xx`;
    expect(await verifySession(tampered, NOW)).toBeNull();
  });

  it("menolak payload yang diubah", async () => {
    const token = await createSession("kasir", NOW);
    const payload = Buffer.from(
      JSON.stringify({ role: "admin", exp: Math.floor(NOW / 1000) + 3600 }),
    ).toString("base64url");
    expect(await verifySession(`${payload}.${token.split(".")[1]}`, NOW)).toBeNull();
  });

  it("menolak token kedaluwarsa", async () => {
    const token = await createSession("kasir", NOW);
    expect(await verifySession(token, NOW + 13 * 60 * 60 * 1000)).toBeNull();
  });

  it("menerima password yang benar dan menolak yang salah", async () => {
    expect(await checkPassword("admin", "admin-test-password")).toBe(true);
    expect(await checkPassword("admin", "kasir-test-password")).toBe(false);
    expect(await checkPassword("kasir", "kasir-test-password")).toBe(true);
  });

  it("menolak password jika env hilang", async () => {
    delete process.env.ADMIN_PASSWORD;
    expect(await checkPassword("admin", "admin-test-password")).toBe(false);
  });

  it("menolak konfigurasi jika password sama", async () => {
    process.env.KASIR_PASSWORD = process.env.ADMIN_PASSWORD;
    expect(await checkPassword("kasir", "admin-test-password")).toBe(false);
    expect(authConfigError()).not.toBeNull();
  });

  it("cookie name stabil", () => {
    expect(COOKIE_NAME).toBe("kasir_session");
  });

  it("mengembalikan null untuk cookie rusak, bukan melempar", async () => {
    for (const token of ["a.b", "a.!!!!", "!!!.AAAA", "abc", "a.", ".b"]) {
      await expect(verifySession(token, NOW)).resolves.toBeNull();
    }
  });

  it("authConfigError menerima konfigurasi valid", () => {
    expect(authConfigError()).toBeNull();
  });

  it("authConfigError menolak password atau secret pendek", () => {
    process.env.ADMIN_PASSWORD = "pendek";
    expect(authConfigError()).not.toBeNull();

    process.env.SESSION_SECRET = "pendek";
    expect(authConfigError()).not.toBeNull();
  });
});
