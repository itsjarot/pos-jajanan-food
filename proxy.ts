import { NextResponse, type NextRequest } from "next/server";
import { decideAccess } from "@/lib/access";
import { COOKIE_NAME, verifySession } from "@/lib/auth";
import { bangunCsp, perluRedirectHttps } from "@/lib/headers";

function buatNonce(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

export async function proxy(request: NextRequest) {
  const isProd = process.env.NODE_ENV === "production";

  if (
    perluRedirectHttps({
      isProd,
      protokol: request.headers.get("x-forwarded-proto"),
      host: request.headers.get("host"),
    })
  ) {
    const tujuan = request.nextUrl.clone();
    tujuan.protocol = "https:";
    return NextResponse.redirect(tujuan, 307);
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifySession(token) : null;
  const decision = decideAccess(request.nextUrl.pathname, session);

  if (decision.type === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (decision.type === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (decision.type === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.url), 303);
  }

  const nonce = buatNonce();
  const csp = bangunCsp(nonce, !isProd);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|robots\\.txt|security\\.txt|\\.well-known|gambar/).*)",
  ],
};
