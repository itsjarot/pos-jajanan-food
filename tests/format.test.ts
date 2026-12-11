import { describe, expect, it } from "vitest";
import { angka, formatJamWITA, formatTanggalWITA, rupiah } from "@/lib/format";

describe("format", () => {
  it("memformat rupiah dengan titik ribuan", () => {
    expect(rupiah(18000)).toBe("Rp 18.000");
    expect(rupiah(1234567)).toBe("Rp 1.234.567");
    expect(rupiah(0)).toBe("Rp 0");
    expect(rupiah(null)).toBe("Rp 0");
  });

  it("memformat angka tanpa awalan rupiah untuk isian uang", () => {
    expect(angka(50000)).toBe("50.000");
    expect(angka(5000)).toBe("5.000");
    expect(angka(1500000)).toBe("1.500.000");
    expect(angka(0)).toBe("0");
  });

  it("memformat tanggal dalam WITA", () => {
    expect(formatTanggalWITA("2026-12-06T14:30:00Z")).toBe("06/12/2026 22:30");
    expect(formatTanggalWITA("2026-12-06T17:05:00Z")).toBe("07/12/2026 01:05");
  });

  it("memformat jam WITA dua digit", () => {
    expect(formatJamWITA("2026-12-06T14:30:00Z")).toBe("22:30");
    expect(formatJamWITA("2026-12-06T17:05:00Z")).toBe("01:05");
  });
});
