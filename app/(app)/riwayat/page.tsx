import Link from "next/link";
import { formatTanggalWIB, rupiah } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase";
import type { Transaksi } from "@/lib/types";
import { awalHariWIB } from "@/lib/waktu";

export const dynamic = "force-dynamic";

export default async function RiwayatPage() {
  const session = await requireRole(["admin", "kasir"]);
  const kasir = session.role === "kasir";

  let query = getSupabase()
    .from("transaksi")
    .select("id,total,metode_bayar,created_at,transaksi_item(nama_produk,qty)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (kasir) {
    query = query.gte("created_at", awalHariWIB());
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const transaksi = (data ?? []) as unknown as Transaksi[];

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">AUDIT PENJUALAN</span>
          <h1>Riwayat transaksi</h1>
          <p className="page-description">
            {kasir
              ? "Transaksi hari ini yang tersimpan di ruang kerja toko."
              : "Catatan transaksi terbaru yang tersimpan di ruang kerja toko."}
          </p>
        </div>
        <Link className="btn btn-secondary" href="/kasir">
          {kasir ? "Buat transaksi" : "Lihat kasir"}
        </Link>
      </div>

      <section className="card history-card">
        <div className="card-header">
          <div>
            <h2>Transaksi terbaru</h2>
            <span className="panel-caption">
              {kasir
                ? "Hari ini, maksimal 100 transaksi"
                : "Menampilkan maksimal 100 transaksi"}
            </span>
          </div>
          <span className="table-status">TERSIMPAN</span>
        </div>
        <div className="table-responsive">
          <table className="table history-table">
            <thead>
              <tr>
                <th>Referensi</th>
                <th>Waktu</th>
                <th>Barang</th>
                <th>Metode</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {transaksi.map((item) => (
                <tr key={item.id}>
                  <td>
                    <code className="transaction-ref">
                      {item.id.replace(/-/g, "").slice(0, 10).toUpperCase()}
                    </code>
                  </td>
                  <td className="nowrap">
                    <span className="history-date">
                      {formatTanggalWIB(item.created_at)}
                    </span>
                  </td>
                  <td className="history-items">
                    {(item.transaksi_item ?? []).map((barang, index) => (
                      <span key={`${item.id}-${index}`}>
                        {barang.nama_produk} <small>×{barang.qty}</small>
                        {index < item.transaksi_item.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span className="badge badge-neutral">
                      {item.metode_bayar.toUpperCase()}
                    </span>
                  </td>
                  <td className="amount text-right">{rupiah(item.total)}</td>
                </tr>
              ))}
              {transaksi.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state table-empty">
                      <span className="empty-mark" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path d="M3.5 12a8.5 8.5 0 1 0 2.2-5.7L3.5 8.5" />
                          <path d="M3.5 4.5v4h4M12 7v5l3.2 2" />
                        </svg>
                      </span>
                      <strong>Belum ada transaksi</strong>
                      <p>
                        {kasir
                          ? "Transaksi hari ini akan muncul setelah penjualan tersimpan."
                          : "Transaksi yang selesai disimpan akan tercatat di sini."}
                      </p>
                      <Link className="text-link" href="/kasir">
                        {kasir ? "Mulai transaksi" : "Buka kasir"}{" "}
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
