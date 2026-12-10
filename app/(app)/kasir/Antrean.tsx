"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { rupiah } from "@/lib/format";
import { tanggalWIB } from "@/lib/waktu";
import type { MetodeBayar, TransaksiAntrean } from "@/lib/pos/types";
import { bisaBatal, bisaBayar, bisaSelesai } from "@/lib/pos/status";
import { BayarDialog } from "./BayarDialog";
import { KonfirmasiDialog } from "./KonfirmasiDialog";

type Props = {
  antrean: TransaksiAntrean[];
  selesai: TransaksiAntrean[];
};

function labelSumber(transaksi: TransaksiAntrean): string {
  const sumber = transaksi.sumber === "WALK_IN" ? "Walk-in" : "Order WA";
  return transaksi.nama_pemesan ? `${sumber} · ${transaksi.nama_pemesan}` : sumber;
}

function labelNomor(transaksi: TransaksiAntrean): string {
  if (transaksi.tanggal_antrean === tanggalWIB(new Date().toISOString())) {
    return `#${transaksi.nomor_antrean}`;
  }
  const [, bulan, tanggal] = transaksi.tanggal_antrean.split("-");
  return `#${transaksi.nomor_antrean} · ${tanggal}/${bulan}`;
}

function barisItem(transaksi: TransaksiAntrean): string[] {
  return transaksi.items.map((item) => {
    const topping = item.topping.length
      ? ` + ${item.topping.map((t) => t.nama).join(", ")}`
      : "";
    const catatan = item.catatan ? ` (${item.catatan})` : "";
    return `${item.qty}x ${item.nama_varian}${topping}${catatan}`;
  });
}

export function Antrean({ antrean, selesai }: Props) {
  const router = useRouter();
  const [bayar, setBayar] = useState<TransaksiAntrean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<{
    jenis: "selesai" | "batal";
    transaksi: TransaksiAntrean;
  } | null>(null);

  async function aksi(url: string, body?: unknown): Promise<string | null> {
    try {
      const res = await fetch(url, {
        method: "POST",
        ...(body
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return typeof data === "object" && data && "error" in data
          ? String((data as { error: unknown }).error)
          : "Aksi gagal diproses.";
      }
      router.refresh();
      return null;
    } catch {
      return "Tidak dapat menghubungi server.";
    }
  }

  async function bayarOpen(
    id: string,
    metode: MetodeBayar,
    diterima?: number,
  ): Promise<string | null> {
    return aksi(`/api/transaksi/${id}/bayar`, { metode, diterima });
  }

  async function jalankanKonfirmasi(alasan?: string) {
    if (!konfirmasi) return;
    const { jenis, transaksi } = konfirmasi;
    const pesan =
      jenis === "selesai"
        ? await aksi(`/api/antrean/${transaksi.id}/selesai`)
        : await aksi(`/api/transaksi/${transaksi.id}/batal`, {
            alasan: alasan ?? "",
          });
    setKonfirmasi(null);
    setError(pesan);
  }

  function aksiTransaksi(transaksi: TransaksiAntrean) {
    return (
      <div className="table-actions">
        {bisaBayar(transaksi) ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setBayar(transaksi)}
          >
            Bayar
          </button>
        ) : null}
        {bisaSelesai(transaksi) ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setKonfirmasi({ jenis: "selesai", transaksi })}
          >
            Selesai
          </button>
        ) : null}
        {bisaBatal(transaksi) ? (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setKonfirmasi({ jenis: "batal", transaksi })}
          >
            Batalkan
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <section className="card mt-16">
      <div className="card-header">
        <div>
          <h2>Antrean masak</h2>
          <span className="panel-caption" role="status" aria-live="polite">
            {antrean.length} pesanan diproses · urut waktu masuk
          </span>
        </div>
      </div>
      <div className="card-body">
        {error ? (
          <div className="alert alert-error mb-16" role="alert">
            {error}
          </div>
        ) : null}

        {antrean.length === 0 ? (
          <p className="empty-state">Belum ada pesanan yang diproses.</p>
        ) : (
          antrean.map((transaksi) => (
            <article className="summary-item" key={transaksi.id}>
              <div className="summary-row">
                <span>
                  <strong>{labelNomor(transaksi)}</strong> ·{" "}
                  {labelSumber(transaksi)}
                </span>
                <span
                  className={`badge ${
                    transaksi.status_bayar === "LUNAS"
                      ? "badge-success"
                      : "badge-warning"
                  }`}
                >
                  {transaksi.status_bayar}
                </span>
              </div>
              <div style={{ display: "grid", gap: 4, margin: "4px 0 8px" }}>
                {barisItem(transaksi).map((baris, index) => (
                  <span key={index} className="text-muted" style={{ fontSize: 12 }}>
                    {baris}
                  </span>
                ))}
                <span className="text-muted" style={{ fontSize: 12 }}>
                  Total {rupiah(transaksi.total)}
                </span>
              </div>
              {aksiTransaksi(transaksi)}
            </article>
          ))
        )}

        {selesai.length > 0 ? (
          <details className="mt-16">
            <summary style={{ cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
              Selesai hari ini ({selesai.length})
            </summary>
            <div style={{ marginTop: 8 }}>
              {selesai.map((transaksi) => (
                <div className="summary-item" key={transaksi.id}>
                  <div className="summary-row">
                    <span>
                      <strong>{labelNomor(transaksi)}</strong> ·{" "}
                      {labelSumber(transaksi)}
                    </span>
                    <span
                      className={`badge ${
                        transaksi.status_bayar === "LUNAS"
                          ? "badge-success"
                          : "badge-warning"
                      }`}
                    >
                      {transaksi.status_bayar}
                    </span>
                  </div>
                  {aksiTransaksi(transaksi)}
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>

      {bayar ? (
        <BayarDialog
          transaksi={bayar}
          onBayar={(metode, diterima) => bayarOpen(bayar.id, metode, diterima)}
          onTutup={() => setBayar(null)}
        />
      ) : null}

      {konfirmasi ? (
        <KonfirmasiDialog
          judul={
            konfirmasi.jenis === "selesai"
              ? `Selesaikan order #${konfirmasi.transaksi.nomor_antrean}?`
              : `Batalkan order #${konfirmasi.transaksi.nomor_antrean}?`
          }
          deskripsi={
            konfirmasi.jenis === "selesai"
              ? "Pastikan pesanan sudah diserahkan ke pelanggan."
              : "Order akan dihapus dari antrean dan tidak masuk omzet."
          }
          labelKonfirmasi={
            konfirmasi.jenis === "selesai" ? "Ya, selesai" : "Batalkan order"
          }
          bahaya={konfirmasi.jenis === "batal"}
          butuhAlasan={konfirmasi.jenis === "batal"}
          labelAlasan="Alasan pembatalan (opsional)"
          onKonfirmasi={jalankanKonfirmasi}
          onTutup={() => setKonfirmasi(null)}
        />
      ) : null}
    </section>
  );
}
