"use client";

import { useState } from "react";
import { formatJamWITA, formatTanggalWITA, rupiah } from "@/lib/format";
import type { StrukData } from "@/lib/pos/struk";
import { useDialog } from "@/lib/useDialog";

type Props = {
  transaksi: StrukData;
  judul?: string;
  onTutup: () => void;
};

function labelSumber(transaksi: StrukData): string {
  return transaksi.sumber === "WALK_IN" ? "Di tempat" : "Order WA";
}

function labelStatus(transaksi: StrukData): string {
  if (transaksi.statusBayar === "BELUM_BAYAR") return "Belum bayar";
  if (transaksi.statusBayar === "DIBATALKAN") return "Dibatalkan";
  return "Lunas";
}

function labelMetode(transaksi: StrukData): string | null {
  if (!transaksi.metode) return null;
  return transaksi.metode === "TUNAI" ? "Tunai" : "QRIS";
}

export function Struk({ transaksi, judul = "Struk pesanan", onTutup }: Props) {
  const [disalin, setDisalin] = useState(false);
  const ref = useDialog(onTutup);

  const jamMasuk = formatJamWITA(transaksi.masukPada);
  const tanggal = formatTanggalWITA(transaksi.masukPada).split(" ")[0];
  const jamLunas = transaksi.lunasPada
    ? formatJamWITA(transaksi.lunasPada)
    : null;
  const jamSelesai = transaksi.selesaiPada
    ? formatJamWITA(transaksi.selesaiPada)
    : null;

  const labelTopping = (item: StrukData["items"][number]) =>
    item.topping.map((topping) => topping.nama).join(", ");

  const baris = transaksi.items.map((item) => {
    const topping = item.topping.length ? ` + ${labelTopping(item)}` : "";
    const catatan = item.catatan ? ` (${item.catatan})` : "";
    return `${item.qty}x ${item.nama}${topping}${catatan} — ${rupiah(item.subtotal)}`;
  });

  const pembayaran = [
    `Status: ${labelStatus(transaksi)}${labelMetode(transaksi) ? ` · ${labelMetode(transaksi)}` : ""}`,
    ...(transaksi.diterima !== null
      ? [`Diterima: ${rupiah(transaksi.diterima)}`]
      : []),
    ...(transaksi.kembalian !== null
      ? [`Kembalian: ${rupiah(transaksi.kembalian)}`]
      : []),
  ];

  const teks = [
    "Jajanan Fooddd — Jl. Pettarani 2",
    `Antrean #${transaksi.nomorAntrean} · ${labelSumber(transaksi)}`,
    ...(transaksi.namaPemesan ? [`Pemesan: ${transaksi.namaPemesan}`] : []),
    ...baris,
    `Total: ${rupiah(transaksi.total)}`,
    ...pembayaran,
    `Masuk: ${tanggal} ${jamMasuk}`,
    ...(jamSelesai ? [`Selesai: ${jamSelesai}`] : []),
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
            <h2 id="struk-judul">{judul}</h2>
            <span className="panel-caption">
              {labelSumber(transaksi)} · {tanggal} {jamMasuk}
            </span>
          </div>
          <span
            className={`badge ${
              transaksi.statusBayar === "LUNAS"
                ? "badge-success"
                : "badge-warning"
            }`}
          >
            {labelStatus(transaksi)}
          </span>
        </div>
        <div className="card-body">
          <p className="struk-label">Nomor antrean</p>
          <p className="struk-antrean" id="struk-nomor">
            #{transaksi.nomorAntrean}
          </p>

          {transaksi.namaPemesan ? (
            <p className="struk-pemesan">Pemesan: {transaksi.namaPemesan}</p>
          ) : null}

          <div className="struk-waktu">
            <span>Masuk {jamMasuk}</span>
            {jamLunas ? <span>Lunas {jamLunas}</span> : null}
            {jamSelesai ? <span>Selesai {jamSelesai}</span> : null}
          </div>

          <div className="struk-items">
            {transaksi.items.map((item) => (
              <div className="struk-item" key={item.key}>
                <div className="struk-item-utama">
                  <span className="struk-qty">{item.qty}×</span>
                  <span className="struk-nama">
                    {item.nama}
                    {item.topping.length ? (
                      <small>+ {labelTopping(item)}</small>
                    ) : null}
                    {item.catatan ? <small>“{item.catatan}”</small> : null}
                  </span>
                  <span className="price">{rupiah(item.subtotal)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="summary-total">
            <span>Total</span>
            <strong>{rupiah(transaksi.total)}</strong>
          </div>

          <dl className="struk-rincian">
            <div>
              <dt>Status</dt>
              <dd>
                {labelStatus(transaksi)}
                {labelMetode(transaksi) ? ` · ${labelMetode(transaksi)}` : ""}
              </dd>
            </div>
            {transaksi.diterima !== null ? (
              <div>
                <dt>Diterima</dt>
                <dd>{rupiah(transaksi.diterima)}</dd>
              </div>
            ) : null}
            {transaksi.kembalian !== null ? (
              <div>
                <dt>Kembalian</dt>
                <dd>{rupiah(transaksi.kembalian)}</dd>
              </div>
            ) : null}
          </dl>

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
