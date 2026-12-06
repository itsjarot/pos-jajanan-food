"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { rupiah } from "@/lib/format";
import type { Produk } from "@/lib/types";

type Metode = "tunai" | "qris" | "transfer";

type CartItem = {
  nama: string;
  harga: number;
  stok: number;
  qty: number;
};

type Pesan = {
  jenis: "success" | "error";
  teks: string;
};

type KasirClientProps = {
  produk: Produk[];
  readOnly: boolean;
};

export function KasirClient({ produk, readOnly }: KasirClientProps) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cari, setCari] = useState("");
  const [metode, setMetode] = useState<Metode>("tunai");
  const [bayar, setBayar] = useState("");
  const [pesan, setPesan] = useState<Pesan | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [terakhir, setTerakhir] = useState<{ id: string; total: number } | null>(null);

  const daftar = useMemo(
    () => produk.filter((item) => item.nama.toLowerCase().includes(cari.toLowerCase())),
    [produk, cari],
  );

  const items = Object.entries(cart);
  const total = items.reduce((sum, [, item]) => sum + item.harga * item.qty, 0);
  const uangDiterima = Number(bayar) || 0;
  const kembalian = Math.max(0, uangDiterima - total);

  function tambah(item: Produk) {
    if (readOnly || item.stok <= 0) return;
    setPesan(null);
    setCart((prev) => {
      const lama = prev[item.id] ?? {
        nama: item.nama,
        harga: Number(item.harga),
        stok: item.stok,
        qty: 0,
      };
      if (lama.qty >= lama.stok) return prev;
      return { ...prev, [item.id]: { ...lama, qty: lama.qty + 1 } };
    });
  }

  function ubah(id: string, delta: number) {
    setPesan(null);
    setCart((prev) => {
      const item = prev[id];
      if (!item) return prev;
      const qty = Math.min(item.stok, Math.max(0, item.qty + delta));
      if (qty <= 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: { ...item, qty } };
    });
  }

  function kosongkan() {
    if (submitting) return;
    setCart({});
    setBayar("");
    setPesan(null);
  }

  async function simpanTransaksi() {
    if (readOnly || submitting || items.length === 0) return;
    if (metode === "tunai" && uangDiterima < total) {
      setPesan({ jenis: "error", teks: "Uang yang diterima kurang dari total." });
      return;
    }

    setSubmitting(true);
    setPesan(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(([id, item]) => ({ id, qty: item.qty })),
          metode,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };

      if (!res.ok) {
        setPesan({
          jenis: "error",
          teks:
            res.status >= 500
              ? "Status transaksi tidak pasti. Cek Riwayat sebelum mencoba lagi."
              : (data.error ?? "Transaksi gagal disimpan."),
        });
        return;
      }

      setPesan({
        jenis: "success",
        teks: `Transaksi tersimpan. Total ${rupiah(total)}.`,
      });
      setTerakhir({ id: String(data.id ?? ""), total });
      setCart({});
      setBayar("");
      router.refresh();
    } catch {
      setPesan({
        jenis: "error",
        teks: "Tidak dapat menghubungi server. Cek Riwayat sebelum mencoba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="form-layout cashier-layout">
      <section className="product-browser">
        <div className="toolbar product-toolbar">
          <div className="search">
            <input
              className="form-control"
              type="search"
              placeholder="Cari nama produk…"
              aria-label="Cari produk"
              value={cari}
              onChange={(event) => setCari(event.target.value)}
            />
          </div>
          {produk.length ? (
            <span className="results-count">{produk.length} produk tersedia</span>
          ) : null}
        </div>

        {produk.length ? (
          <div className="product-grid">
            {daftar.map((item) => {
              const habis = item.stok <= 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`product-card${habis ? " sold-out" : ""}`}
                  disabled={readOnly || habis}
                  onClick={() => tambah(item)}
                  aria-label={
                    readOnly
                      ? `${item.nama} (mode lihat)`
                      : `Tambah ${item.nama} ke keranjang`
                  }
                >
                  <span className="product-thumb" aria-hidden="true">
                    {item.nama.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="product-info">
                    <span className="product-category">{item.kategori || "Umum"}</span>
                    <span className="product-name">{item.nama}</span>
                    <span className="product-price">{rupiah(item.harga)}</span>
                    <span
                      className={`stock-line${
                        habis ? " stock-empty" : item.stok <= 5 ? " stock-low" : ""
                      }`}
                    >
                      {habis
                        ? "Stok habis"
                        : item.stok <= 5
                          ? `Sisa ${item.stok}`
                          : `Stok ${item.stok}`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="card empty-products">
            <div className="empty-state">
              <span className="empty-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 8h16l-1 12H5L4 8Z" />
                  <path d="M8 8V6a4 4 0 0 1 8 0v2" />
                </svg>
              </span>
              <strong>Belum ada produk untuk dijual</strong>
              <p>Tambahkan katalog produk dan stok awal agar transaksi dapat dimulai.</p>
              <Link className="btn btn-primary" href="/produk">
                Kelola produk
              </Link>
            </div>
          </div>
        )}
      </section>

      {readOnly ? (
        <aside className="card order-summary">
          <div className="card-header order-header">
            <div>
              <h2>Mode lihat</h2>
              <span className="panel-caption">Transaksi hanya untuk kasir</span>
            </div>
            <span className="order-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 4h14v16l-2.5-1.6L14 20l-2-1.6L9.5 20 5 20V4Z" />
                <path d="M8 9h8M8 13h8" />
              </svg>
            </span>
          </div>
          <div className="card-body">
            <div className="empty-state compact-empty">
              <span className="empty-mark" aria-hidden="true">＋</span>
              <strong>Admin tidak membuat transaksi</strong>
              <p>Login sebagai kasir untuk membuka keranjang dan menyimpan penjualan.</p>
            </div>
            <Link className="btn btn-secondary btn-block mt-16" href="/">
              Kembali ke ringkasan
            </Link>
          </div>
        </aside>
      ) : (
        <aside className="card order-summary">
          <div className="card-header order-header">
            <div>
              <h2>Pesanan saat ini</h2>
              <span className="panel-caption">Tinjau sebelum disimpan</span>
            </div>
            <span className="order-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 4h14v16l-2.5-1.6L14 20l-2-1.6L9.5 20 5 20V4Z" />
                <path d="M8 9h8M8 13h8" />
              </svg>
            </span>
          </div>

          <div className="card-body">
            <div className="cart-content">
              {items.length ? (
                items.map(([id, item]) => (
                  <div className="summary-item" key={id}>
                    <div className="summary-row">
                      <span>{item.nama}</span>
                      <span className="price">{rupiah(item.harga * item.qty)}</span>
                    </div>
                    <div className="quantity-control">
                      <button
                        type="button"
                        onClick={() => ubah(id, -1)}
                        aria-label="Kurangi"
                      >
                        −
                      </button>
                      <input value={item.qty} readOnly aria-label="Jumlah" />
                      <button
                        type="button"
                        onClick={() => ubah(id, 1)}
                        aria-label="Tambah"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="cart-empty">
                  <span className="cart-empty-mark" aria-hidden="true">＋</span>
                  <span>Keranjang masih kosong</span>
                  <small>Pilih produk untuk memulai pesanan.</small>
                </p>
              )}
            </div>

            <div className="summary-total">
              <span>Total pesanan</span>
              <strong>{rupiah(total)}</strong>
            </div>

            <div className="form-group mt-16">
              <label className="form-label" htmlFor="metode">
                Metode pembayaran
              </label>
              <select
                id="metode"
                className="form-select"
                value={metode}
                onChange={(event) => setMetode(event.target.value as Metode)}
              >
                <option value="tunai">Tunai</option>
                <option value="qris">QRIS</option>
                <option value="transfer">Transfer bank</option>
              </select>
              <p className="form-help">Metode pembayaran dicatat pada transaksi.</p>
            </div>

            {metode === "tunai" ? (
              <div className="form-group mt-16">
                <label className="form-label" htmlFor="bayar">
                  Uang diterima
                </label>
                <input
                  id="bayar"
                  className="form-control"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Masukkan nominal"
                  value={bayar}
                  onChange={(event) => setBayar(event.target.value)}
                />
                <p className="form-help change-line">
                  Kembalian: {rupiah(kembalian)}
                </p>
              </div>
            ) : null}

            {pesan ? (
              <div className={`alert alert-${pesan.jenis} mt-16`} role="status">
                {pesan.teks}
              </div>
            ) : null}

            {terakhir?.id ? (
              <p className="form-help mt-16">
                Referensi {terakhir.id.replace(/-/g, "").slice(0, 10).toUpperCase()}
              </p>
            ) : null}

            <button
              type="button"
              className="btn btn-primary btn-block mt-16"
              disabled={submitting || items.length === 0}
              onClick={simpanTransaksi}
            >
              {submitting ? "Menyimpan…" : "Simpan transaksi"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-block btn-clear"
              onClick={kosongkan}
              disabled={submitting}
            >
              Kosongkan pesanan
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
