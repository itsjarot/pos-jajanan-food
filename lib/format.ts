export const ZONA_WIB = "Asia/Jakarta";

/** Nilai numeric Supabase datang sebagai string; selalu konversi sebelum dihitung. */
export function angka(n: number | string | null | undefined): number {
  const nilai = Number(n ?? 0);
  return Number.isFinite(nilai) ? nilai : 0;
}

export function rupiah(n: number | string | null | undefined): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(angka(n)));
}

const POLA_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;

export function tgl(iso: string): string {
  const dinormalkan = POLA_OFFSET.test(iso) ? iso : iso + "Z";
  const d = new Date(dinormalkan);
  if (Number.isNaN(d.getTime())) return "-";

  const bagian = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_WIB,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const ambil = (jenis: string) => bagian.find((b) => b.type === jenis)?.value ?? "00";

  return `${ambil("day")}/${ambil("month")}/${ambil("year")} ${ambil("hour")}:${ambil("minute")}`;
}
