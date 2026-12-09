import type { StatusBayar, StatusDapur } from "./types";

type StatusTransaksi = {
  status_bayar: StatusBayar;
  status_dapur: StatusDapur;
};

export function bisaBayar(t: StatusTransaksi): boolean {
  return t.status_bayar === "BELUM_BAYAR";
}

export function bisaBatal(t: StatusTransaksi): boolean {
  return t.status_bayar === "BELUM_BAYAR";
}

export function bisaSelesai(t: StatusTransaksi): boolean {
  return t.status_dapur === "DIPROSES" && t.status_bayar !== "DIBATALKAN";
}
