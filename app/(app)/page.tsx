import Link from "next/link";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { rupiah } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import { ambilRingkasan } from "@/lib/pos/ringkasan";

export const metadata: Metadata = {
  title: "Dashboard · Jajanan Fooddd",
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireRole(["admin"]);

  const {
    omzetHari,
    transaksiHari,
    omzetBulan,
    transaksiBulan,
    rataBulan,
    deltaHari,
    grafik,
    terlaris,
  } = await ambilRingkasan();

  const totalTujuhHari = grafik.reduce((sum, titik) => sum + titik.total, 0);
  const maks = Math.max(...grafik.map((titik) => titik.total), 1);
  const rataHarian = Math.floor(totalTujuhHari / 7);
  const deltaTeks =
    deltaHari.kemarin === 0
      ? null
      : deltaHari.nilai === 0
        ? "Sama dengan kemarin"
        : `${rupiah(Math.abs(deltaHari.nilai))} lebih ${deltaHari.nilai > 0 ? "tinggi" : "rendah"} dari kemarin`;

  return (
    <>
      <div className="page-header dashboard-head">
        <div>
          <span className="eyebrow">CATATAN OPERASIONAL</span>
          <h1>Dashboard</h1>
          <p className="page-description">
            Ritme penjualan dan aktivitas Jajanan Fooddd.
          </p>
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
          Buka kasir
        </Link>
      </div>

      <div className="stats-grid">
        <article className="card stat-card stat-card-strong">
          <div className="stat-top">
            <span>Pendapatan hari ini</span>
            <span className="stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 7.5h16v12H4zM4 10h16M8 15h3" />
                <path d="M7 4.5h10" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(omzetHari)}</div>
          <div className="stat-note">
            {transaksiHari} transaksi lunas hari ini
          </div>
          {deltaTeks ? (
            <div
              className={`stat-delta ${deltaHari.nilai < 0 ? "turun" : "naik"}`}
            >
              {deltaTeks}
            </div>
          ) : null}
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span>Pendapatan bulan ini</span>
            <span className="stat-icon icon-sand" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="4" y="5.5" width="16" height="15" rx="2" />
                <path d="M8 3.5v4M16 3.5v4M4 10h16M8 14h2M14 14h2" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(omzetBulan)}</div>
          <div className="stat-note">
            {transaksiBulan} transaksi lunas sejak awal bulan
          </div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span>Rata-rata transaksi</span>
            <span className="stat-icon icon-blue" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M6 3.5h12v17l-2.5-1.7-3.5 1.7-3.5-1.7L6 20.5v-17Z" />
                <path d="M9 8h6M9 12h6M9 16h3" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(rataBulan)}</div>
          <div className="stat-note">
            {transaksiBulan
              ? "Per transaksi bulan ini"
              : "Belum ada transaksi bulan ini"}
          </div>
        </article>

        <article className="card stat-card">
          <div className="stat-top">
            <span>Rata-rata pendapatan harian</span>
            <span className="stat-icon icon-violet" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 19.5h16M6.5 16V11M12 16V5M17.5 16V8" />
              </svg>
            </span>
          </div>
          <div className="stat-value">{rupiah(rataHarian)}</div>
          <div className="stat-note">7 hari kalender terakhir, termasuk hari ini</div>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="card panel-card">
          <div className="card-header">
            <div>
              <h2>Pergerakan pendapatan</h2>
              <span className="panel-caption">7 hari kalender terakhir</span>
            </div>
          </div>

          {totalTujuhHari ? (
            <div className="card-body chart-list">
              {grafik.map((titik) => (
                <div className="chart-row" key={titik.tanggal}>
                  <span className="chart-date">{titik.label}</span>
                  <div className="progress-track">
                    <div
                      className="progress-fill income"
                      style={
                        {
                          "--progress": `${Math.round((titik.total / maks) * 100)}%`,
                        } as CSSProperties
                      }
                    />
                  </div>
                  <span className="chart-value">
                    {titik.total ? rupiah(titik.total) : "—"}
                  </span>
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
                <p>Grafik akan terisi otomatis setelah transaksi lunas pertama.</p>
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
              <span className="panel-caption">30 hari terakhir, berdasarkan unit terjual</span>
            </div>
          </div>
          <div className="card-body best-sellers">
            {terlaris.length ? (
              terlaris.map((baris, index) => (
                <div className="seller-row" key={baris.nama}>
                  <span className="seller-rank">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="seller-name">{baris.nama}</span>
                  <span className="seller-qty">
                    {baris.qty} <small>unit</small>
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
                <strong>Belum ada penjualan</strong>
                <p>Produk terlaris muncul setelah transaksi lunas pertama.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
