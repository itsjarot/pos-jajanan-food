import { describe, expect, it } from "vitest";
import { createSessionToken, verifyPassword, verifySessionToken } from "./auth";

const SECRET = "rahasia-uji-yang-cukup-panjang";

describe("verifyPassword", () => {
  it("menerima password yang sama", async () => {
    expect(await verifyPassword("toko-rahasia-2026", "toko-rahasia-2026")).toBe(true);
  });

  it("menolak password yang berbeda", async () => {
    expect(await verifyPassword("toko-rahasia-2027", "toko-rahasia-2026")).toBe(false);
  });

  it("menolak password dengan panjang berbeda tanpa error", async () => {
    expect(await verifyPassword("pendek", "toko-rahasia-2026")).toBe(false);
  });
});

describe("token sesi", () => {
  it("menerima token yang baru dibuat", async () => {
    const token = await createSessionToken(SECRET);
    expect(await verifySessionToken(token, SECRET)).toBe(true);
  });

  it("menolak token yang sudah kedaluwarsa setelah 31 hari", async () => {
    const dibuat = new Date("2026-12-01T00:00:00Z");
    const token = await createSessionToken(SECRET, dibuat);
    const nanti = new Date(dibuat.getTime() + 31 * 24 * 3600 * 1000);
    expect(await verifySessionToken(token, SECRET, nanti)).toBe(false);
  });

  it("masih menerima token pada hari ke-29", async () => {
    const dibuat = new Date("2026-12-01T00:00:00Z");
    const token = await createSessionToken(SECRET, dibuat);
    const nanti = new Date(dibuat.getTime() + 29 * 24 * 3600 * 1000);
    expect(await verifySessionToken(token, SECRET, nanti)).toBe(true);
  });

  it("menolak signature yang diubah", async () => {
    const token = await createSessionToken(SECRET);
    const rusak = token.slice(0, -2) + (token.endsWith("AA") ? "BB" : "AA");
    expect(await verifySessionToken(rusak, SECRET)).toBe(false);
  });

  it("menolak token dari secret lain", async () => {
    const token = await createSessionToken(SECRET);
    expect(await verifySessionToken(token, "secret-lain-yang-berbeda")).toBe(false);
  });

  it("menolak token kosong atau sampah", async () => {
    expect(await verifySessionToken(undefined, SECRET)).toBe(false);
    expect(await verifySessionToken("", SECRET)).toBe(false);
    expect(await verifySessionToken("abc.def", SECRET)).toBe(false);
  });
});
