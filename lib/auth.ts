import "server-only";
import type { Role, Session } from "./types";

export const COOKIE_NAME = "kasir_session";
const ADMIN_TTL_SECONDS = 7 * 24 * 60 * 60;
const KASIR_TTL_SECONDS = 12 * 60 * 60;

export function SESSION_TTL_SECONDS(role: Role): number {
  return role === "admin" ? ADMIN_TTL_SECONDS : KASIR_TTL_SECONDS;
}

export function authConfigError(): string | null {
  const admin = process.env.ADMIN_PASSWORD;
  const kasir = process.env.KASIR_PASSWORD;
  const secret = process.env.SESSION_SECRET;

  if (!admin || !kasir || !secret) {
    return "ADMIN_PASSWORD, KASIR_PASSWORD, dan SESSION_SECRET wajib diset";
  }
  if (admin === kasir) {
    return "ADMIN_PASSWORD dan KASIR_PASSWORD tidak boleh sama";
  }
  if (admin.length < 12 || kasir.length < 12) {
    return "Password minimal 12 karakter";
  }
  if (secret.length < 32) {
    return "SESSION_SECRET minimal 32 karakter";
  }
  return null;
}

function expectedPassword(role: Role): string | null {
  const admin = process.env.ADMIN_PASSWORD;
  const kasir = process.env.KASIR_PASSWORD;
  if (!admin || !kasir || admin === kasir) return null;
  return role === "admin" ? admin : kasir;
}

export async function checkPassword(role: Role, input: string): Promise<boolean> {
  const expected = expectedPassword(role);
  if (!expected) return false;
  const [a, b] = await Promise.all([sha256(expected), sha256(input)]);
  return safeEqual(a, b);
}

export async function createSession(role: Role, now = Date.now()): Promise<string> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET belum diset");

  const exp = Math.floor(now / 1000) + SESSION_TTL_SECONDS(role);
  const payload = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify({ role, exp } satisfies Session)),
  );
  const signature = await hmac(payload, secret);
  return `${payload}.${base64UrlEncode(signature)}`;
}

export async function verifySession(
  token: string,
  now = Date.now(),
): Promise<Session | null> {
  try {
    const secret = process.env.SESSION_SECRET;
    if (!secret) return null;

    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;

    const expected = await hmac(payload, secret);
    if (!safeEqual(expected, base64UrlDecode(signature))) return null;

    const parsed: unknown = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payload)),
    );
    if (!parsed || typeof parsed !== "object") return null;

    const { role, exp } = parsed as { role?: unknown; exp?: unknown };
    if (role !== "admin" && role !== "kasir") return null;
    if (typeof exp !== "number" || exp <= Math.floor(now / 1000)) return null;

    return { role, exp };
  } catch {
    return null;
  }
}

async function hmac(data: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(data),
  );
  return new Uint8Array(signature);
}

async function sha256(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return new Uint8Array(digest);
}

function safeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const padded =
    value.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (value.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}
