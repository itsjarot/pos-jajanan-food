export type HasilTambahStok =
  | { ok: true; stok: number }
  | { ok: false; alasan: "tidak_ditemukan" | "konflik" };

export type StokStore = {
  ambil(id: string): Promise<number | null>;
  update(id: string, lama: number, baru: number): Promise<boolean>;
};

export async function tambahStokAman(
  store: StokStore,
  id: string,
  tambah: number,
): Promise<HasilTambahStok> {
  for (let percobaan = 0; percobaan < 3; percobaan += 1) {
    const lama = await store.ambil(id);
    if (lama === null) return { ok: false, alasan: "tidak_ditemukan" };

    const baru = lama + tambah;
    if (await store.update(id, lama, baru)) return { ok: true, stok: baru };
  }

  return { ok: false, alasan: "konflik" };
}
