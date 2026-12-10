"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { rupiah } from "@/lib/format";
import { hitungSubtotal } from "@/lib/pos/harga";
import type { ItemKeranjang } from "@/lib/pos/keranjang";
import type { Kategori } from "@/lib/pos/types";
import { gambarProduk } from "@/lib/pos/gambar";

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
  const refsKategori = useRef<(HTMLButtonElement | null)[]>([]);
  const kartuRincian = useRef<HTMLDivElement>(null);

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

  function pindahKategori(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const tombol = [
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
      "Home",
      "End",
    ];
    if (!tombol.includes(event.key)) return;
    event.preventDefault();

    let tujuan = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      tujuan = (index + 1) % katalog.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      tujuan = (index - 1 + katalog.length) % katalog.length;
    } else if (event.key === "Home") {
      tujuan = 0;
    } else if (event.key === "End") {
      tujuan = katalog.length - 1;
    }

    pilihKategori(katalog[tujuan].id);
    refsKategori.current[tujuan]?.focus();
  }

  function pilihKategori(id: string) {
    setKategoriId(id);
    setVarianId("");
    setToppingIds([]);
    setQty(1);
    setCatatan("");
  }

  function pilihVarian(id: string) {
    setVarianId(id);
    setToppingIds([]);

    requestAnimationFrame(() => {
      const kurangiGerak = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      kartuRincian.current?.scrollIntoView({
        behavior: kurangiGerak ? "auto" : "smooth",
        block: "nearest",
      });
      if (window.matchMedia("(pointer: fine)").matches) {
        document.getElementById("qty-item")?.focus();
      }
    });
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
        <div className="pilihan-grup" role="radiogroup" aria-label="Kategori">
          {katalog.map((item, index) => (
            <button
              key={item.id}
              ref={(el) => {
                refsKategori.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={item.id === kategori?.id}
              tabIndex={item.id === kategori?.id ? 0 : -1}
              className="btn btn-sm pilihan"
              onClick={() => pilihKategori(item.id)}
              onKeyDown={(event) => pindahKategori(event, index)}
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
        {kategori?.varian.map((item) => {
          const foto = kategori
            ? gambarProduk(kategori.nama, item.nama)
            : null;

          return (
            <button
              key={item.id}
              type="button"
              className={`product-card${
                item.id === varianId ? " is-selected" : ""
              }`}
              aria-pressed={item.id === varianId}
              onClick={() => pilihVarian(item.id)}
            >
              {foto ? (
                <span className="product-photo">
                  <Image
                    src={foto}
                    alt=""
                    width={512}
                    height={384}
                    sizes="(max-width: 620px) 45vw, (max-width: 1279px) 30vw, 180px"
                  />
                </span>
              ) : (
                <span
                  className="product-photo product-photo-kosong"
                  aria-hidden="true"
                >
                  Foto menyusul
                </span>
              )}
              <span className="product-info">
                <span className="product-name">{item.nama}</span>
                <span className="product-price">{rupiah(item.harga)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="card mt-16" ref={kartuRincian}>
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
                id="qty-item"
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
