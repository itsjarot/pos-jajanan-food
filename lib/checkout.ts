export type Metode = "tunai" | "qris" | "transfer";

export type CheckoutInput = {
  items: { id: string; qty: number }[];
  metode: Metode;
};

export type CheckoutParseResult =
  | { ok: true; value: CheckoutInput }
  | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const METODE: Metode[] = ["tunai", "qris", "transfer"];
const MAX_ITEMS = 50;
const MAX_QTY = 999;

export type CheckoutRpcError = { code?: string; message?: string } | null | undefined;

export function checkoutErrorResponse(error: CheckoutRpcError): {
  status: 400 | 500;
  message: string;
} {
  if (error?.code === "P0001" && error.message) {
    return { status: 400, message: error.message };
  }
  return {
    status: 500,
    message: "Transaksi gagal disimpan. Cek Riwayat sebelum mencoba lagi.",
  };
}

export function parseCheckout(data: unknown): CheckoutParseResult {
  if (!data || typeof data !== "object") {
    return { ok: false, error: "Data tidak valid" };
  }

  const { items, metode } = data as { items?: unknown; metode?: unknown };

  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: "Keranjang masih kosong" };
  }
  if (items.length > MAX_ITEMS) {
    return { ok: false, error: "Terlalu banyak item dalam satu transaksi" };
  }
  if (typeof metode !== "string" || !METODE.includes(metode as Metode)) {
    return { ok: false, error: "Metode pembayaran tidak valid" };
  }

  const parsed: { id: string; qty: number }[] = [];
  const terlihat = new Set<string>();
  for (const item of items) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Item tidak valid" };
    }

    const { id, qty } = item as { id?: unknown; qty?: unknown };
    if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
      return { ok: false, error: "Produk tidak valid" };
    }
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: "Jumlah tidak valid" };
    }
    if (qty > MAX_QTY) {
      return { ok: false, error: "Jumlah melebihi batas" };
    }
    if (terlihat.has(id)) {
      return { ok: false, error: "Produk duplikat dalam keranjang" };
    }
    terlihat.add(id);

    parsed.push({ id, qty });
  }

  return { ok: true, value: { items: parsed, metode: metode as Metode } };
}
