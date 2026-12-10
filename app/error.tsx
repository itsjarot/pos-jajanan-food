"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="login-page">
      <section className="card login-card login-card-error">
        <h1>Data tidak tersedia</h1>
        <p className="page-description">
          Koneksi ke database sedang bermasalah. Coba lagi beberapa saat.
        </p>
        <button className="btn btn-primary" type="button" onClick={() => reset()}>
          Coba lagi
        </button>
      </section>
    </main>
  );
}
