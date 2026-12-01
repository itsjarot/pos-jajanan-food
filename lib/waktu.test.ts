import { describe, expect, it } from "vitest";
import { awalBulan, awalHari, keIsoWib, tanggalWib } from "./waktu";

// 2026-11-30T20:00:00Z = 2026-12-01 03:00 WIB
const DINI_HARI_DESEMBER = new Date("2026-11-30T20:00:00Z");

describe("awalHari", () => {
  it("memakai tanggal WIB, bukan tanggal UTC", () => {
    expect(awalHari(DINI_HARI_DESEMBER).toISOString()).toBe("2026-11-30T17:00:00.000Z");
  });

  it("mundur beberapa hari", () => {
    expect(awalHari(DINI_HARI_DESEMBER, 6).toISOString()).toBe("2026-11-24T17:00:00.000Z");
  });
});

describe("awalBulan", () => {
  it("memakai tanggal 1 WIB walau UTC masih bulan lalu", () => {
    expect(awalBulan(DINI_HARI_DESEMBER).toISOString()).toBe("2026-11-30T17:00:00.000Z");
  });

  it("melewati pergantian bulan WIB (1 Januari 01:00 WIB)", () => {
    expect(awalBulan(new Date("2026-12-31T18:00:00Z")).toISOString()).toBe("2026-12-31T17:00:00.000Z");
  });
});

describe("keIsoWib", () => {
  it("menulis offset +07:00", () => {
    expect(keIsoWib(new Date("2026-12-01T07:05:00Z"))).toBe("2026-12-01T14:05:00+07:00");
  });
});

describe("tanggalWib", () => {
  it("mengembalikan tanggal WIB yyyy-mm-dd", () => {
    expect(tanggalWib(DINI_HARI_DESEMBER)).toBe("2026-12-01");
  });
});
