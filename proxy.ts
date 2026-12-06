import { NextResponse, type NextRequest } from "next/server";
import { decideAccess } from "@/lib/access";
import { COOKIE_NAME, verifySession } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifySession(token) : null;
  const decision = decideAccess(request.nextUrl.pathname, session);

  if (decision.type === "allow") return NextResponse.next();
  if (decision.type === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (decision.type === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.redirect(new URL(decision.to, request.url), 303);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|gambar/).*)"],
};
