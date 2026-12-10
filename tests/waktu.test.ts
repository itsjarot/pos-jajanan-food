import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { awalBulanWITA, awalHariWITA, tanggalWITA } from "@/lib/waktu";

describe("waktu WITA", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("awal hari tetap di tanggal yang sama sebelum tengah malam WITA", () => {
    vi.setSystemTime(new Date("2026-12-06T15:59:59Z"));
    expect(awalHariWITA()).toBe("2026-12-06T00:00:00+08:00");
  });

  it("awal hari pindah tanggal tepat 00:00 WITA", () => {
    vi.setSystemTime(new Date("2026-12-06T16:00:00Z"));
    expect(awalHariWITA()).toBe("2026-12-07T00:00:00+08:00");
  });

  it("offset hari dihitung mundur melewati batas bulan", () => {
    vi.setSystemTime(new Date("2026-12-06T10:00:00Z"));
    expect(awalHariWITA(6)).toBe("2026-11-30T00:00:00+08:00");
  });

  it("awal bulan memakai tanggal WITA", () => {
    vi.setSystemTime(new Date("2026-11-30T16:00:00Z"));
    expect(awalBulanWITA()).toBe("2026-12-01T00:00:00+08:00");
  });

  it("tanggal WITA memetakan 16:00 UTC ke hari berikutnya", () => {
    expect(tanggalWITA("2026-12-06T15:59:59Z")).toBe("2026-12-06");
    expect(tanggalWITA("2026-12-06T16:00:00Z")).toBe("2026-12-07");
  });
});
