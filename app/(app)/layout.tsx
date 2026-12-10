import type { ReactNode } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { logout } from "@/app/login/actions";
import { getSession } from "@/lib/guard";
import { Nav } from "./Nav";
import { PageLabel } from "./PageLabel";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <>
      <a className="skip-link" href="#konten">
        Langsung ke konten
      </a>
      <aside className="sidebar">
        <div className="brand">
          <Image
            src="/gambar/img_53d30c2fd45c.jpg"
            className="brand-mark"
            alt=""
            width={40}
            height={40}
            priority
            style={{ width: 40, height: 40, objectFit: "contain" }}
          />
          <span>Jajanan Fooddd</span>
        </div>
        <p className="brand-description">Ruang kecil untuk menjaga toko tetap rapi.</p>
        <div className="nav-label">Ruang kerja</div>
        <Nav role={session.role} />
        <div className="sidebar-foot">
          <strong>RUANG KERJA TOKO</strong>
          Data operasional tersimpan di Supabase.
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <span className="topbar-kicker">
              JAJANAN FOODDD <span className="crumb-divider">/</span> SISTEM TOKO
            </span>
            <PageLabel />
          </div>
          <div className="topbar-right">
            <span className="connection-pill is-live">SUPABASE TERHUBUNG</span>
            <div className="store-user">
              <Image
                src="/gambar/img_ef7dc544abab.jpg"
                className="user-avatar"
                alt=""
                width={32}
                height={32}
                style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }}
              />
              <span>{session.role === "admin" ? "Admin" : "Kasir"}</span>
            </div>
            <form action={logout}>
              <button className="btn btn-ghost btn-sm" type="submit">
                Keluar
              </button>
            </form>
          </div>
        </header>
        <main id="konten" tabIndex={-1} className="content">
          {children}
        </main>
      </div>
    </>
  );
}
