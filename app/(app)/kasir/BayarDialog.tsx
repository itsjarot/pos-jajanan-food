"use client";

import { useState, type FormEvent } from "react";
import { rupiah } from "@/lib/format";
import type { MetodeBayar, TransaksiAntrean } from "@/lib/pos/types";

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
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "grid",
        placeItems: "center",
        padding: 16,
        background: "rgba(52,42,37,.45)",
      }}
    >
      <form
        className="card"
        onSubmit={kirim}
        style={{ width: "100%", maxWidth: 400 }}
        role="dialog"
        aria-label={`Bayar antrean ${transaksi.nomor_antrean}`}
      >
        <div className="card-header">
          <div>
            <h2>Bayar #{transaksi.nomor_antrean}</h2>
            <span className="panel-caption">{rupiah(transaksi.total)}</span>
          </div>
        </div>
        <div className="card-body">
          <div className="form-group" style={{ marginTop: 0 }}>
            <span className="form-label">Metode bayar</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${metode === "TUNAI" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setMetode("TUNAI")}
              >
                Tunai
              </button>
              <button
                type="button"
                className={`btn btn-sm ${metode === "QRIS" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setMetode("QRIS")}
              >
                QRIS
              </button>
            </div>
          </div>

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
                autoFocus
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

          <div style={{ display: "flex", gap: 8 }}>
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
