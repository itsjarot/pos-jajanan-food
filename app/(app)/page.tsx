import { requireRole } from "@/lib/guard";

export default async function HomePage() {
  const session = await requireRole(["admin"]);
  return (
    <main style={{ padding: 24 }}>
      <h1>Dashboard</h1>
      <p>Masuk sebagai {session.role}.</p>
    </main>
  );
}
