import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { config } from "@/proxy";
import { asetPublik } from "@/lib/access";

const matcher = new RegExp(`^${config.matcher[0]}$`);

describe("aset statis POS", () => {
  it("gambar QRIS melewati allowlist halaman sebagai aset publik", () => {
    expect(matcher.test("/gambar/qris.svg")).toBe(true);
    expect(asetPublik("/gambar/qris.svg")).toBe(true);
    expect(matcher.test("/kasir")).toBe(true);
  });

  it("komponen memakai path /gambar/qris.svg", () => {
    for (const file of [
      "app/(app)/kasir/Pembayaran.tsx",
      "app/(app)/kasir/BayarDialog.tsx",
    ]) {
      expect(readFileSync(file, "utf8")).toContain('src="/gambar/qris.svg"');
    }
  });
});
