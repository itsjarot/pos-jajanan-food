import type { ItemMasuk, MetodeBayar, Sumber, TransaksiMasuk } from "./types";

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const METODE: MetodeBayar[] = ["TUNAI", "QRIS"];
const SUMBER: Sumber[] = ["WALK_IN", "ORDER_WA"];
const MAX_ITEMS = 50;
const MAX_QTY = 999;
const MAX_TOPPING = 20;
const MAX_CATATAN = 100;
const MAX_NAMA = 50;
const MAX_DITERIMA = 999_999_999;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseItems(raw: unknown): ParseResult<ItemMasuk[]> {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: "Keranjang masih kosong" };
  }
  if (raw.length > MAX_ITEMS) {
    return { ok: false, error: "Terlalu banyak item dalam satu transaksi" };
  }

  const items: ItemMasuk[] = [];

  for (const entry of raw) {
    if (!isObject(entry)) {
      return { ok: false, error: "Item tidak valid" };
    }

    const { varian_id, qty, catatan, toppings } = entry;

    if (typeof varian_id !== "string" || !UUID_PATTERN.test(varian_id)) {
      return { ok: false, error: "Varian tidak valid" };
    }
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return { ok: false, error: "Jumlah item tidak valid" };
    }
    if (!Array.isArray(toppings)) {
      return { ok: false, error: "Daftar topping tidak valid" };
    }
    if (toppings.length > MAX_TOPPING) {
      return { ok: false, error: "Terlalu banyak topping untuk satu item" };
    }

    const unik = new Set<string>();
    for (const topping of toppings) {
      if (typeof topping !== "string" || !UUID_PATTERN.test(topping)) {
        return { ok: false, error: "Topping tidak valid" };
      }
      if (unik.has(topping)) {
        return { ok: false, error: "Topping tidak boleh duplikat" };
      }
      unik.add(topping);
    }

    let catatanBersih: string | undefined;
    if (catatan !== undefined && catatan !== null && catatan !== "") {
      if (typeof catatan !== "string") {
        return { ok: false, error: "Catatan item tidak valid" };
      }
      catatanBersih = catatan.trim();
      if (catatanBersih.length > MAX_CATATAN) {
        return { ok: false, error: "Catatan item maksimal 100 karakter" };
      }
      if (catatanBersih === "") catatanBersih = undefined;
    }

    items.push({
      varian_id,
      qty,
      toppings,
      ...(catatanBersih ? { catatan: catatanBersih } : {}),
    });
  }

  return { ok: true, value: items };
}

export function parseTransaksi(data: unknown): ParseResult<TransaksiMasuk> {
  if (!isObject(data)) {
    return { ok: false, error: "Data transaksi tidak valid" };
  }

  const items = parseItems(data.items);
  if (!items.ok) return items;

  if (typeof data.sumber !== "string" || !SUMBER.includes(data.sumber as Sumber)) {
    return { ok: false, error: "Sumber pesanan tidak valid" };
  }
  const sumber = data.sumber as Sumber;

  if (
    typeof data.status_bayar !== "string" ||
    (data.status_bayar !== "LUNAS" && data.status_bayar !== "BELUM_BAYAR")
  ) {
    return { ok: false, error: "Status bayar tidak valid" };
  }
  const statusBayar = data.status_bayar;

  let namaPemesan: string | undefined;
  if (data.nama_pemesan !== undefined && data.nama_pemesan !== null) {
    if (typeof data.nama_pemesan !== "string") {
      return { ok: false, error: "Nama pemesan tidak valid" };
    }
    namaPemesan = data.nama_pemesan.trim();
    if (namaPemesan.length > MAX_NAMA) {
      return { ok: false, error: "Nama pemesan maksimal 50 karakter" };
    }
    if (namaPemesan === "") namaPemesan = undefined;
  }

  if (sumber === "ORDER_WA" && !namaPemesan) {
    return { ok: false, error: "Nama pemesan wajib diisi untuk Order WA" };
  }
  if (sumber === "WALK_IN" && statusBayar === "BELUM_BAYAR") {
    return { ok: false, error: "Pesanan di tempat harus lunas" };
  }

  let metode: MetodeBayar | undefined;
  let diterima: number | undefined;

  if (statusBayar === "LUNAS") {
    if (typeof data.metode !== "string" || !METODE.includes(data.metode as MetodeBayar)) {
      return { ok: false, error: "Metode pembayaran tidak valid" };
    }
    metode = data.metode as MetodeBayar;

    if (metode === "TUNAI") {
      if (
        typeof data.diterima !== "number" ||
        !Number.isInteger(data.diterima) ||
        data.diterima < 0 ||
        data.diterima > MAX_DITERIMA
      ) {
        return { ok: false, error: "Uang diterima tidak valid" };
      }
      diterima = data.diterima;
    }
  }

  return {
    ok: true,
    value: {
      items: items.value,
      sumber,
      status_bayar: statusBayar,
      ...(namaPemesan ? { nama_pemesan: namaPemesan } : {}),
      ...(metode ? { metode } : {}),
      ...(diterima !== undefined ? { diterima } : {}),
    },
  };
}

export function parseBayar(
  data: unknown,
): ParseResult<{ metode: MetodeBayar; diterima?: number }> {
  if (!isObject(data)) {
    return { ok: false, error: "Data pembayaran tidak valid" };
  }
  if (typeof data.metode !== "string" || !METODE.includes(data.metode as MetodeBayar)) {
    return { ok: false, error: "Metode pembayaran tidak valid" };
  }
  const metode = data.metode as MetodeBayar;

  if (metode === "TUNAI") {
    if (
      typeof data.diterima !== "number" ||
      !Number.isInteger(data.diterima) ||
      data.diterima < 0 ||
      data.diterima > MAX_DITERIMA
    ) {
      return { ok: false, error: "Uang diterima tidak valid" };
    }
    return { ok: true, value: { metode, diterima: data.diterima } };
  }

  return { ok: true, value: { metode } };
}

export function parseBatal(data: unknown): ParseResult<{ alasan: string }> {
  if (data !== undefined && data !== null && !isObject(data)) {
    return { ok: false, error: "Data pembatalan tidak valid" };
  }

  const raw = isObject(data) ? data.alasan : undefined;
  if (raw !== undefined && typeof raw !== "string") {
    return { ok: false, error: "Alasan pembatalan tidak valid" };
  }

  const alasan = (raw ?? "").trim();
  if (alasan.length > 250) {
    return { ok: false, error: "Alasan maksimal 250 karakter" };
  }

  return { ok: true, value: { alasan } };
}
