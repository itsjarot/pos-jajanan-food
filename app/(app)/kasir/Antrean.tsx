"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatJamWITA, rupiah } from "@/lib/format";
import { tanggalWITA } from "@/lib/waktu";
import type { MetodeBayar, TransaksiAntrean } from "@/lib/pos/types";
import { bisaBatal, bisaBayar, bisaSelesai } from "@/lib/pos/status";
import { strukDariTransaksi } from "@/lib/pos/struk";
import { BayarDialog } from "./BayarDialog";
import { KonfirmasiDialog } from "./KonfirmasiDialog";
import { Struk } from "./Struk";

type Props = {
  antrean: TransaksiAntrean[];
  selesai: TransaksiAntrean[];
};

function namaTampil(transaksi: TransaksiAntrean): string {
  if (transaksi.nama_pemesan) return transaksi.nama_pemesan;
  return transaksi.sumber === "WALK_IN" ? "Pelanggan walk-in" : "Order WA";
}

function nomorTampil(
  transaksi: TransaksiAntrean,
  hariIni: string,
): {
  nomor: string;
  tanggal: string | null;
} {
  if (transaksi.tanggal_antrean === hariIni) {
    return { nomor: `#${transaksi.nomor_antrean}`, tanggal: null };
  }
  const [, bulan, tanggal] = transaksi.tanggal_antrean.split("-");
  return { nomor: `#${transaksi.nomor_antrean}`, tanggal: `${tanggal}/${bulan}` };
}

function jumlahItem(transaksi: TransaksiAntrean): number {
  return transaksi.items.reduce((total, item) => total + item.qty, 0);
}

function labelStatus(transaksi: TransaksiAntrean): string {
  return transaksi.status_bayar === "LUNAS" ? "Lunas" : "Belum bayar";
}

function barisItem(transaksi: TransaksiAntrean): string[] {
  return transaksi.items.map((item) => {
    const topping = item.topping.length
      ? ` · ${item.topping.map((t) => t.nama).join(", ")}`
      : "";
    const catatan = item.catatan ? ` (${item.catatan})` : "";
    return `${item.qty}× ${item.nama_varian}${topping}${catatan}`;
  });
}

