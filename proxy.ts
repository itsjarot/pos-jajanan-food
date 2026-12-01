import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

const PUBLIK = [/^\/login\/?$/, /^\/api\/login\/?$/];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIK.some((pola) => pola.test(pathname))) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const sah = await verifySessionToken(token, process.env.SESSION_SECRET ?? "");
  if (sah) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|gambar/).*)"],
};
