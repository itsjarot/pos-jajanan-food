import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/guard";
import { login } from "./actions";

export const metadata: Metadata = {
  title: "Masuk · Jajanan Fooddd",
  alternates: { canonical: "/login" },
};

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/" : "/kasir");

  const params = await searchParams;
  const error = params.error;
  const next = params.next ?? "";

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "var(--paper, #f6f1ea)",
      }}
    >
      <section
        className="card"
        style={{ width: "100%", maxWidth: 400, padding: 24 }}
      >
        <div className="brand" style={{ marginBottom: 12 }}>
          <Image
            src="/gambar/img_53d30c2fd45c.jpg"
            alt=""
            className="brand-mark"
            width={40}
            height={40}
            priority
            style={{ width: 40, height: 40, objectFit: "contain" }}
          />
          <span>Jajanan Fooddd</span>
        </div>

        <h1 className="login-title">Masuk ke ruang kerja</h1>
        <p className="page-description mb-16">Gunakan akun admin atau kasir.</p>

        {error ? (
          <div className="alert alert-error mb-16" role="alert">
            {error === "config"
              ? "Konfigurasi login belum lengkap. Hubungi pemilik toko."
              : "Username atau password salah."}
          </div>
        ) : null}

        <form action={login}>
          <input type="hidden" name="next" value={next} />
          <div className="form-group mb-16">
            <label className="form-label" htmlFor="username">
              Username
            </label>
            <input
              className="form-control"
              id="username"
              name="username"
              autoComplete="username"
              required
            />
          </div>
          <div className="form-group mb-16">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              className="form-control"
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <button className="btn btn-primary btn-block">Masuk</button>
        </form>
      </section>
    </main>
  );
}
