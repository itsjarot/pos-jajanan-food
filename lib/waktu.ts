const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function shiftToWib(date: Date): Date {
  return new Date(date.getTime() + WIB_OFFSET_MS);
}

export function awalHariWIB(offsetHari = 0): string {
  const date = shiftToWib(new Date());
  date.setUTCDate(date.getUTCDate() - offsetHari);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T00:00:00+07:00`;
}

export function awalBulanWIB(): string {
  const date = shiftToWib(new Date());
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-01T00:00:00+07:00`;
}

export function tanggalWIB(iso: string): string {
  const date = shiftToWib(new Date(iso));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}
