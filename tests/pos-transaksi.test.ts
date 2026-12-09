import { describe, expect, it, vi } from "vitest";
import type { TransaksiMasuk } from "@/lib/pos/types";
import {
  batalkanTransaksi,
  bayarTransaksi,
  buatTransaksi,
  selesaikanTransaksi,
} from "@/lib/pos/transaksi";

const ITEM = {
  varian_id: "0b6f3c8e-6a1a-4f2b-9c3d-2e1f0a9b8c7d",
  qty: 1,
  toppings: [],
};

function fake(data: unknown, error: unknown = null) {
  const rpc = vi.fn().mockResolvedValue({ data, error });
  return { rpc, db: { rpc } as never };
}

const openBill: TransaksiMasuk = {
  items: [ITEM],
  sumber: "ORDER_WA",
  nama_pemesan: "Budi",
  status_bayar: "BELUM_BAYAR",
};

describe("buatTransaksi", () => {
  it("mengirim payload apa adanya dan null untuk parameter opsional", async () => {
    const { rpc, db } = fake({
      id: "t1",
      nomor_antrean: 7,
      total: 10000,
      kembalian: null,
      status_bayar: "BELUM_BAYAR",
      paid_at: null,
    });

    const hasil = await buatTransaksi(openBill, "kasir", db);

    expect(rpc).toHaveBeenCalledWith("buat_transaksi", {
      p_items: openBill.items,
      p_sumber: "ORDER_WA",
      p_nama_pemesan: "Budi",
      p_status_bayar: "BELUM_BAYAR",
      p_metode: null,
      p_diterima: null,
      p_created_by: "kasir",
    });
    expect(hasil.ok).toBe(true);
  });

  it("memetakan error bisnis P0001 ke 400", async () => {
    const { db } = fake(null, { code: "P0001", message: "Walk-in harus lunas" });
    const hasil = await buatTransaksi(openBill, "kasir", db);
    expect(hasil).toEqual({ ok: false, status: 400, message: "Walk-in harus lunas" });
  });

  it("menyembunyikan error internal", async () => {
    const { db } = fake(null, { code: "XX000", message: "fetch failed" });
    const hasil = await buatTransaksi(openBill, "kasir", db);
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.status).toBe(500);
      expect(hasil.message).not.toContain("fetch failed");
    }
  });
});

describe("bayarTransaksi", () => {
  it("mengirim metode dan uang diterima, lalu mengembalikan kembalian", async () => {
    const { rpc, db } = fake({ kembalian: 3000 });
    const hasil = await bayarTransaksi("t1", "TUNAI", 20000, db);

    expect(rpc).toHaveBeenCalledWith("bayar_transaksi", {
      p_id: "t1",
      p_metode: "TUNAI",
      p_diterima: 20000,
    });
    expect(hasil).toEqual({ ok: true, data: { kembalian: 3000 } });
  });

  it("mengirim null untuk QRIS tanpa uang diterima", async () => {
    const { rpc, db } = fake({ kembalian: null });
    await bayarTransaksi("t1", "QRIS", undefined, db);
    expect(rpc).toHaveBeenCalledWith("bayar_transaksi", {
      p_id: "t1",
      p_metode: "QRIS",
      p_diterima: null,
    });
  });
});

describe("batalkanTransaksi", () => {
  it("hanya mengirim id dan alasan", async () => {
    const { rpc, db } = fake({ id: "t1", status_bayar: "DIBATALKAN" });
    const hasil = await batalkanTransaksi("t1", "salah input", db);
    expect(rpc).toHaveBeenCalledWith("batalkan_transaksi", {
      p_id: "t1",
      p_alasan: "salah input",
    });
    expect(hasil).toEqual({ ok: true, data: null });
  });
});

describe("selesaikanTransaksi", () => {
  it("hanya mengirim id", async () => {
    const { rpc, db } = fake({ id: "t1", status_dapur: "SELESAI" });
    const hasil = await selesaikanTransaksi("t1", db);
    expect(rpc).toHaveBeenCalledWith("selesaikan_transaksi", { p_id: "t1" });
    expect(hasil).toEqual({ ok: true, data: null });
  });
});
