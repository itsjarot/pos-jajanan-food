"use client";

import { useRef, useState, type FormEvent } from "react";
import { angka, rupiah } from "@/lib/format";
import { saranUang } from "@/lib/pos/uang";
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
  const ref = useDialog<HTMLFormElement>(onTutup, loading);
  const inputUang = useRef<HTMLInputElement>(null);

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
          <div className="bayar-angka">
            <div className="bayar-angka-baris">
              <span>Total</span>
              <strong className="bayar-total">{rupiah(transaksi.total)}</strong>
            </div>
            {metode === "TUNAI" ? (
              <div
                className={`bayar-angka-baris ${
                  tunai === null ? "" : kurang ? "is-kurang" : "is-kembalian"
                }`}
                role="status"
              >
                <span>
                  {tunai === null ? "Uang diterima" : kurang ? "Kurang" : "Kembalian"}
                </span>
                <strong>
                  {tunai === null
                    ? "—"
                    : rupiah(kurang ? transaksi.total - tunai : (kembalian ?? 0))}
                </strong>
              </div>
            ) : null}
          </div>

          <PilihanGrup
            label="Metode bayar"
            nilai={metode}
            opsi={[
              { nilai: "TUNAI", label: "Tunai" },
              { nilai: "QRIS", label: "QRIS" },
            ]}
            onPilih={(next) => {
              setMetode(next);
              if (next === "TUNAI") {
                requestAnimationFrame(() => inputUang.current?.focus());
              }
            }}
            rapat
          />

          {metode === "TUNAI" ? (
            <div className="form-group">
              <label className="form-label" htmlFor="bayar-diterima">
                Uang diterima
              </label>
              <input
                ref={inputUang}
                id="bayar-diterima"
                className="form-control"
                inputMode="numeric"
                value={diterima ? angka(diterima) : ""}
                onChange={(event) =>
                  setDiterima(event.target.value.replace(/\D/g, "").slice(0, 9))
                }
                placeholder="0"
                data-autofocus
              />
              <div className="uang-cepat">
                <button
                  type="button"
                  className="btn btn-sm pilihan"
                  onClick={() => setDiterima(String(transaksi.total))}
                >
                  Uang pas
                </button>
                {saranUang(transaksi.total).map((nilai) => (
                  <button
                    key={nilai}
                    type="button"
                    className="btn btn-sm pilihan"
                    onClick={() => setDiterima(String(nilai))}
                  >
                    {rupiah(nilai)}
                  </button>
                ))}
              </div>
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
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onTutup}
              disabled={loading}
            >
              Batal
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
