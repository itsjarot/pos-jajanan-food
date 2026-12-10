const WITA_OFFSET_MS = 8 * 60 * 60 * 1000;

function pad(value: string | number): string {
  return String(value).padStart(2, "0");
}

function shiftToWita(date: Date): Date {
  return new Date(date.getTime() + WITA_OFFSET_MS);
}

export function awalHariWITA(offsetHari = 0): string {
  const date = shiftToWita(new Date());
  date.setUTCDate(date.getUTCDate() - offsetHari);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T00:00:00+08:00`;
}

export function awalBulanWITA(): string {
  const date = shiftToWita(new Date());
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-01T00:00:00+08:00`;
}

export function tanggalWITA(iso: string): string {
  const date = shiftToWita(new Date(iso));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}
