"use client";

import { rupiah } from "@/lib/format";
import { hitungSubtotal } from "@/lib/pos/harga";
import { ringkasKeranjang, type ItemKeranjang } from "@/lib/pos/keranjang";

type Props = {
  items: ItemKeranjang[];
  total: number;
  onUbahQty: (key: string, qty: number) => void;
  onUbah: (item: ItemKeranjang) => void;
  onHapus: (key: string) => void;
  onKosongkan: () => void;
};

export function Keranjang({
  items,
  total,
  onUbahQty,
  onUbah,
  onHapus,
  onKosongkan,
}: Props) {
  const ringkas = ringkasKeranjang(items);
  const labelJumlah =
    ringkas.jenis === 0 ? "0 item" : `${ringkas.jenis} jenis · ${ringkas.item} item`;

  return (
    <aside className="card order-summary" aria-label="Pesanan">
      <div className="card-header order-header">
        <div>
          <h2>Pesanan</h2>
          <span className="panel-caption" aria-live="polite">
            {labelJumlah}
          </span>
        </div>
        <span className="order-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M4 8h16l-1 12H5L4 8Z" />
            <path d="M8 8V6a4 4 0 0 1 8 0v2" />
          </svg>
        </span>
      </div>

      <div className="card-body">
        {items.length === 0 ? (
          <p className="cart-empty">
            <span className="cart-empty-mark" aria-hidden="true">
              +
            </span>
            Keranjang masih kosong.
            <small>Pilih varian dari katalog.</small>
          </p>
        ) : (
          items.map((item) => {
            const subtotal = hitungSubtotal(
              item.hargaVarian,
              item.topping.map((topping) => topping.harga),
              item.qty,
            );
            const detail = [
              item.kategoriNama,
              ...item.topping.map((topping) => topping.nama),
            ].join(" · ");

            return (
              <div className="summary-item" key={item.key}>
                <div className="summary-row">
                  <span>
                    <strong>{item.varianNama}</strong>
                    <br />
                    <small className="text-muted">{detail}</small>
                    {item.catatan ? (
                      <>
                        <br />
                        <small className="text-muted">“{item.catatan}”</small>
                      </>
                    ) : null}
                  </span>
                  <span className="price">{rupiah(subtotal)}</span>
                </div>
                <div className="summary-row">
                  <div className="quantity-control">
                    <button
                      type="button"
                      aria-label={`Kurangi ${item.varianNama}`}
                      onClick={() => onUbahQty(item.key, item.qty - 1)}
                    >
                      −
                    </button>
                    <input
                      aria-label={`Jumlah ${item.varianNama}`}
                      inputMode="numeric"
                      value={item.qty}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        if (Number.isInteger(value) && value >= 1) {
                          onUbahQty(item.key, value);
                        }
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`Tambah ${item.varianNama}`}
                      onClick={() => onUbahQty(item.key, item.qty + 1)}
                    >
                      +
                    </button>
                  </div>
                  <div className="summary-aksi-grup">
                    <button
                      type="button"
                      className="text-link"
                      aria-label={`Catatan ${item.varianNama}`}
                      onClick={() => onUbah(item)}
                    >
                      Catatan
                    </button>
                    <button
                      type="button"
                      className="text-link"
                      aria-label={`Hapus ${item.varianNama}`}
                      onClick={() => onHapus(item.key)}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}

        <div className="summary-total">
          <span>Total</span>
          <strong>{rupiah(total)}</strong>
        </div>

        {items.length > 0 ? (
          <button
            type="button"
            className="btn btn-ghost btn-block btn-clear"
            onClick={onKosongkan}
          >
            Kosongkan keranjang
          </button>
        ) : null}
      </div>
    </aside>
  );
}
