"use client";

import { useRef, useState, type FormEvent } from "react";
import { angka, rupiah } from "@/lib/format";
import { saranUang } from "@/lib/pos/uang";
import type { MetodeBayar, Sumber, TransaksiMasuk } from "@/lib/pos/types";
import { PilihanGrup } from "./PilihanGrup";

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
  const inputUang = useRef<HTMLInputElement>(null);

  const tunai = diterima === "" ? null : Number(diterima);
  const kembalian = tunai !== null && tunai >= total ? tunai - total : null;
  const kurang = tunai === null || tunai < total;
  const namaWajib = sumber === "ORDER_WA" && nama.trim() === "";
  const perluUang = status === "LUNAS" && metode === "TUNAI";
  const bisa =
    !disabled && total > 0 && !namaWajib && !(perluUang && kurang) && !loading;

  const alasan = disabled
    ? "Tambahkan item ke keranjang dulu."
    : namaWajib
      ? "Isi nama pemesan untuk Order WA."
      : null;

  function pilihSumber(next: Sumber) {
    setSumber(next);
    if (next === "WALK_IN") setStatus("LUNAS");
  }

  function pilihMetode(next: MetodeBayar) {
    setMetode(next);
    if (next === "TUNAI") {
      requestAnimationFrame(() => inputUang.current?.focus());
    }
  }

  async function kirim(event: FormEvent) {
    event.preventDefault();
    if (!bisa) return;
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
    setSumber("WALK_IN");
    setNama("");
    setStatus("LUNAS");
    setMetode("TUNAI");
    setDiterima("");
  }

  if (disabled) {
    return (
      <section className="card payment-menunggu" id="pembayaran">
        <div className="card-header">
          <div>
            <h2>Pembayaran</h2>
            <span className="panel-caption">Menunggu item</span>
          </div>
        </div>
        <div className="card-body">
          <p className="payment-menunggu-teks">
            Tambahkan item ke pesanan untuk mulai pembayaran.
          </p>
        </div>
      </section>
    );
  }

  return (
    <form className="card" id="pembayaran" onSubmit={kirim}>
      <div className="card-header">
        <div>
          <h2>Pembayaran</h2>
          <span className="panel-caption">Detail pembayaran</span>
        </div>
      </div>
      <div className="card-body">
        <div className="bayar-angka">
          <div className="bayar-angka-baris">
            <span>Total</span>
            <strong className="bayar-total">{rupiah(total)}</strong>
          </div>
          {perluUang ? (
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
                  : rupiah(kurang ? total - tunai : (kembalian ?? 0))}
              </strong>
            </div>
          ) : null}
        </div>

        <PilihanGrup
          label="Sumber pesanan"
          nilai={sumber}
          opsi={[
            { nilai: "WALK_IN", label: "Di tempat" },
            { nilai: "ORDER_WA", label: "Order WA" },
          ]}
          onPilih={pilihSumber}
          rapat
        />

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
            placeholder={
              sumber === "ORDER_WA"
                ? "Contoh: Budi"
                : "Contoh: pelanggan baju biru"
            }
          />
        </div>

        {sumber === "ORDER_WA" ? (
          <PilihanGrup
            label="Status pembayaran"
            nilai={status}
            opsi={[
              { nilai: "LUNAS", label: "Lunas sekarang" },
              { nilai: "BELUM_BAYAR", label: "Bayar saat ambil" },
            ]}
            onPilih={setStatus}
          />
        ) : null}

        {status === "LUNAS" ? (
          <>
            <PilihanGrup
              label="Metode bayar"
              nilai={metode}
              opsi={[
                { nilai: "TUNAI", label: "Tunai" },
                { nilai: "QRIS", label: "QRIS" },
              ]}
              onPilih={pilihMetode}
            />

            {metode === "TUNAI" ? (
              <div className="form-group">
                <label className="form-label" htmlFor="uang-diterima">
                  Uang diterima
                </label>
                <input
                  ref={inputUang}
                  id="uang-diterima"
                  className="form-control"
                  inputMode="numeric"
                  value={diterima ? angka(diterima) : ""}
                  onChange={(event) =>
                    setDiterima(
                      event.target.value.replace(/\D/g, "").slice(0, 9),
                    )
                  }
                  placeholder="0"
                />
                {total > 0 ? (
                  <div className="uang-cepat">
                    <button
                      type="button"
                      className="btn btn-sm pilihan"
                      onClick={() => setDiterima(String(total))}
                    >
                      Uang pas
                    </button>
                    {saranUang(total).map((nilai) => (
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
        {alasan ? (
          <p className="form-help" role="status">
            {alasan}
          </p>
        ) : null}
      </div>
    </form>
  );
}
