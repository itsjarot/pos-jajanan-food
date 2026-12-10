"use client";

import { useState } from "react";
import { rupiah } from "@/lib/format";
import { hitungSubtotal } from "@/lib/pos/harga";
import type { ItemKeranjang } from "@/lib/pos/keranjang";
import type { MetodeBayar, StatusBayar, Sumber } from "@/lib/pos/types";
import { useDialog } from "@/lib/useDialog";

export type StrukTransaksi = {
  nomorAntrean: number;
  total: number;
  items: ItemKeranjang[];
  sumber: Sumber;
  namaPemesan: string | null;
  statusBayar: StatusBayar;
  metode: MetodeBayar | null;
  waktu: string;
};

type Props = {
  transaksi: StrukTransaksi;
  onTutup: () => void;
};

function jamWIB(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

function tanggalTampil(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function Struk({ transaksi, onTutup }: Props) {
  const [disalin, setDisalin] = useState(false);
  const ref = useDialog(onTutup);
  const jam = jamWIB(transaksi.waktu);
  const tanggal = tanggalTampil(transaksi.waktu);

  const baris = transaksi.items.map((item) => {
    const subtotal = hitungSubtotal(
      item.hargaVarian,
      item.topping.map((topping) => topping.harga),
      item.qty,
    );
    const topping = item.topping.length
      ? ` + ${item.topping.map((t) => t.nama).join(", ")}`
      : "";
    const catatan = item.catatan ? ` (${item.catatan})` : "";
    return `${item.qty}x ${item.varianNama}${topping}${catatan} — ${rupiah(subtotal)}`;
  });

  const teks = [
    "Jajanan Fooddd — Jl. Pettarani 2",
    `Antrean #${transaksi.nomorAntrean} · ${
      transaksi.sumber === "WALK_IN" ? "Walk-in" : "Order WA"
    }`,
    ...(transaksi.namaPemesan ? [`Pemesan: ${transaksi.namaPemesan}`] : []),
    ...baris,
    `Total: ${rupiah(transaksi.total)}`,
    `Status: ${transaksi.statusBayar}${
      transaksi.metode ? ` (${transaksi.metode})` : ""
    }`,
    `Tanggal: ${tanggal} · Jam: ${jam}`,
  ].join("\n");

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
    } catch {
      const area = document.createElement("textarea");
      area.value = teks;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setDisalin(true);
  }

  return (
    <div
      className="modal-lapisan"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) event.preventDefault();
      }}
    >
      <section
        ref={ref}
        className="card modal-kartu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="struk-judul struk-nomor"
        tabIndex={-1}
        data-autofocus
      >
        <div className="card-header">
          <div>
            <h2 id="struk-judul">Transaksi tersimpan</h2>
            <span className="panel-caption">
              {transaksi.sumber === "WALK_IN" ? "Walk-in" : "Order WA"} ·{" "}
              {tanggal} {jam}
            </span>
          </div>
        </div>
        <div className="card-body">
          <p className="struk-label">Nomor antrean</p>
          <p className="struk-antrean" id="struk-nomor">
            #{transaksi.nomorAntrean}
          </p>

          {transaksi.namaPemesan ? (
            <p className="page-description">Pemesan: {transaksi.namaPemesan}</p>
          ) : null}

          {transaksi.items.map((item) => (
            <div className="summary-row" key={item.key}>
              <span>
                {item.qty}x {item.varianNama}
                {item.topping.length
                  ? ` + ${item.topping.map((t) => t.nama).join(", ")}`
                  : ""}
                {item.catatan ? ` (${item.catatan})` : ""}
              </span>
              <span className="price">
                {rupiah(
                  hitungSubtotal(
                    item.hargaVarian,
                    item.topping.map((topping) => topping.harga),
                    item.qty,
                  ),
                )}
              </span>
            </div>
          ))}

          <div className="summary-total">
            <span>Total</span>
            <strong>{rupiah(transaksi.total)}</strong>
          </div>
          <p className="form-help">
            {transaksi.statusBayar}
            {transaksi.metode ? ` · ${transaksi.metode}` : ""}
          </p>

          <div className="modal-aksi">
            <button type="button" className="btn btn-primary" onClick={salin}>
              {disalin ? "Tersalin" : "Salin teks"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onTutup}>
              Tutup
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
