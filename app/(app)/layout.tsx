import { requireSesi } from "@/lib/sesi";
import { SidebarNav, TopbarPage } from "./nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSesi();

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <img
            src="/gambar/img_53d30c2fd45c.jpg"
            className="brand-mark"
            alt="Logo"
            style={{ width: 40, height: 40, objectFit: "contain" }}
          />
          <span>Kedai Senja</span>
        </div>
        <p className="brand-description">Ruang kecil untuk menjaga toko tetap rapi.</p>
        <div className="nav-label">Ruang kerja</div>
        <SidebarNav />
        <div className="sidebar-foot">
          <strong>RUANG KERJA TOKO</strong>Data operasional tersimpan di Supabase.
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <span className="topbar-kicker">
              KEDAI SENJA <span className="crumb-divider">/</span> SISTEM TOKO
            </span>
            <TopbarPage />
          </div>
          <div className="topbar-right">
            <span className="connection-pill is-live">SUPABASE TERHUBUNG</span>
            <div className="store-user">
              <img
                src="/gambar/img_ef7dc544abab.jpg"
                className="user-avatar"
                alt="Akun"
                style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }}
              />
              <span>Toko utama</span>
            </div>
            <form action="/api/logout" method="post">
              <button type="submit" className="btn btn-ghost btn-sm">
                Keluar
              </button>
            </form>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </>
  );
}
