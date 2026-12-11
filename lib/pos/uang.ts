/**
 * Tiga pecahan uang di atas total, mengikuti pecahan rupiah (pola 1-2-5):
 * 1.000, 2.000, 5.000, 10.000, 20.000, 50.000, 100.000, 200.000, dst.
 * Contoh: 12.000 -> [20.000, 50.000, 100.000].
 */
export function saranUang(total: number): number[] {
  if (!Number.isFinite(total) || total <= 0) return [];

  const hasil: number[] = [];
  let pangkat = 1000;

  while (hasil.length < 3) {
    for (const faktor of [1, 2, 5]) {
      const nilai = faktor * pangkat;
      if (nilai > total) hasil.push(nilai);
      if (hasil.length === 3) break;
    }
    if (pangkat > Number.MAX_SAFE_INTEGER / 10) break;
    pangkat *= 10;
  }

  return hasil;
}
