"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body>
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 24,
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <section style={{ maxWidth: 460 }}>
            <h1>data sedang tidak tersedia, coba lagi nanti</h1>
            <p>Tolong periksa kembali koneksi supabase</p>
            <button type="button" onClick={() => reset()}>
              Coba lagi
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
