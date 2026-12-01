import { NextResponse, type NextRequest } from "next/server";
import { SESI_DETIK, SESSION_COOKIE, createSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const password = String(form.get("password") ?? "");

  const diharapkan = process.env.KASIR_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET ?? "";

  if (!diharapkan || !secret) {
    return NextResponse.json({ error: "KASIR_PASSWORD atau SESSION_SECRET belum diset" }, { status: 500 });
  }

  if (!(await verifyPassword(password, diharapkan))) {
    return NextResponse.redirect(new URL("/login?error=1", request.url), 303);
  }

  const token = await createSessionToken(secret);
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESI_DETIK,
  });
  return response;
}
