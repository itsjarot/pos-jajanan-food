import { NextResponse } from "next/server";
import { checkoutAccess } from "@/lib/access";
import { checkoutErrorResponse, parseCheckout } from "@/lib/checkout";
import { getSession } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const session = await getSession();
  const access = checkoutAccess(session);
  if (access === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (access === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const parsed = parseCheckout(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const { data, error } = await getSupabase().rpc("buat_transaksi", {
      p_items: parsed.value.items,
      p_metode: parsed.value.metode,
    });

    if (error) {
      const hasil = checkoutErrorResponse(error);
      return NextResponse.json({ error: hasil.message }, { status: hasil.status });
    }

    return NextResponse.json({ ok: true, id: data });
  } catch (error) {
    console.error("Checkout gagal:", error);
    return NextResponse.json(
      { error: "Transaksi gagal disimpan. Cek Riwayat sebelum mencoba lagi." },
      { status: 500 },
    );
  }
}
