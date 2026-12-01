import { Cart, type Produk } from "@/app/kasir/Cart";
import { requireSesi } from "@/lib/sesi";
import { db } from "@/lib/supabase";

export const metadata = { title: "Kasir · Kedai Senja" };
export const dynamic = "force-dynamic";

export default async function KasirPage() {
  await requireSesi();

  const { data, error } = await db().from("produk").select("*").order("nama");
  if (error) throw new Error(error.message);

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">PENJUALAN</span>
          <h1>Kasir</h1>
          <p className="page-description">Pilih produk, tinjau pesanan, lalu simpan transaksi.</p>
        </div>
        <span className="page-context">
          <span className="context-dot" />
          Terminal penjualan
        </span>
      </div>

      <Cart produk={(data ?? []) as Produk[]} />
    </>
  );
}
