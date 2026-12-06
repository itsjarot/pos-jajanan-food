import { rupiah } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase";
import type { Produk } from "@/lib/types";
import { hapusProduk, tambahProduk, tambahStok } from "./actions";
import { ConfirmSubmit } from "./ConfirmSubmit";

export const dynamic = "force-dynamic";

type ProdukPageProps = {
  searchParams: Promise<{ pesan?: string; jenis?: string }>;
};

export default async function ProdukPage({ searchParams }: ProdukPageProps) {
  await requireRole(["admin"]);

  const params = await searchParams;
  const { data, error } = await getSupabase()
    .from("produk")
    .select("*")
    .order("nama");

  if (error) throw new Error(error.message);

  const produk = (data ?? []) as Produk[];
  const menipis = produk.filter((item) => item.stok > 0 && item.stok <= 5).length;
  const habis = produk.filter((item) => item.stok <= 0).length;

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">KATALOG</span>
          <h1>Produk &amp; stok</h1>
          <p className="page-description">
            Kelola katalog, harga jual, dan ketersediaan produk.
          </p>
        </div>
      </div>

      {params.pesan ? (
        <div
          className={`alert alert-${params.jenis === "error" ? "error" : "success"} mb-16`}
          role="status"
        >
          {params.pesan}
        </div>
      ) : null}

      <div className="inventory-summary">
        <article className="inventory-stat">
          <span className="inventory-stat-label">Produk terdaftar</span>
          <strong>{produk.length}</strong>
          <span className="inventory-stat-note">Dalam katalog toko</span>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-label">
            <span className="inventory-dot low"></span>Stok menipis
          </span>
          <strong>{menipis}</strong>
          <span className="inventory-stat-note">Sisa 5 unit atau kurang</span>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-label">
            <span className="inventory-dot empty"></span>Stok habis
          </span>
          <strong>{habis}</strong>
          <span className="inventory-stat-note">Perlu pengisian ulang</span>
        </article>
      </div>

      <div className="form-layout product-layout">
        <section className="card product-table-card">
          <div className="card-header">
            <div>
              <h2>Daftar produk</h2>
              <span className="panel-caption">{produk.length} item dalam katalog</span>
            </div>
            <span className="table-status">DIPERBARUI LANGSUNG</span>
          </div>
          <div className="table-responsive">
            <table className="table product-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Kategori</th>
                  <th>Harga jual</th>
                  <th>Stok</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {produk.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="table-product-name">{item.nama}</span>
                    </td>
                    <td>{item.kategori || "Umum"}</td>
                    <td className="amount">{rupiah(item.harga)}</td>
                    <td>
                      {item.stok <= 0 ? (
                        <span className="badge badge-danger">Habis</span>
                      ) : item.stok <= 5 ? (
                        <span className="badge badge-warning">{item.stok} unit</span>
                      ) : (
                        <span className="badge badge-success">{item.stok} unit</span>
                      )}
                    </td>
                    <td>
                      <div className="table-actions">
                        <form
                          method="post"
                          action={tambahStok.bind(null, item.id)}
                          className="stock-form"
                        >
                          <input
                            className="form-control"
                            type="number"
                            name="tambah"
                            defaultValue="1"
                            min="1"
                            aria-label={`Jumlah stok yang ditambah untuk ${item.nama}`}
                          />
                          <button className="btn btn-secondary btn-sm">Tambah stok</button>
                        </form>
                        <form method="post" action={hapusProduk.bind(null, item.id)}>
                          <ConfirmSubmit
                            className="btn btn-danger btn-sm"
                            message={`Hapus ${item.nama}?`}
                          >
                            Hapus
                          </ConfirmSubmit>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                {produk.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state table-empty">
                        <span className="empty-mark" aria-hidden="true">
                          <svg viewBox="0 0 24 24">
                            <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
                            <path d="M8 12h8" />
                          </svg>
                        </span>
                        <strong>Katalog masih kosong</strong>
                        <p>Tambahkan produk di panel samping untuk mulai mengelola stok.</p>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card add-product-card">
          <div className="card-header">
            <div>
              <h2>Tambah produk</h2>
              <span className="panel-caption">Masukkan detail item baru</span>
            </div>
            <span className="add-mark" aria-hidden="true">＋</span>
          </div>
          <form className="card-body" action={tambahProduk}>
            <div className="form-group mb-16">
              <label className="form-label" htmlFor="nama">
                Nama produk <span className="required">*</span>
              </label>
              <input
                className="form-control"
                id="nama"
                name="nama"
                placeholder="Contoh: Kopi susu"
                required
              />
            </div>
            <div className="form-group mb-16">
              <label className="form-label" htmlFor="kategori">
                Kategori
              </label>
              <input
                className="form-control"
                id="kategori"
                name="kategori"
                placeholder="Makanan, minuman, ..."
              />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="harga">
                  Harga jual (Rp) <span className="required">*</span>
                </label>
                <input
                  className="form-control"
                  id="harga"
                  name="harga"
                  type="number"
                  min="0"
                  placeholder="0"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="stok">
                  Stok awal <span className="required">*</span>
                </label>
                <input
                  className="form-control"
                  id="stok"
                  name="stok"
                  type="number"
                  min="0"
                  defaultValue="0"
                  required
                />
              </div>
            </div>
            <p className="form-help form-footnote">
              Harga dan stok dapat diperbarui kapan saja.
            </p>
            <div className="form-actions">
              <button className="btn btn-primary btn-block">Simpan produk</button>
            </div>
          </form>
        </aside>
      </div>
    </>
  );
}
