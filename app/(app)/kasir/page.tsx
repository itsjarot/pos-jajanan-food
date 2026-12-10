import type { Metadata } from "next";
import { requireRole } from "@/lib/guard";
import {
  ambilAntreanHariIni,
  ambilKatalog,
  ambilSelesaiHariIni,
} from "@/lib/pos/katalog";
import { KasirClient } from "./KasirClient";

export const metadata: Metadata = {
  title: "Kasir · Jajanan Fooddd",
  alternates: { canonical: "/kasir" },
};

export const dynamic = "force-dynamic";

type KasirPageProps = {
  searchParams: Promise<{ denied?: string }>;
};

export default async function KasirPage({ searchParams }: KasirPageProps) {
  await requireRole(["admin", "kasir"]);
  const { denied } = await searchParams;

  const [katalog, antrean, selesai] = await Promise.all([
    ambilKatalog(),
    ambilAntreanHariIni(),
    ambilSelesaiHariIni(),
  ]);

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">PENJUALAN</span>
          <h1>Kasir</h1>
          <p className="page-description">
            Pilih kategori, varian, dan topping, lalu simpan transaksi.
          </p>
        </div>
        <span className="page-context">
          <span className="context-dot" />
          Terminal penjualan
        </span>
      </div>

      {denied ? (
        <div className="alert alert-error mb-16" role="alert">
          Halaman Dashboard hanya untuk admin.
        </div>
      ) : null}

      <KasirClient katalog={katalog} antrean={antrean} selesai={selesai} />
    </>
  );
}
