/** Indonesia Barat tidak memakai DST, jadi offset tetap aman. */
export const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;

function geserKeWib(d: Date): Date {
  return new Date(d.getTime() + OFFSET_WIB_MS);
}

function dua(n: number): string {
  return String(n).padStart(2, "0");
}

export function awalHari(now: Date, offsetHari = 0): Date {
  const wib = geserKeWib(now);
  const tengahMalamWib = Date.UTC(
    wib.getUTCFullYear(),
    wib.getUTCMonth(),
    wib.getUTCDate() - offsetHari,
  );
  return new Date(tengahMalamWib - OFFSET_WIB_MS);
}

export function awalBulan(now: Date): Date {
  const wib = geserKeWib(now);
  return new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), 1) - OFFSET_WIB_MS);
}

export function keIsoWib(d: Date): string {
  const wib = geserKeWib(d);
  return (
    `${wib.getUTCFullYear()}-${dua(wib.getUTCMonth() + 1)}-${dua(wib.getUTCDate())}` +
    `T${dua(wib.getUTCHours())}:${dua(wib.getUTCMinutes())}:${dua(wib.getUTCSeconds())}+07:00`
  );
}

export function tanggalWib(d: Date): string {
  const wib = geserKeWib(d);
  return `${wib.getUTCFullYear()}-${dua(wib.getUTCMonth() + 1)}-${dua(wib.getUTCDate())}`;
}
