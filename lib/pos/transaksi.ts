import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import type { Role } from "@/lib/types";
import type { HasilTransaksi, MetodeBayar, TransaksiMasuk } from "./types";

export type RpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 400 | 500; message: string };

type Db = Pick<SupabaseClient, "rpc">;

function mapError(error: { code?: string; message?: string } | null | undefined): {
  status: 400 | 500;
  message: string;
} {
  if (error?.code === "P0001" && error.message) {
    return { status: 400, message: error.message };
  }
  return { status: 500, message: "Aksi gagal diproses. Coba lagi." };
}

export async function buatTransaksi(
  input: TransaksiMasuk,
  oleh: Role,
  db: Db = getSupabase(),
): Promise<RpcResult<HasilTransaksi>> {
  const { data, error } = await db.rpc("buat_transaksi", {
    p_items: input.items,
    p_sumber: input.sumber,
    p_nama_pemesan: input.nama_pemesan ?? null,
    p_status_bayar: input.status_bayar,
    p_metode: input.metode ?? null,
    p_diterima: input.diterima ?? null,
    p_created_by: oleh,
  });

  if (error) return { ok: false, ...mapError(error) };

  return { ok: true, data: data as HasilTransaksi };
}

export async function bayarTransaksi(
  id: string,
  metode: MetodeBayar,
  diterima: number | undefined,
  db: Db = getSupabase(),
): Promise<RpcResult<{ kembalian: number | null }>> {
  const { data, error } = await db.rpc("bayar_transaksi", {
    p_id: id,
    p_metode: metode,
    p_diterima: diterima ?? null,
  });

  if (error) return { ok: false, ...mapError(error) };

  const hasil = data as { kembalian?: number | null } | null;
  return { ok: true, data: { kembalian: hasil?.kembalian ?? null } };
}

export async function batalkanTransaksi(
  id: string,
  alasan: string,
  db: Db = getSupabase(),
): Promise<RpcResult<null>> {
  const { error } = await db.rpc("batalkan_transaksi", {
    p_id: id,
    p_alasan: alasan,
  });

  if (error) return { ok: false, ...mapError(error) };

  return { ok: true, data: null };
}

export async function selesaikanTransaksi(
  id: string,
  db: Db = getSupabase(),
): Promise<RpcResult<null>> {
  const { error } = await db.rpc("selesaikan_transaksi", { p_id: id });

  if (error) return { ok: false, ...mapError(error) };

  return { ok: true, data: null };
}
