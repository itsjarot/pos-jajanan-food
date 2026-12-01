import { describe, expect, it } from "vitest";
import { kumpulkanSemua } from "./queries";

describe("kumpulkanSemua", () => {
  it("menggabungkan halaman sampai halaman terakhir yang tidak penuh", async () => {
    const semua = [1, 2, 3, 4, 5, 6, 7];
    const dipanggil: [number, number][] = [];

    const hasil = await kumpulkanSemua(
      async (dari, sampai) => {
        dipanggil.push([dari, sampai]);
        return { data: semua.slice(dari, sampai + 1), error: null };
      },
      3,
    );

    expect(hasil).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(dipanggil).toEqual([
      [0, 2],
      [3, 5],
      [6, 8],
    ]);
  });

  it("melaporkan error dari halaman mana pun", async () => {
    await expect(
      kumpulkanSemua(async () => ({ data: null, error: { message: "jaringan putus" } }), 3),
    ).rejects.toThrow("jaringan putus");
  });

  it("berhenti kalau halaman kosong", async () => {
    const hasil = await kumpulkanSemua(async () => ({ data: [], error: null }), 3);
    expect(hasil).toEqual([]);
  });
});
