const PEMISAH_RIBU = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/** Angka tanpa awalan, mis. 50000 -> "50.000". Dipakai untuk isian uang. */
export function angka(value: number | string | null | undefined): string {
  return PEMISAH_RIBU.format(Math.trunc(Number(value ?? 0)));
}

export function rupiah(value: number | string | null | undefined): string {
  return "Rp " + angka(value);
}

const FORMAT_WAKTU = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Makassar",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const FORMAT_JAM = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Makassar",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatTanggalWITA(iso: string): string {
  const parts = FORMAT_WAKTU.formatToParts(new Date(iso));
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("day")}/${get("month")}/${get("year")} ${get("hour")}:${get("minute")}`;
}

export function formatJamWITA(iso: string): string {
  return FORMAT_JAM.format(new Date(iso));
}
