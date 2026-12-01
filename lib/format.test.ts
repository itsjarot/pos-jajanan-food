import { describe, expect, it } from "vitest";
import { rupiah, tgl } from "./format";

describe("rupiah", () => {
  it("memformat angka dengan pemisah ribuan titik", () => {
    expect(rupiah(18000)).toBe("Rp 18.000");
  });

  it("menjumlahkan nilai numeric Supabase yang datang sebagai string", () => {
    expect(rupiah("18000")).toBe("Rp 18.000");
    expect(rupiah("18000.00")).toBe("Rp 18.000");
  });

  it("nilai kosong menjadi Rp 0", () => {
    expect(rupiah(null)).toBe("Rp 0");
    expect(rupiah(undefined)).toBe("Rp 0");
  });

  it("memformat jutaan", () => {
    expect(rupiah(1234567)).toBe("Rp 1.234.567");
  });
});

describe("tgl", () => {
  it("mengubah UTC berakhiran Z ke WIB", () => {
    expect(tgl("2026-12-01T07:05:00Z")).toBe("01/12/2026 14:05");
  });

  it("menangani offset +00:00", () => {
    expect(tgl("2026-12-01T07:05:00+00:00")).toBe("01/12/2026 14:05");
  });

  it("menganggap string tanpa offset sebagai UTC, bukan waktu lokal server", () => {
    expect(tgl("2026-12-01T07:05:00")).toBe("01/12/2026 14:05");
  });

  it("melewati tengah malam WIB dengan tanggal yang benar", () => {
    expect(tgl("2026-11-30T17:30:00Z")).toBe("01/12/2026 00:30");
  });
});
