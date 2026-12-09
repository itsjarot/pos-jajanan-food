import { describe, expect, it } from "vitest";
import { bisaBatal, bisaBayar, bisaSelesai } from "@/lib/pos/status";
import type { StatusBayar, StatusDapur } from "@/lib/pos/types";

function t(status_bayar: StatusBayar, status_dapur: StatusDapur) {
  return { status_bayar, status_dapur };
}

describe("aksi transaksi", () => {
  it("LUNAS + DIPROSES hanya bisa diselesaikan", () => {
    expect(bisaBayar(t("LUNAS", "DIPROSES"))).toBe(false);
    expect(bisaBatal(t("LUNAS", "DIPROSES"))).toBe(false);
    expect(bisaSelesai(t("LUNAS", "DIPROSES"))).toBe(true);
  });

  it("BELUM_BAYAR + DIPROSES bisa bayar, batal, dan selesai", () => {
    expect(bisaBayar(t("BELUM_BAYAR", "DIPROSES"))).toBe(true);
    expect(bisaBatal(t("BELUM_BAYAR", "DIPROSES"))).toBe(true);
    expect(bisaSelesai(t("BELUM_BAYAR", "DIPROSES"))).toBe(true);
  });

  it("BELUM_BAYAR + SELESAI masih bisa dibayar/dibatalkan", () => {
    expect(bisaBayar(t("BELUM_BAYAR", "SELESAI"))).toBe(true);
    expect(bisaBatal(t("BELUM_BAYAR", "SELESAI"))).toBe(true);
    expect(bisaSelesai(t("BELUM_BAYAR", "SELESAI"))).toBe(false);
  });

  it("LUNAS + SELESAI tidak punya aksi", () => {
    expect(bisaBayar(t("LUNAS", "SELESAI"))).toBe(false);
    expect(bisaBatal(t("LUNAS", "SELESAI"))).toBe(false);
    expect(bisaSelesai(t("LUNAS", "SELESAI"))).toBe(false);
  });

  it("DIBATALKAN tidak punya aksi", () => {
    expect(bisaBayar(t("DIBATALKAN", "DIPROSES"))).toBe(false);
    expect(bisaBatal(t("DIBATALKAN", "DIPROSES"))).toBe(false);
    expect(bisaSelesai(t("DIBATALKAN", "DIPROSES"))).toBe(false);
  });
});
