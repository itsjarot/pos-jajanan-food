import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

const METODE_SAH = ["tunai", "qris", "transfer"];

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token, process.env.SESSION_SECRET ?? ""))) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const data = (await request.json().catch(() => ({}))) as {
    items?: { id?: string; qty?: number }[];
    metode?: string;
  };

  const metode = data.metode ?? "tunai";
  if (!METODE_SAH.includes(metode)) {
    return NextResponse.json({ error: "Metode bayar tidak valid" }, { status: 400 });
  }

  const items = (Array.isArray(data.items) ? data.items : [])
    .filter((i) => Number(i?.qty ?? 0) > 0)
    .map((i) => ({ id: String(i.id), qty: Number(i.qty) }));

  if (items.length === 0) {
    return NextResponse.json({ error: "Keranjang kosong" }, { status: 400 });
  }

  try {
    const { db } = await import("@/lib/supabase");
    const hasil = await db().rpc("buat_transaksi", { p_items: items, p_metode: metode });
    if (hasil.error) {
      return NextResponse.json({ error: hasil.error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, id: hasil.data });
  } catch (e) {
    const pesan = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: pesan }, { status: 400 });
  }
}
