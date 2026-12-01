import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

const METODE_SAH = ["tunai", "qris", "transfer"];

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token, process.env.SESSION_SECRET ?? ""))) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const mentah = await request.json().catch(() => undefined);
  if (mentah === null || typeof mentah !== "object" || Array.isArray(mentah)) {
    return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  }

  const data = mentah as { items?: { id?: string; qty?: number }[]; metode?: string };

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

  let id: string;
  try {
    const { db } = await import("@/lib/supabase");
    const hasil = await db().rpc("buat_transaksi", { p_items: items, p_metode: metode });
    if (hasil.error) {
      return NextResponse.json({ error: hasil.error.message }, { status: 400 });
    }
    id = String(hasil.data);
  } catch (e) {
    const pesan = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: pesan }, { status: 500 });
  }

  // Total otoritatif dari database, bukan dari state browser.
  let total: number | null = null;
  try {
    const { db } = await import("@/lib/supabase");
    const baris = await db().from("transaksi").select("total").eq("id", id).single();
    if (!baris.error && baris.data) total = Number(baris.data.total);
  } catch {
    total = null;
  }

  return NextResponse.json({ ok: true, id, total });
}
