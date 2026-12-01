import Link from "next/link";
import { rupiah, tgl } from "@/lib/format";
import { requireSesi } from "@/lib/sesi";
import { db } from "@/lib/supabase";

export const metadata = { title: "Riwayat transaksi · Kedai Senja" };
export const dynamic = "force-dynamic";

type Item = { nama_produk: string; qty: number };
type Transaksi = {
  id: string;
  total: number | string;
  metode_bayar: string;
  created_at: string;
  transaksi_item: Item[] | null;
};

export default async function RiwayatPage() {
  await requireSesi();

  const { data, error } = await db()
    .from("transaksi")
    .select("id,total,metode_bayar,created_at,transaksi_item(nama_produk,qty)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);

  const transaksi = (data ?? []) as Transaksi[];

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">AUDIT PENJUALAN</span>
          <h1>Riwayat transaksi</h1>
          <p className="page-description">
            Catatan transaksi terbaru yang tersimpan di ruang kerja toko.
          </p>
        </div>
        <Link className="btn btn-secondary" href="/kasir">
          Buat transaksi
        </Link>
      </div>

      <section className="card history-card">
        <div className="card-header">
          <div>
            <h2>Transaksi terbaru</h2>
            <span className="panel-caption">Menampilkan maksimal 100 transaksi</span>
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
              {transaksi.length ? (
                transaksi.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <code className="transaction-ref">
                        {t.id.replace(/-/g, "").toUpperCase().slice(0, 10)}
                      </code>
                    </td>
                    <td className="nowrap">
                      <span className="history-date">{tgl(t.created_at)}</span>
                    </td>
                    <td className="history-items">
                      {(t.transaksi_item ?? []).map((i, idx) => (
                        <span key={`${t.id}-${idx}`}>
                          {i.nama_produk} <small>×{i.qty}</small>
                          {idx < (t.transaksi_item?.length ?? 0) - 1 ? ", " : ""}
                        </span>
                      ))}
                    </td>
                    <td>
                      <span className="badge badge-neutral">{t.metode_bayar.toUpperCase()}</span>
                    </td>
                    <td className="amount text-right">{rupiah(t.total)}</td>
                  </tr>
                ))
              ) : (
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
                      <p>Transaksi yang selesai disimpan akan tercatat di sini.</p>
                      <Link className="text-link" href="/kasir">
                        Mulai transaksi <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
