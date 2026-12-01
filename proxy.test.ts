import { beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { SESSION_COOKIE, createSessionToken } from "@/lib/auth";
import { proxy } from "@/proxy";

const SECRET = "secret-uji-proxy";
let token = "";

beforeAll(async () => {
  process.env.SESSION_SECRET = SECRET;
  token = await createSessionToken(SECRET);
});

function minta(path: string, denganSesi: boolean) {
  return new NextRequest(`http://localhost${path}`, {
    headers: denganSesi ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
  });
}

describe("proxy", () => {
  it("mengalihkan halaman tanpa sesi ke /login", async () => {
    const res = await proxy(minta("/produk", false));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/login");
  });

  it("membalas 401 JSON untuk API tanpa sesi", async () => {
    const res = await proxy(minta("/api/checkout", false));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Belum login" });
  });

  it("meloloskan halaman dengan sesi sah", async () => {
    const res = await proxy(minta("/produk", true));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("selalu meloloskan halaman login", async () => {
    const res = await proxy(minta("/login", false));
    expect(res.status).toBe(200);
  });

  it("menolak cookie yang dipalsukan", async () => {
    const req = new NextRequest("http://localhost/produk", {
      headers: { cookie: `${SESSION_COOKIE}=v1.9999999999.palsu` },
    });
    expect((await proxy(req)).status).toBe(307);
  });
});
