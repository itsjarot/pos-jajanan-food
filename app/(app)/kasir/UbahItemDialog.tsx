"use client";

import { useId, useState, type FormEvent } from "react";
import { rupiah } from "@/lib/format";
import { hitungSubtotal } from "@/lib/pos/harga";
import type { ItemKeranjang, PerubahanItem } from "@/lib/pos/keranjang";
import type { Topping } from "@/lib/pos/types";
import { useDialog } from "@/lib/useDialog";

type Props = {
  item: ItemKeranjang;
  pilihanTopping: Topping[];
  onSimpan: (key: string, perubahan: PerubahanItem) => void;
  onTutup: () => void;
};

export function UbahItemDialog({
  item,
  pilihanTopping,
  onSimpan,
  onTutup,
}: Props) {
  const [qty, setQty] = useState(item.qty);
  const [catatan, setCatatan] = useState(item.catatan);
  const [toppingIds, setToppingIds] = useState(
    item.topping.map((topping) => topping.id),
  );
  const ref = useDialog<HTMLFormElement>(onTutup);
  const id = useId();

  const topping = pilihanTopping.filter((baris) =>
    toppingIds.includes(baris.id),
  );
  const subtotal = hitungSubtotal(
    item.hargaVarian,
    topping.map((baris) => baris.harga),
    qty,
  );

  function kirim(event: FormEvent) {
    event.preventDefault();
    onSimpan(item.key, {
      qty,
      catatan: catatan.trim(),
      topping,
    });
    onTutup();
  }

  return (
    <div
      className="modal-lapisan"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) event.preventDefault();
      }}
    >
      <form
        ref={ref}
        className="card modal-kartu"
        onSubmit={kirim}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-judul`}
        tabIndex={-1}
      >
        <div className="card-header">
          <div>
            <h2 id={`${id}-judul`}>Catatan {item.varianNama}</h2>
            <span className="panel-caption">{item.kategoriNama}</span>
          </div>
        </div>
        <div className="card-body">
          <div className="form-group" style={{ marginTop: 0 }}>
            <label className="form-label" htmlFor={`${id}-catatan`}>
              Catatan (opsional)
            </label>
            <input
              id={`${id}-catatan`}
              className="form-control"
              maxLength={100}
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              placeholder="Contoh: tanpa oreo"
            />
          </div>

          {pilihanTopping.length ? (
            <div className="form-group">
              <span className="form-label">Topping</span>
              <div className="topping-list">
                {pilihanTopping.map((baris) => (
                  <label key={baris.id} className="topping-option">
                    <input
                      type="checkbox"
                      checked={toppingIds.includes(baris.id)}
                      onChange={() =>
                        setToppingIds((prev) =>
                          prev.includes(baris.id)
                            ? prev.filter((nilai) => nilai !== baris.id)
                            : [...prev, baris.id],
                        )
                      }
                    />
                    <span>{baris.nama}</span>
                    <span className="text-muted">
                      {baris.harga > 0 ? rupiah(baris.harga) : "Gratis"}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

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
                data-autofocus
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

          <div className="modal-aksi">
            <button type="submit" className="btn btn-primary">
              Simpan
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onTutup}
            >
              Batal
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
