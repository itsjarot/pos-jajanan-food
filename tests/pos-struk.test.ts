import { describe, expect, it } from "vitest";
import type { ItemKeranjang } from "@/lib/pos/keranjang";
import { strukDariKeranjang, strukDariTransaksi } from "@/lib/pos/struk";
import type { TransaksiAntrean } from "@/lib/pos/types";

function itemKeranjang(over: Partial<ItemKeranjang> = {}): ItemKeranjang {
  return {
    key: "k1",
    varianId: "v1",
    kategoriNama: "Pisang Kembung",
    varianNama: "Cokelat",
    hargaVarian: 10000,
    topping: [{ id: "t1", nama: "Keju", harga: 2000 }],
    qty: 2,
    catatan: "tanpa oreo",
    ...over,
  };
}

function transaksi(over: Partial<TransaksiAntrean> = {}): TransaksiAntrean {
  return {
    id: "trx-1",
    nomor_antrean: 7,
    tanggal_antrean: "2026-12-12",
    sumber: "ORDER_WA",
    nama_pemesan: "Andi",
    status_bayar: "LUNAS",
    metode_bayar: "TUNAI",
    total: 24000,
    status_dapur: "SELESAI",
    created_at: "2026-12-12T03:04:00.000Z",
    paid_at: "2026-12-12T03:05:00.000Z",
    selesai_at: "2026-12-12T03:20:00.000Z",
    diterima: 50000,
    kembalian: 26000,
    items: [
      {
        id: "i1",
        nama_kategori: "Pisang Kembung",
        nama_varian: "Cokelat",
        harga_varian: 10000,
        qty: 2,
        catatan: "tanpa oreo",
        subtotal: 24000,
        topping: [{ nama: "Keju", harga: 2000 }],
      },
    ],
    ...over,
  };
}

describe("strukDariKeranjang", () => {
  it("menghitung subtotal dari harga varian, topping, dan qty", () => {
    const struk = strukDariKeranjang({
      nomorAntrean: 4,
      total: 24000,
      items: [itemKeranjang()],
      sumber: "WALK_IN",
      namaPemesan: null,
      statusBayar: "LUNAS",
      metode: "TUNAI",
      diterima: 50000,
      waktu: "2026-12-12T03:04:00.000Z",
    });

    expect(struk.items).toHaveLength(1);
    expect(struk.items[0]).toMatchObject({
      nama: "Cokelat",
      qty: 2,
      hargaSatuan: 10000,
      catatan: "tanpa oreo",
      subtotal: 24000,
    });
    expect(struk.items[0].topping).toEqual([{ nama: "Keju", harga: 2000 }]);
  });

  it("mengisi jam masuk, lunas, dan kembalian untuk transaksi baru", () => {
    const waktu = "2026-12-12T03:04:00.000Z";
    const struk = strukDariKeranjang({
      nomorAntrean: 4,
      total: 24000,
      items: [itemKeranjang()],
      sumber: "WALK_IN",
      namaPemesan: null,
      statusBayar: "LUNAS",
      metode: "TUNAI",
      diterima: 50000,
      waktu,
    });

    expect(struk.masukPada).toBe(waktu);
    expect(struk.lunasPada).toBe(waktu);
    expect(struk.selesaiPada).toBeNull();
    expect(struk.diterima).toBe(50000);
    expect(struk.kembalian).toBe(26000);
  });

  it("memakai kembalian dari server bila tersedia", () => {
    const struk = strukDariKeranjang({
      nomorAntrean: 6,
      total: 24000,
      items: [itemKeranjang()],
      sumber: "WALK_IN",
      namaPemesan: null,
      statusBayar: "LUNAS",
      metode: "TUNAI",
      diterima: 50000,
      kembalian: 26000,
      waktu: "2026-12-12T03:04:00.000Z",
    });

    expect(struk.kembalian).toBe(26000);
  });

  it("tidak menghitung kembalian negatif", () => {
    const struk = strukDariKeranjang({
      nomorAntrean: 6,
      total: 24000,
      items: [itemKeranjang()],
      sumber: "WALK_IN",
      namaPemesan: null,
      statusBayar: "LUNAS",
      metode: "TUNAI",
      diterima: 10000,
      waktu: "2026-12-12T03:04:00.000Z",
    });

    expect(struk.kembalian).toBeNull();
  });

  it("subtotal baris menjumlah ke total", () => {
    const item = itemKeranjang();
    const struk = strukDariKeranjang({
      nomorAntrean: 4,
      total: 24000,
      items: [item],
      sumber: "WALK_IN",
      namaPemesan: null,
      statusBayar: "LUNAS",
      metode: "TUNAI",
      waktu: "2026-12-12T03:04:00.000Z",
    });

    expect(struk.items.reduce((total, baris) => total + baris.subtotal, 0)).toBe(
      struk.total,
    );
  });

  it("tidak menghitung kembalian untuk open bill", () => {
    const struk = strukDariKeranjang({
      nomorAntrean: 5,
      total: 24000,
      items: [itemKeranjang()],
      sumber: "ORDER_WA",
      namaPemesan: "Andi",
      statusBayar: "BELUM_BAYAR",
      metode: null,
      waktu: "2026-12-12T03:04:00.000Z",
    });

    expect(struk.lunasPada).toBeNull();
    expect(struk.diterima).toBeNull();
    expect(struk.kembalian).toBeNull();
  });
});

describe("strukDariTransaksi", () => {
  it("memetakan transaksi selesai beserta waktu dan pembayaran", () => {
    const struk = strukDariTransaksi(transaksi());

    expect(struk).toMatchObject({
      nomorAntrean: 7,
      sumber: "ORDER_WA",
      namaPemesan: "Andi",
      statusBayar: "LUNAS",
      metode: "TUNAI",
      total: 24000,
      masukPada: "2026-12-12T03:04:00.000Z",
      lunasPada: "2026-12-12T03:05:00.000Z",
      selesaiPada: "2026-12-12T03:20:00.000Z",
      diterima: 50000,
      kembalian: 26000,
    });
    expect(struk.items[0]).toMatchObject({
      nama: "Cokelat",
      subtotal: 24000,
      catatan: "tanpa oreo",
    });
  });

  it("tetap aman untuk transaksi lama tanpa kolom tambahan", () => {
    const struk = strukDariTransaksi(
      transaksi({ selesai_at: undefined, diterima: undefined, kembalian: undefined }),
    );

    expect(struk.selesaiPada).toBeNull();
    expect(struk.diterima).toBeNull();
    expect(struk.kembalian).toBeNull();
  });
});
