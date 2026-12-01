import { beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { SESSION_COOKIE, createSessionToken } from "@/lib/auth";
import { POST } from "./route";

const SECRET = "secret-uji-checkout";
let token = "";

beforeAll(async () => {
  process.env.SESSION_SECRET = SECRET;
  token = await createSessionToken(SECRET);
});

function permintaan(body: unknown, denganSesi = true) {
  return new NextRequest("http://localhost/api/checkout", {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      ...(denganSesi ? { cookie: `${SESSION_COOKIE}=${token}` } : {}),
    },
  });
}

describe("POST /api/checkout", () => {
  it("menolak request tanpa sesi dengan 401", async () => {
    const res = await POST(permintaan({ items: [{ id: "x", qty: 1 }] }, false));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Belum login" });
  });

  it("menolak metode bayar yang tidak dikenal tanpa menyentuh database", async () => {
    const res = await POST(permintaan({ items: [{ id: "p01", qty: 1 }], metode: "bitcoin" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Metode bayar tidak valid" });
  });

  it("menolak keranjang kosong", async () => {
    const res = await POST(permintaan({ items: [], metode: "tunai" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Keranjang kosong" });
  });

  it("membuang item dengan qty nol sehingga keranjang dianggap kosong", async () => {
    const res = await POST(permintaan({ items: [{ id: "p01", qty: 0 }], metode: "tunai" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Keranjang kosong" });
  });

  it("membalas 400 (bukan 500) saat body JSON bernilai null", async () => {
    const res = await POST(
      new NextRequest("http://localhost/api/checkout", {
        method: "POST",
        body: "null",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE}=${token}`,
        },
      }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Permintaan tidak valid" });
  });
});
