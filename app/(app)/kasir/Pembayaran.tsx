"use client";

import { useState, type FormEvent } from "react";
import { rupiah } from "@/lib/format";
import type { MetodeBayar, Sumber, TransaksiMasuk } from "@/lib/pos/types";

export type PembayaranInput = Omit<TransaksiMasuk, "items">;

type Props = {
  total: number;
  disabled: boolean;
  onSimpan: (input: PembayaranInput) => Promise<string | null>;
};

export function Pembayaran({ total, disabled, onSimpan }: Props) {
  const [sumber, setSumber] = useState<Sumber>("WALK_IN");
  const [nama, setNama] = useState("");
  const [status, setStatus] = useState<"LUNAS" | "BELUM_BAYAR">("LUNAS");
  const [metode, setMetode] = useState<MetodeBayar>("TUNAI");
  const [diterima, setDiterima] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const tunai = diterima === "" ? null : Number(diterima);
  const kembalian = tunai !== null && tunai >= total ? tunai - total : null;
  const kurang = tunai === null || tunai < total;
  const namaWajib = sumber === "ORDER_WA" && nama.trim() === "";
  const perluUang = status === "LUNAS" && metode === "TUNAI";
  const bisa =
    !disabled && total > 0 && !namaWajib && !(perluUang && kurang) && !loading;

  function pilihSumber(next: Sumber) {
    setSumber(next);
    if (next === "WALK_IN") setStatus("LUNAS");
  }

  async function kirim(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const input: PembayaranInput = {
      sumber,
      status_bayar: status,
      ...(nama.trim() ? { nama_pemesan: nama.trim() } : {}),
      ...(status === "LUNAS" ? { metode } : {}),
      ...(status === "LUNAS" && metode === "TUNAI" && tunai !== null
        ? { diterima: tunai }
        : {}),
    };

    const pesan = await onSimpan(input);
    setLoading(false);
    if (pesan) {
      setError(pesan);
      return;
    }
    setNama("");
    setStatus("LUNAS");
    setMetode("TUNAI");
    setDiterima("");
  }

  return (
    <form className="card" onSubmit={kirim}>
      <div className="card-header">
        <div>
          <h2>Pembayaran</h2>
          <span className="panel-caption">Total {rupiah(total)}</span>
        </div>
      </div>
      <div className="card-body">
        <div className="form-group" style={{ marginTop: 0 }}>
          <span className="form-label">Sumber pesanan</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${sumber === "WALK_IN" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => pilihSumber("WALK_IN")}
            >
              Walk-in
            </button>
            <button
              type="button"
              className={`btn btn-sm ${sumber === "ORDER_WA" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => pilihSumber("ORDER_WA")}
            >
              Order WA
            </button>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="nama-pemesan">
            Nama pemesan {sumber === "ORDER_WA" ? "(wajib)" : "(opsional)"}
          </label>
          <input
            id="nama-pemesan"
            className="form-control"
            maxLength={50}
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            placeholder={sumber === "ORDER_WA" ? "Contoh: Budi" : "Contoh: pelanggan baju biru"}
          />
        </div>

        {sumber === "ORDER_WA" ? (
          <div className="form-group">
            <span className="form-label">Status pembayaran</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${status === "LUNAS" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setStatus("LUNAS")}
              >
                Lunas sekarang
              </button>
              <button
                type="button"
                className={`btn btn-sm ${status === "BELUM_BAYAR" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setStatus("BELUM_BAYAR")}
              >
                Bayar saat ambil
              </button>
            </div>
          </div>
        ) : null}

        {status === "LUNAS" ? (
          <>
            <div className="form-group">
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
                <label className="form-label" htmlFor="uang-diterima">
                  Uang diterima
                </label>
                <input
                  id="uang-diterima"
                  className="form-control"
                  inputMode="numeric"
                  value={diterima}
                  onChange={(event) =>
                    setDiterima(event.target.value.replace(/\D/g, "").slice(0, 9))
                  }
                  placeholder="0"
                />
                {tunai !== null ? (
                  <p className="form-help">
                    {kurang
                      ? `Kurang ${rupiah(total - tunai)}`
                      : `Kembalian ${rupiah(kembalian ?? 0)}`}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="form-group">
                <img
                  src="/gambar/qris.svg"
                  alt="QRIS Jajanan Fooddd"
                  style={{
                    width: "100%",
                    maxWidth: 220,
                    height: "auto",
                    borderRadius: 8,
                    border: "1px solid var(--line)",
                  }}
                />
                <p className="form-help">
                  Tunjukkan QR ini, lalu konfirmasi setelah pelanggan membayar.
                </p>
              </div>
            )}
          </>
        ) : null}

        {error ? (
          <div className="alert alert-error mb-16" role="alert">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={!bisa}
        >
          {loading
            ? "Menyimpan…"
            : status === "BELUM_BAYAR"
              ? "Simpan open bill"
              : "Simpan transaksi"}
        </button>
      </div>
    </form>
  );
}
