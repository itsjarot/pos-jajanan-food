import { NextResponse } from "next/server";
import { posAccess } from "@/lib/access";
import { getSession } from "@/lib/guard";
import { sameOrigin } from "@/lib/pos/http";
import { buatTransaksi } from "@/lib/pos/transaksi";
import { parseTransaksi } from "@/lib/pos/validasi";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const session = await getSession();
  if (posAccess(session) !== "ok" || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const parsed = parseTransaksi(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const hasil = await buatTransaksi(parsed.value, session.role);
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.message }, { status: hasil.status });
  }

  return NextResponse.json({ ok: true, ...hasil.data });
}
