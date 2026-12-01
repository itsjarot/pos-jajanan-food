export const SESSION_COOKIE = "kasir_session";
export const SESI_DETIK = 30 * 24 * 60 * 60;

const encoder = new TextEncoder();

function keB64url(bytes: Uint8Array): string {
  let biner = "";
  for (const b of bytes) biner += String.fromCharCode(b);
  return btoa(biner).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function samaPersis(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let beda = 0;
  for (let i = 0; i < a.length; i++) beda |= a[i] ^ b[i];
  return beda === 0;
}

async function tandaTangan(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
}

/** SHA-256 membuat panjang kedua sisi sama sebelum dibandingkan. */
export async function verifyPassword(input: string, expected: string): Promise<boolean> {
  if (!expected) return false;
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return samaPersis(new Uint8Array(a), new Uint8Array(b));
}

export async function createSessionToken(secret: string, now = new Date()): Promise<string> {
  const exp = Math.floor(now.getTime() / 1000) + SESI_DETIK;
  const payload = `v1.${exp}`;
  const sig = keB64url(await tandaTangan(secret, payload));
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  now = new Date(),
): Promise<boolean> {
  if (!token || !secret) return false;
  const bagian = token.split(".");
  if (bagian.length !== 3) return false;

  const [versi, expStr, sig] = bagian;
  if (versi !== "v1") return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp)) return false;

  const harapan = await tandaTangan(secret, `v1.${expStr}`);
  let terkirim: Uint8Array;
  try {
    terkirim = Uint8Array.from(atob(sig.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  } catch {
    return false;
  }
  if (!samaPersis(harapan, terkirim)) return false;

  return Math.floor(now.getTime() / 1000) < exp;
}
