import { requireRole } from "@/lib/guard";

export default async function KasirPage() {
  const session = await requireRole(["admin", "kasir"]);
  return (
    <main style={{ padding: 24 }}>
      <h1>Kasir</h1>
      <p>Masuk sebagai {session.role}.</p>
    </main>
  );
}
