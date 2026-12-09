import { NextResponse } from "next/server";
import { posAccess } from "@/lib/access";
import { getSession } from "@/lib/guard";
import { sameOrigin } from "@/lib/pos/http";
import { bayarTransaksi } from "@/lib/pos/transaksi";
import { parseBayar } from "@/lib/pos/validasi";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const session = await getSession();
  if (posAccess(session) !== "ok") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const parsed = parseBayar(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { id } = await params;
  const hasil = await bayarTransaksi(id, parsed.value.metode, parsed.value.diterima);
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.message }, { status: hasil.status });
  }

  return NextResponse.json({ ok: true, ...hasil.data });
}
