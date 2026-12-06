import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { awalBulanWIB, awalHariWIB, tanggalWIB } from "@/lib/waktu";

describe("waktu WIB", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("awal hari tetap di tanggal yang sama sebelum tengah malam WIB", () => {
    vi.setSystemTime(new Date("2026-12-06T16:59:59Z"));
    expect(awalHariWIB()).toBe("2026-12-06T00:00:00+07:00");
  });

  it("awal hari pindah tanggal tepat 00:00 WIB", () => {
    vi.setSystemTime(new Date("2026-12-06T17:00:00Z"));
    expect(awalHariWIB()).toBe("2026-12-07T00:00:00+07:00");
  });

  it("offset hari dihitung mundur melewati batas bulan", () => {
    vi.setSystemTime(new Date("2026-12-06T10:00:00Z"));
    expect(awalHariWIB(6)).toBe("2026-11-30T00:00:00+07:00");
  });

  it("awal bulan memakai tanggal WIB", () => {
    vi.setSystemTime(new Date("2026-11-30T17:00:00Z"));
    expect(awalBulanWIB()).toBe("2026-12-01T00:00:00+07:00");
  });

  it("tanggal WIB memetakan 17:00 UTC ke hari berikutnya", () => {
    expect(tanggalWIB("2026-12-06T16:59:59Z")).toBe("2026-12-06");
    expect(tanggalWIB("2026-12-06T17:00:00Z")).toBe("2026-12-07");
  });
});
