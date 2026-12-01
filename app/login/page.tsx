export const metadata = { title: "Masuk · Kasir Toko" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="auth-page">
      <section className="card auth-card">
        <span className="eyebrow">KASIR TOKO</span>
        <h1>Masuk</h1>
        <p className="page-description">Masukkan password toko untuk membuka kasir.</p>

        {error ? (
          <div className="alert alert-error mt-16" role="alert">
            Password salah. Coba lagi.
          </div>
        ) : null}

        <form action="/api/login" method="post" className="mt-16">
          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="form-control"
              autoComplete="current-password"
              required
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block mt-16">
            Masuk
          </button>
        </form>
      </section>
    </main>
  );
}
