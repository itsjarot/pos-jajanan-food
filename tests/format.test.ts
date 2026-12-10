import { describe, expect, it } from "vitest";
import { formatJamWIB, formatTanggalWIB, rupiah } from "@/lib/format";

describe("format", () => {
  it("memformat rupiah dengan titik ribuan", () => {
    expect(rupiah(18000)).toBe("Rp 18.000");
    expect(rupiah(1234567)).toBe("Rp 1.234.567");
    expect(rupiah(0)).toBe("Rp 0");
    expect(rupiah(null)).toBe("Rp 0");
  });

  it("memformat tanggal dalam WIB", () => {
    expect(formatTanggalWIB("2026-12-06T14:30:00Z")).toBe("06/12/2026 21:30");
    expect(formatTanggalWIB("2026-12-06T17:05:00Z")).toBe("07/12/2026 00:05");
  });

  it("memformat jam WIB dua digit", () => {
    expect(formatJamWIB("2026-12-06T14:30:00Z")).toBe("21:30");
    expect(formatJamWIB("2026-12-06T17:05:00Z")).toBe("00:05");
  });
});
