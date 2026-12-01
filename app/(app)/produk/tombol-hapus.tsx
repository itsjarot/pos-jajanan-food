"use client";

export function TombolHapus({ aksi, nama }: { aksi: () => Promise<void>; nama: string }) {
  return (
    <form
      action={aksi}
      onSubmit={(e) => {
        if (!confirm(`Hapus ${nama}?`)) e.preventDefault();
      }}
    >
      <button className="btn btn-danger btn-sm">Hapus</button>
    </form>
  );
}