export function Antrean({ antrean, selesai }: Props) {
  const router = useRouter();
  const [bayar, setBayar] = useState<TransaksiAntrean | null>(null);
  const [lihat, setLihat] = useState<TransaksiAntrean | null>(null);
  const [semuaSelesai, setSemuaSelesai] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState<{
    jenis: "selesai" | "batal";
    transaksi: TransaksiAntrean;
  } | null>(null);
  const hariIni = tanggalWITA(new Date().toISOString());
  const selesaiTampil = semuaSelesai ? selesai : selesai.slice(0, 3);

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

  async function jalankanKonfirmasi(alasan?: string): Promise<string | null> {
    if (!konfirmasi) return "Aksi tidak dikenali.";
    const { jenis, transaksi } = konfirmasi;
    return jenis === "selesai"
      ? await aksi(`/api/antrean/${transaksi.id}/selesai`)
      : await aksi(`/api/transaksi/${transaksi.id}/batal`, {
          alasan: alasan ?? "",
        });
  }

  function aksiTransaksi(transaksi: TransaksiAntrean) {
    return (
      <div className="queue-aksi">
        {bisaBayar(transaksi) ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            aria-label={`Bayar order #${transaksi.nomor_antrean}`}
            onClick={() => setBayar(transaksi)}
          >
            Bayar
          </button>
        ) : null}
        {bisaSelesai(transaksi) ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label={`Selesaikan order #${transaksi.nomor_antrean}`}
            onClick={() => setKonfirmasi({ jenis: "selesai", transaksi })}
          >
            Selesai
          </button>
        ) : null}
        {bisaBatal(transaksi) ? (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            aria-label={`Batalkan order #${transaksi.nomor_antrean}`}
            onClick={() => setKonfirmasi({ jenis: "batal", transaksi })}
          >
            Batalkan
          </button>
        ) : null}
        {!bisaBayar(transaksi) ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label={`Lihat struk order #${transaksi.nomor_antrean}`}
            onClick={() => setLihat(transaksi)}
          >
            Lihat struk
          </button>
        ) : null}
      </div>
    );
  }

  function barisAntrean(transaksi: TransaksiAntrean, jenis: "aktif" | "selesai") {
    const nomor = nomorTampil(transaksi, hariIni);
    return (
      <article
        className={`queue-row${jenis === "selesai" ? " is-done" : ""}`}
        key={transaksi.id}
        aria-label={`Pesanan ${nomor.nomor} ${namaTampil(transaksi)}`}
      >
        <div className="queue-nomor">
          <strong>{nomor.nomor}</strong>
          {nomor.tanggal ? <small>{nomor.tanggal}</small> : null}
        </div>

        <div className="queue-isi">
          <div className="queue-atas">
            <strong>{namaTampil(transaksi)}</strong>
            {transaksi.sumber === "ORDER_WA" && transaksi.nama_pemesan ? (
              <span className="queue-sumber">Order WA</span>
            ) : null}
          </div>
          <div className="queue-meta">
            <span>
              {jenis === "selesai" && transaksi.selesai_at
                ? `Selesai ${formatJamWITA(transaksi.selesai_at)}`
                : `Masuk ${formatJamWITA(transaksi.created_at)}`}
            </span>
            <span>{jumlahItem(transaksi)} item</span>
          </div>

          {jenis === "aktif" ? (
            <ul className="queue-items">
              {barisItem(transaksi).map((baris, index) => (
                <li key={index}>{baris}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="queue-sisi">
          <span
            className={`badge ${
              transaksi.status_bayar === "LUNAS"
                ? "badge-success"
                : "badge-warning"
            }`}
          >
            {labelStatus(transaksi)}
          </span>
          <strong className="queue-total">{rupiah(transaksi.total)}</strong>
          {jenis === "aktif" ? (
            aksiTransaksi(transaksi)
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={`Lihat struk order #${transaksi.nomor_antrean}`}
              onClick={() => setLihat(transaksi)}
            >
              Lihat struk
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <section className="card mt-16 queue-card">
      <div className="card-header">
        <div>
          <h2>Antrean masuk</h2>
          <span className="panel-caption" role="status" aria-live="polite">
            {antrean.length} pesanan diproses · urut waktu masuk
          </span>
        </div>
      </div>
      <div className="card-body">
        {antrean.length === 0 ? (
          <p className="queue-empty">
            <span className="queue-empty-mark" aria-hidden="true">
              ✓
            </span>
            <span>
              <strong>Belum ada antrean masuk</strong>
              <small>Pesanan baru akan muncul di sini.</small>
            </span>
          </p>
        ) : (
          <div className="queue-list">
            {antrean.map((transaksi) => barisAntrean(transaksi, "aktif"))}
          </div>
        )}

        {selesai.length > 0 ? (
          <div className="queue-selesai">
            <div className="queue-selesai-head">
              <div>
                <h3>
                  Selesai hari ini <span>{selesai.length}</span>
                </h3>
                <p>
                  Struk tersimpan sampai pergantian hari.
                  {selesai.length >= 50 ? " Menampilkan 50 pesanan terbaru." : ""}
                </p>
              </div>
            </div>
            <div className="queue-list">
              {selesaiTampil.map((transaksi) =>
                barisAntrean(transaksi, "selesai"),
              )}
            </div>
            {selesai.length > 3 ? (
              <button
                type="button"
                className="btn btn-ghost btn-block queue-more"
                onClick={() => setSemuaSelesai((nilai) => !nilai)}
              >
                {semuaSelesai
                  ? "Ringkas daftar"
                  : `Lihat semua ${selesai.length} pesanan`}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {bayar ? (
        <BayarDialog
          transaksi={bayar}
          onBayar={(metode, diterima) => bayarOpen(bayar.id, metode, diterima)}
          onTutup={() => setBayar(null)}
        />
      ) : null}

      {lihat ? (
        <Struk
          transaksi={strukDariTransaksi(lihat)}
          onTutup={() => setLihat(null)}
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
              ? "Pastikan pesanan sudah diserahkan ke pelanggan. Struk tetap bisa dibuka dari daftar selesai."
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
