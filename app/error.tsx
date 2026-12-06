"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
      <section className="card" style={{ maxWidth: 460, padding: 24 }}>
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
