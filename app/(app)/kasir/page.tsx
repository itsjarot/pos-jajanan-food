import type { Produk } from "@/lib/types";
import { requireRole } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase";
import { KasirClient } from "./KasirClient";

export const dynamic = "force-dynamic";

export default async function KasirPage() {
  const session = await requireRole(["admin", "kasir"]);
  const { data, error } = await getSupabase()
    .from("produk")
    .select("*")
    .order("nama");

  if (error) throw new Error(error.message);

  const readOnly = session.role === "admin";

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">PENJUALAN</span>
          <h1>Kasir</h1>
          <p className="page-description">
            {readOnly
              ? "Mode lihat: login sebagai kasir untuk membuat transaksi."
              : "Pilih produk, tinjau pesanan, lalu simpan transaksi."}
          </p>
        </div>
        <span className="page-context">
          <span className="context-dot"></span>
          {readOnly ? "Mode lihat" : "Terminal penjualan"}
        </span>
      </div>

      <KasirClient produk={(data ?? []) as Produk[]} readOnly={readOnly} />
    </>
  );
}
