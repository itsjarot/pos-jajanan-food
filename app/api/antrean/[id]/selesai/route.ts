import { NextResponse } from "next/server";
import { posAccess } from "@/lib/access";
import { getSession } from "@/lib/guard";
import { sameOrigin } from "@/lib/pos/http";
import { selesaikanTransaksi } from "@/lib/pos/transaksi";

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

  const { id } = await params;
  const hasil = await selesaikanTransaksi(id);
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.message }, { status: hasil.status });
  }

  return NextResponse.json({ ok: true });
}
