const KELIPATAN = [5000, 10000, 20000, 50000, 100000] as const;

/**
 * Tiga nominal pembulatan di atas total, untuk mempercepat input uang tunai.
 * Contoh: 12.000 -> [15.000, 20.000, 50.000].
 */
export function saranUang(total: number): number[] {
  if (!Number.isFinite(total) || total <= 0) return [];

  const kandidat = new Set<number>();
  for (const kelipatan of KELIPATAN) {
    kandidat.add(Math.ceil((total + 1) / kelipatan) * kelipatan);
    if (kandidat.size >= 3) break;
  }

  return [...kandidat].sort((a, b) => a - b);
}
