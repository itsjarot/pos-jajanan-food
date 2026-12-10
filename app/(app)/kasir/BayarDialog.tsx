"use client";

import { useState, type FormEvent } from "react";
import { rupiah } from "@/lib/format";
import type { MetodeBayar, TransaksiAntrean } from "@/lib/pos/types";
import { useDialog } from "@/lib/useDialog";
import { PilihanGrup } from "./PilihanGrup";

type Props = {
  transaksi: TransaksiAntrean;
  onBayar: (metode: MetodeBayar, diterima?: number) => Promise<string | null>;
  onTutup: () => void;
};

export function BayarDialog({ transaksi, onBayar, onTutup }: Props) {
  const [metode, setMetode] = useState<MetodeBayar>("TUNAI");
  const [diterima, setDiterima] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const ref = useDialog<HTMLFormElement>(onTutup);

  const tunai = diterima === "" ? null : Number(diterima);
  const kurang = metode === "TUNAI" && (tunai === null || tunai < transaksi.total);
  const kembalian =
    tunai !== null && tunai >= transaksi.total ? tunai - transaksi.total : null;

  async function kirim(event: FormEvent) {
    event.preventDefault();
    if (kurang) return;
    setLoading(true);
    setError(null);
    const pesan = await onBayar(
      metode,
      metode === "TUNAI" ? (tunai ?? undefined) : undefined,
    );
    setLoading(false);
    if (pesan) {
      setError(pesan);
      return;
    }
    onTutup();
  }

  return (
    <div className="modal-lapisan">
      <form
        ref={ref}
        className="card modal-kartu"
        onSubmit={kirim}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bayar-judul"
        tabIndex={-1}
      >
        <div className="card-header">
          <div>
            <h2 id="bayar-judul">Bayar #{transaksi.nomor_antrean}</h2>
            <span className="panel-caption">{rupiah(transaksi.total)}</span>
          </div>
        </div>
        <div className="card-body">
          <PilihanGrup
            label="Metode bayar"
            nilai={metode}
            opsi={[
              { nilai: "TUNAI", label: "Tunai" },
              { nilai: "QRIS", label: "QRIS" },
            ]}
            onPilih={setMetode}
            rapat
          />

          {metode === "TUNAI" ? (
            <div className="form-group">
              <label className="form-label" htmlFor="bayar-diterima">
                Uang diterima
              </label>
              <input
                id="bayar-diterima"
                className="form-control"
                inputMode="numeric"
                value={diterima}
                onChange={(event) =>
                  setDiterima(event.target.value.replace(/\D/g, "").slice(0, 9))
                }
                placeholder="0"
                data-autofocus
              />
              {tunai !== null ? (
                <p className="form-help">
                  {kurang
                    ? `Kurang ${rupiah(transaksi.total - tunai)}`
                    : `Kembalian ${rupiah(kembalian ?? 0)}`}
                </p>
              ) : null}
            </div>
          ) : (
            <img
              src="/gambar/qris.svg"
              alt="QRIS Jajanan Fooddd"
              style={{
                width: "100%",
                maxWidth: 200,
                height: "auto",
                borderRadius: 8,
                border: "1px solid var(--line)",
              }}
            />
          )}

          {error ? (
            <div className="alert alert-error mb-16" role="alert">
              {error}
            </div>
          ) : null}

          <div className="modal-aksi">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || kurang}
            >
              {loading ? "Memproses…" : "Tandai lunas"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onTutup}>
              Batal
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
