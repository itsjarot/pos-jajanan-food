import { requireRole } from "@/lib/guard";
import {
  ambilAntreanHariIni,
  ambilKatalog,
  ambilSelesaiHariIni,
} from "@/lib/pos/katalog";
import { KasirClient } from "./KasirClient";

export const dynamic = "force-dynamic";

export default async function KasirPage() {
  await requireRole(["admin", "kasir"]);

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

      <KasirClient katalog={katalog} antrean={antrean} selesai={selesai} />
    </>
  );
}
