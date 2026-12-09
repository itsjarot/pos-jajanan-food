"use client";

import { useState } from "react";
import { rupiah } from "@/lib/format";
import { hitungSubtotal } from "@/lib/pos/harga";
import type { ItemKeranjang } from "@/lib/pos/keranjang";
import type { Kategori } from "@/lib/pos/types";

type Props = {
  katalog: Kategori[];
  onTambah: (item: Omit<ItemKeranjang, "key">) => void;
};

export function Katalog({ katalog, onTambah }: Props) {
  const [kategoriId, setKategoriId] = useState(katalog[0]?.id ?? "");
  const [varianId, setVarianId] = useState("");
  const [toppingIds, setToppingIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [catatan, setCatatan] = useState("");

  const kategori = katalog.find((item) => item.id === kategoriId) ?? katalog[0];
  const varian = kategori?.varian.find((item) => item.id === varianId);
  const topping = (kategori?.topping ?? []).filter((item) =>
    toppingIds.includes(item.id),
  );
  const subtotal = varian
    ? hitungSubtotal(
        varian.harga,
        topping.map((item) => item.harga),
        qty,
      )
    : 0;

  function pilihKategori(id: string) {
    setKategoriId(id);
    setVarianId("");
    setToppingIds([]);
    setQty(1);
    setCatatan("");
  }

  function toggleTopping(id: string) {
    setToppingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function tambah() {
    if (!kategori || !varian) return;
    onTambah({
      varianId: varian.id,
      kategoriNama: kategori.nama,
      varianNama: varian.nama,
      hargaVarian: varian.harga,
      topping,
      qty,
      catatan: catatan.trim(),
    });
    setVarianId("");
    setToppingIds([]);
    setQty(1);
    setCatatan("");
  }

  if (!katalog.length) {
    return (
      <section className="card empty-state">
        <p>Katalog belum tersedia. Hubungi admin toko.</p>
      </section>
    );
  }

  return (
    <section>
      <div className="toolbar product-toolbar">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {katalog.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${
                item.id === kategori?.id ? "btn-primary" : "btn-secondary"
              }`}
              onClick={() => pilihKategori(item.id)}
            >
              {item.nama}
            </button>
          ))}
        </div>
        <span className="results-count">
          {kategori?.varian.length ?? 0} varian
        </span>
      </div>

      <div className="product-grid">
        {kategori?.varian.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`product-card${
              item.id === varianId ? " is-selected" : ""
            }`}
            aria-pressed={item.id === varianId}
            onClick={() => {
              setVarianId(item.id);
              setToppingIds([]);
            }}
          >
            <span className="product-thumb">{item.nama.slice(0, 1)}</span>
            <span className="product-info">
              <span className="product-category">{kategori.nama}</span>
              <span className="product-name">{item.nama}</span>
              <span className="product-price">{rupiah(item.harga)}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="card mt-16">
        <div className="card-header">
          <h2>Rincian item</h2>
          <span className="panel-caption">{varian?.nama ?? "Pilih varian"}</span>
        </div>
        <div className="card-body">
          <div className="form-group" style={{ marginTop: 0 }}>
            <label className="form-label" htmlFor="catatan">
              Catatan (opsional)
            </label>
            <input
              id="catatan"
              className="form-control"
              maxLength={100}
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              placeholder="Contoh: tanpa oreo"
            />
          </div>

          <div
            className="summary-total"
            style={{ justifyContent: "space-between" }}
          >
            <div className="quantity-control">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                onClick={() => setQty((value) => Math.max(1, value - 1))}
              >
                −
              </button>
              <input
                aria-label="Jumlah"
                inputMode="numeric"
                value={qty}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isInteger(value) && value >= 1 && value <= 999) {
                    setQty(value);
                  }
                }}
              />
              <button
                type="button"
                aria-label="Tambah jumlah"
                onClick={() => setQty((value) => Math.min(999, value + 1))}
              >
                +
              </button>
            </div>
            <strong>{rupiah(subtotal)}</strong>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={!varian}
            onClick={tambah}
          >
            Tambah ke keranjang
          </button>
        </div>
      </div>

      {kategori?.topping.length ? (
        <div className="card mt-16">
          <div className="card-header">
            <h2>Topping</h2>
            <span className="panel-caption">Opsional, bisa lebih dari satu</span>
          </div>
          <div className="card-body">
            <div className="topping-list">
              {kategori.topping.map((item) => (
                <label key={item.id} className="topping-option">
                  <input
                    type="checkbox"
                    checked={toppingIds.includes(item.id)}
                    onChange={() => toggleTopping(item.id)}
                  />
                  <span>{item.nama}</span>
                  <span className="text-muted">
                    {item.harga > 0 ? rupiah(item.harga) : "Gratis"}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
