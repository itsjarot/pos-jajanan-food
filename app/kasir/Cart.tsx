"use client";

import { useMemo, useState } from "react";
import { rupiah } from "@/lib/format";

export type Produk = {
  id: string;
  nama: string;
  kategori: string | null;
  harga: number | string;
  stok: number;
};

type IsiKeranjang = { nama: string; harga: number; stok: number; qty: number };

export function Cart({ produk }: { produk: Produk[] }) {
  const [cart, setCart] = useState<Record<string, IsiKeranjang>>({});
  const [cari, setCari] = useState("");
  const [metode, setMetode] = useState("tunai");
  const [bayar, setBayar] = useState("");
  const [pesan, setPesan] = useState<{ teks: string; jenis: "success" | "error" } | null>(null);
  const [proses, setProses] = useState(false);
  const [ragu, setRagu] = useState(false);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return produk;
    return produk.filter((p) => p.nama.toLowerCase().includes(q));
  }, [produk, cari]);

  const total = Object.values(cart).reduce((s, c) => s + c.harga * c.qty, 0);
  const items = Object.entries(cart);
  const uangDiterima = Number(bayar) || 0;
  const kembalian = Math.max(0, uangDiterima - total);

  function tambah(p: Produk) {
    const stok = Number(p.stok);
    setCart((lama) => {
      const isi = lama[p.id] ?? { nama: p.nama, harga: Number(p.harga), stok, qty: 0 };
      if (isi.qty >= isi.stok) return lama;
      return { ...lama, [p.id]: { ...isi, qty: isi.qty + 1 } };
    });
  }

  function ubah(id: string, delta: number) {
    setCart((lama) => {
      const isi = lama[id];
      if (!isi) return lama;
      const qty = Math.min(Math.max(isi.qty + delta, 0), isi.stok);
      if (qty <= 0) {
        const salinan = { ...lama };
        delete salinan[id];
        return salinan;
      }
      return { ...lama, [id]: { ...isi, qty } };
    });
  }

  function kosongkan() {
    setCart({});
    setPesan(null);
  }

  async function simpan() {
    if (proses) return;
    if (metode === "tunai" && uangDiterima < total) {
      setPesan({ teks: "Uang yang diterima kurang dari total.", jenis: "error" });
      return;
    }
    setProses(true);
    setPesan(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(([id, c]) => ({ id, qty: c.qty })),
          metode,
        }),
      });
      const data = (await res.json()) as { error?: string; total?: number | null };
      if (res.ok) {
        const totalFinal = typeof data.total === "number" ? data.total : total;
        setPesan({ teks: `Transaksi tersimpan. Total ${rupiah(totalFinal)}.`, jenis: "success" });
        setTimeout(() => location.reload(), 1200);
      } else {
        setPesan({ teks: data.error ?? "Transaksi gagal disimpan.", jenis: "error" });
        setProses(false);
      }
    } catch {
      // Status tidak pasti: RPC mungkin sudah tersimpan sebelum koneksi putus.
      // Jangan izinkan simpan ulang; arahkan kasir memeriksa riwayat.
      setRagu(true);
      setPesan({
        teks: "Koneksi terputus dan status transaksi tidak pasti. Periksa Riwayat sebelum menyimpan lagi.",
        jenis: "error",
      });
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
              onChange={(e) => setCari(e.target.value)}
            />
          </div>
          {produk.length ? <span className="results-count">{produk.length} produk tersedia</span> : null}
        </div>

        {produk.length ? (
          <div className="product-grid" id="grid">
            {daftar.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`product-card ${Number(p.stok) <= 0 ? "sold-out" : ""}`}
                aria-label={`Tambah ${p.nama} ke keranjang`}
                disabled={Number(p.stok) <= 0}
                data-id={p.id}
                data-nama={p.nama}
                data-harga={Number(p.harga)}
                data-stok={p.stok}
                data-kategori={p.kategori ?? "Umum"}
                onClick={() => tambah(p)}
              >
                <span className="product-thumb" aria-hidden="true">
                  {p.nama.slice(0, 1).toUpperCase()}
                </span>
                <span className="product-info">
                  <span className="product-category">{p.kategori || "Umum"}</span>
                  <span className="product-name">{p.nama}</span>
                  <span className="product-price">{rupiah(p.harga)}</span>
                  <span
                    className={`stock-line ${
                      Number(p.stok) <= 0 ? "stock-empty" : Number(p.stok) <= 5 ? "stock-low" : ""
                    }`}
                  >
                    {Number(p.stok) <= 0
                      ? "Stok habis"
                      : Number(p.stok) <= 5
                        ? `Sisa ${p.stok}`
                        : `Stok ${p.stok}`}
                  </span>
                </span>
              </button>
            ))}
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
              <a className="btn btn-primary" href="/produk">
                Kelola produk
              </a>
            </div>
          </div>
        )}
      </section>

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
          <div id="keranjang" className="cart-content">
            {items.length ? (
              items.map(([id, c]) => (
                <div className="summary-item" key={id}>
                  <div className="summary-row">
                    <span>{c.nama}</span>
                    <span className="price">{rupiah(c.harga * c.qty)}</span>
                  </div>
                  <div className="quantity-control">
                    <button type="button" onClick={() => ubah(id, -1)} aria-label="Kurangi">
                      −
                    </button>
                    <input value={c.qty} readOnly aria-label="Jumlah" />
                    <button type="button" onClick={() => ubah(id, 1)} aria-label="Tambah">
                      +
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="cart-empty">
                <span className="cart-empty-mark" aria-hidden="true">
                  ＋
                </span>
                <span>Keranjang masih kosong</span>
                <small>Pilih produk untuk memulai pesanan.</small>
              </p>
            )}
          </div>

          <div className="summary-total">
            <span>Total pesanan</span>
            <strong id="total">{rupiah(total)}</strong>
          </div>

          <div className="form-group mt-16">
            <label className="form-label" htmlFor="metode">
              Metode pembayaran
            </label>
            <select
              id="metode"
              className="form-select"
              value={metode}
              onChange={(e) => setMetode(e.target.value)}
            >
              <option value="tunai">Tunai</option>
              <option value="qris">QRIS</option>
              <option value="transfer">Transfer bank</option>
            </select>
            <p className="form-help">Metode pembayaran dicatat pada transaksi.</p>
          </div>

          <div className="form-group mt-16" id="boxTunai" hidden={metode !== "tunai"}>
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
              onChange={(e) => setBayar(e.target.value)}
            />
            <p className="form-help change-line" id="kembalian">
              Kembalian: {rupiah(kembalian)}
            </p>
          </div>

          {pesan ? (
            <div className={`alert alert-${pesan.jenis} mt-16`} role="status">
              {pesan.teks}
            </div>
          ) : null}

          {ragu ? (
            <a className="btn btn-secondary btn-block mt-16" href="/riwayat">
              Periksa riwayat
            </a>
          ) : null}

          <button
            id="btnBayar"
            className="btn btn-primary btn-block mt-16"
            type="button"
            disabled={!items.length || proses}
            onClick={simpan}
          >
            Simpan transaksi
          </button>
          <button
            id="btnKosong"
            className="btn btn-ghost btn-block btn-clear"
            type="button"
            onClick={kosongkan}
          >
            Kosongkan pesanan
          </button>
        </div>
      </aside>
    </div>
  );
}
