import { describe, expect, it } from "vitest";
import { saranUang } from "@/lib/pos/uang";

describe("saranUang", () => {
  it("memakai pecahan rupiah: 20rb, 50rb, 100rb", () => {
    expect(saranUang(12000)).toEqual([20000, 50000, 100000]);
  });

  it("tidak menyarankan nominal yang bukan pecahan uang", () => {
    expect(saranUang(10000)).toEqual([20000, 50000, 100000]);
    expect(saranUang(23000)).toEqual([50000, 100000, 200000]);
    expect(saranUang(5000)).toEqual([10000, 20000, 50000]);
    expect(saranUang(1000)).toEqual([2000, 5000, 10000]);
  });

  it("melanjutkan pola 1-2-5 di atas seratus ribu", () => {
    expect(saranUang(150000)).toEqual([200000, 500000, 1000000]);
  });

  it("semua saran lebih besar dari total dan tidak duplikat", () => {
    const hasil = saranUang(23000);

    expect(hasil).toHaveLength(3);
    for (const nilai of hasil) expect(nilai).toBeGreaterThan(23000);
    expect(new Set(hasil).size).toBe(hasil.length);
  });

  it("tidak menyarankan apa pun untuk total nol atau negatif", () => {
    expect(saranUang(0)).toEqual([]);
    expect(saranUang(-1)).toEqual([]);
  });

  it("membulatkan total besar ke pecahan berikutnya", () => {
    expect(saranUang(99000)).toEqual([100000, 200000, 500000]);
  });
});
