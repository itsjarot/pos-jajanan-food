import Link from "next/link";
import type { CSSProperties } from "react";
import { rupiah } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase";
import { awalBulanWIB, awalHariWIB, tanggalWIB } from "@/lib/waktu";

export const dynamic = "force-dynamic";

type Ringkas = {
  total: number | string;
  created_at: string;
};

type ItemTerjual = {
  nama_produk: string;
  qty: number;
};

export default async function DashboardPage() {
  await requireRole(["admin"]);

  const supabase = getSupabase();
  const awalBulan = awalBulanWIB();
  const start7 = awalHariWIB(6);
  const sejak = start7 < awalBulan ? start7 : awalBulan;

  const { data, error } = await supabase
    .from("transaksi")
    .select("total,created_at")
    .gte("created_at", sejak);

  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Ringkas[];

  const awalHari = awalHariWIB();
  const hariIni = rows.filter((row) => new Date(row.created_at) >= new Date(awalHari));
  const bulanIni = rows.filter((row) => new Date(row.created_at) >= new Date(awalBulan));

  const jumlah = (list: Ringkas[]) =>
    list.reduce((sum, row) => sum + Number(row.total), 0);

  const perHari = new Map<string, number>();
  for (const row of rows) {
    const kunci = tanggalWIB(row.created_at);
    perHari.set(kunci, (perHari.get(kunci) ?? 0) + Number(row.total));
  }

  const grafik = Array.from({ length: 7 }, (_, index) => {
    const iso = awalHariWIB(6 - index).slice(0, 10);
    const [, bulan, tanggal] = iso.split("-");
    return {
      label: `${tanggal}/${bulan}`,
      total: perHari.get(iso) ?? 0,
    };
  });

  const maks = Math.max(...grafik.map((item) => item.total), 1);
  const totalTujuhHari = grafik.reduce((sum, item) => sum + item.total, 0);

  const { data: itemData, error: itemError } = await supabase
    .from("transaksi_item")
    .select("nama_produk,qty")
    .limit(2000);

  if (itemError) throw new Error(itemError.message);

  const terjual = new Map<string, number>();
  for (const item of (itemData ?? []) as ItemTerjual[]) {
    terjual.set(item.nama_produk, (terjual.get(item.nama_produk) ?? 0) + item.qty);
  }

  const terlaris = Array.from(terjual.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const pendapatanHari = jumlah(hariIni);
  const transaksiHari = hariIni.length;
  const pendapatanBulan = jumlah(bulanIni);
  const transaksiBulan = bulanIni.length;
  const rataTransaksi = transaksiBulan
    ? Math.floor(pendapatanBulan / transaksiBulan)
    : 0;

  return (
    <>
      <div className="page-header dashboard-head">
        <div>
          <span className="eyebrow">CATATAN OPERASIONAL</span>
          <h1>Ringkasan</h1>
          <p className="page-description">Ritme penjualan dan aktivitas Kedai Senja.</p>
        </div>
        <div className="sun-art" aria-hidden="true">
          <svg viewBox="0 0 160 100" fill="none">
            <circle cx="96" cy="42" r="20" stroke="#a95d42" strokeWidth="1.4" />
            <path
              d="M96 9v7M96 68v7M63 42h7M122 42h7M73 19l5 5M114 60l5 5M119 19l-5 5M78 60l-5 5"
              stroke="#a95d42"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M37 72h97M51 72a45 45 0 0 1 90 0M64 83h62M75 91h43"
              stroke="#a95d42"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <Link className="btn btn-primary" href="/kasir">
          Lihat kasir
        </Link>
      </div>

      <div className="stats-grid">
        <article className="card stat-card stat-card-strong">
          <div className="stat-top">
            <span>Pendapatan hari ini</span>
            <span className="stat-icon">
              <svg viewBox="0 0 24 24">
                <path d="M4 7.5h16v12H4zM4 10h16M8 15h3" />
                <path d="M7 4.5h10" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(pendapatanHari)}</div>
          <div className="stat-note">{transaksiHari} transaksi tercatat hari ini</div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span>Pendapatan bulan ini</span>
            <span className="stat-icon icon-sand">
              <svg viewBox="0 0 24 24">
                <rect x="4" y="5.5" width="16" height="15" rx="2" />
                <path d="M8 3.5v4M16 3.5v4M4 10h16M8 14h2M14 14h2" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(pendapatanBulan)}</div>
          <div className="stat-note">{transaksiBulan} transaksi sejak awal bulan</div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span>Rata-rata transaksi</span>
            <span className="stat-icon icon-blue">
              <svg viewBox="0 0 24 24">
                <path d="M6 3.5h12v17l-2.5-1.7-3.5 1.7-3.5-1.7L6 20.5v-17Z" />
                <path d="M9 8h6M9 12h6M9 16h3" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(rataTransaksi)}</div>
          <div className="stat-note">
            {transaksiBulan
              ? "Per transaksi bulan ini"
              : "Belum ada transaksi bulan ini"}
          </div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span>Rata-rata pendapatan harian</span>
            <span className="stat-icon icon-violet">
              <svg viewBox="0 0 24 24">
                <path d="M4 19.5h16M6.5 16V11M12 16V5M17.5 16V8" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(Math.floor(totalTujuhHari / 7))}</div>
          <div className="stat-note">Berdasarkan 7 hari kalender terakhir</div>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="card panel-card">
          <div className="card-header">
            <div>
              <h2>Pergerakan pendapatan</h2>
              <span className="panel-caption">7 hari kalender terakhir</span>
            </div>
            <span className="chart-legend">Pendapatan</span>
          </div>

          {totalTujuhHari ? (
            <div className="card-body chart-list">
              {grafik.map((item) => (
                <div className="chart-row" key={item.label}>
                  <span className="chart-date">{item.label}</span>
                  <div className="progress-track">
                    <div
                      className="progress-fill income"
                      style={
                        {
                          "--progress": `${Math.round((item.total / maks) * 100)}%`,
                        } as CSSProperties
                      }
                    />
                  </div>
                  <span className="chart-value">{rupiah(item.total)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="chart-empty">
              <span className="empty-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 19.5h16M6.5 16v-4M12 16V7M17.5 16v-7" />
                </svg>
              </span>
              <div>
                <strong>Belum ada aktivitas penjualan</strong>
                <p>Grafik akan terisi otomatis setelah transaksi pertama tersimpan.</p>
              </div>
              <Link className="text-link" href="/kasir">
                Buka kasir <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}
        </section>

        <section className="card panel-card">
          <div className="card-header">
            <div>
              <h2>Produk terlaris</h2>
              <span className="panel-caption">Berdasarkan unit terjual</span>
            </div>
            <Link className="text-link" href="/produk">
              Lihat produk <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="card-body best-sellers">
            {terlaris.length ? (
              terlaris.map(([nama, qty], index) => (
                <div className="seller-row" key={nama}>
                  <span className="seller-rank">{String(index + 1).padStart(2, "0")}</span>
                  <span className="seller-name">{nama}</span>
                  <span className="seller-qty">
                    {qty} <small>unit</small>
                  </span>
                </div>
              ))
            ) : (
              <div className="empty-state compact-empty">
                <span className="empty-mark" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
                    <path d="M8 12h8" />
                  </svg>
                </span>
                <strong>Belum ada data produk</strong>
                <p>Produk terlaris muncul setelah penjualan pertama.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
