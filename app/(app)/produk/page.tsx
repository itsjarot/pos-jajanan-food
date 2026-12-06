import { requireRole } from "@/lib/guard";

export default async function ProdukPage() {
  await requireRole(["admin"]);
  return (
    <main style={{ padding: 24 }}>
      <h1>Produk &amp; stok</h1>
    </main>
  );
}
