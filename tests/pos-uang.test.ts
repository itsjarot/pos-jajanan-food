import { describe, expect, it } from "vitest";
import { saranUang } from "@/lib/pos/uang";

describe("saranUang", () => {
  it("mengembalikan tiga pembulatan di atas total", () => {
    expect(saranUang(12000)).toEqual([15000, 20000, 50000]);
  });

  it("semua saran lebih besar dari total dan tidak duplikat", () => {
    const hasil = saranUang(23000);

    expect(hasil.length).toBeGreaterThan(0);
    for (const nilai of hasil) expect(nilai).toBeGreaterThan(23000);
    expect(new Set(hasil).size).toBe(hasil.length);
  });

  it("tidak menyarankan apa pun untuk total nol atau negatif", () => {
    expect(saranUang(0)).toEqual([]);
    expect(saranUang(-1)).toEqual([]);
  });

  it("membulatkan total besar ke seratus ribu", () => {
    expect(saranUang(99000)).toEqual([100000]);
  });
});
