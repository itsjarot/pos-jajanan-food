import { rupiah } from "@/lib/format";
import { requireSesi } from "@/lib/sesi";
import { db } from "@/lib/supabase";
import { Flash } from "../flash";
import { hapusProduk, tambahProduk, tambahStok } from "./actions";
import { TombolHapus } from "./tombol-hapus";

export const metadata = { title: "Produk & stok · Kedai Senja" };
export const dynamic = "force-dynamic";

type Produk = {
  id: string;
  nama: string;
  kategori: string | null;
  harga: number | string;
  stok: number;
};

export default async function ProdukPage({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string; jenis?: string }>;
}) {
  await requireSesi();
  const { pesan, jenis } = await searchParams;

  const { data, error } = await db().from("produk").select("*").order("nama");
  if (error) throw new Error(error.message);

  const produk = (data ?? []) as Produk[];
  const menipis = produk.filter((p) => Number(p.stok) > 0 && Number(p.stok) <= 5).length;
  const habis = produk.filter((p) => Number(p.stok) <= 0).length;

  return (
    <>
      <Flash pesan={pesan} jenis={jenis} />

      <div className="page-header">
        <div>
          <span className="eyebrow">KATALOG</span>
          <h1>Produk &amp; stok</h1>
          <p className="page-description">Kelola katalog, harga jual, dan ketersediaan produk.</p>
        </div>
      </div>

      <div className="inventory-summary">
        <article className="inventory-stat">
          <span className="inventory-stat-label">Produk terdaftar</span>
          <strong>{produk.length}</strong>
          <span className="inventory-stat-note">Dalam katalog toko</span>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-label">
            <span className="inventory-dot low" />
            Stok menipis
          </span>
          <strong>{menipis}</strong>
          <span className="inventory-stat-note">Sisa 5 unit atau kurang</span>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-label">
            <span className="inventory-dot empty" />
            Stok habis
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
                {produk.length ? (
                  produk.map((p) => {
                    const stok = Number(p.stok);
                    return (
                      <tr key={p.id}>
                        <td>
                          <span className="table-product-name">{p.nama}</span>
                        </td>
                        <td>{p.kategori || "Umum"}</td>
                        <td className="amount">{rupiah(p.harga)}</td>
                        <td>
                          {stok <= 0 ? (
                            <span className="badge badge-danger">Habis</span>
                          ) : stok <= 5 ? (
                            <span className="badge badge-warning">{stok} unit</span>
                          ) : (
                            <span className="badge badge-success">{stok} unit</span>
                          )}
                        </td>
                        <td>
                          <div className="table-actions">
                            <form action={tambahStok.bind(null, p.id)} className="stock-form">
                              <input
                                className="form-control"
                                type="number"
                                name="tambah"
                                defaultValue={1}
                                aria-label={`Jumlah stok yang ditambah untuk ${p.nama}`}
                              />
                              <button className="btn btn-secondary btn-sm">Tambah stok</button>
                            </form>
                            <TombolHapus aksi={hapusProduk.bind(null, p.id)} nama={p.nama} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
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
                )}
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
            <span className="add-mark" aria-hidden="true">
              ＋
            </span>
          </div>
          <form className="card-body" action={tambahProduk}>
            <div className="form-group mb-16">
              <label className="form-label" htmlFor="nama">
                Nama produk <span className="required">*</span>
              </label>
              <input className="form-control" id="nama" name="nama" placeholder="Contoh: Kopi susu" required />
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
                  defaultValue={0}
                  required
                />
              </div>
            </div>
            <p className="form-help form-footnote">Harga dan stok dapat diperbarui kapan saja.</p>
            <div className="form-actions">
              <button className="btn btn-primary btn-block">Simpan produk</button>
            </div>
          </form>
        </aside>
      </div>
    </>
  );
}
