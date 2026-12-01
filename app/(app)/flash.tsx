export function Flash({ pesan, jenis }: { pesan?: string; jenis?: string }) {
  if (!pesan) return null;
  const kelas = jenis === "error" ? "alert-error" : "alert-success";
  return (
    <div className={`alert ${kelas} mb-16`} role="status">
      {pesan}
    </div>
  );
}
