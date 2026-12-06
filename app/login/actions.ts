"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/access";
import {
  SESSION_TTL_SECONDS,
  authConfigError,
  checkPassword,
  createSession,
} from "@/lib/auth";
import { clearSessionCookie, setSessionCookie } from "@/lib/guard";
import type { Role } from "@/lib/types";

export async function login(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  const role: Role | null =
    username === "admin" ? "admin" : username === "kasir" ? "kasir" : null;

  const configError = authConfigError();
  if (configError) {
    console.error(configError);
    redirect("/login?error=config");
  }

  if (!role || !(await checkPassword(role, password))) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const suffix = next ? `&next=${encodeURIComponent(next)}` : "";
    redirect(`/login?error=1${suffix}`);
  }

  const token = await createSession(role);
  await setSessionCookie(token, SESSION_TTL_SECONDS(role));

  const destination = safeNext(next, role) ?? (role === "admin" ? "/" : "/kasir");
  redirect(destination);
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
