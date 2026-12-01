import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

export async function punyaSesi(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionToken(token, process.env.SESSION_SECRET ?? "");
}

/** Lapisan kedua setelah proxy: setiap halaman/action memanggil ini sendiri. */
export async function requireSesi(): Promise<void> {
  if (!(await punyaSesi())) redirect("/login");
}
