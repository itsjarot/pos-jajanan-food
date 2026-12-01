"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSesi } from "@/lib/sesi";
import { db } from "@/lib/supabase";
import { parseProduk, parseTambahStok } from "./validasi";

function keProduk(pesan: string, jenis: "success" | "error"): never {
  redirect(`/produk?jenis=${jenis}&pesan=${encodeURIComponent(pesan)}`);
}

export async function tambahProduk(formData: FormData): Promise<void> {
  await requireSesi();

  const hasil = parseProduk(formData);
  if (!hasil.ok) keProduk(hasil.error, "error");

  const { error } = await db().from("produk").insert(hasil.nilai);
  if (error) keProduk(`Gagal menambah produk: ${error.message}`, "error");

  revalidatePath("/produk");
  keProduk("Produk ditambahkan.", "success");
}

export async function tambahStok(id: string, formData: FormData): Promise<void> {
  await requireSesi();

  const hasil = parseTambahStok(formData);
  if (!hasil.ok) keProduk(hasil.error, "error");

  const sekarang = await db().from("produk").select("stok").eq("id", id).single();
  if (sekarang.error || !sekarang.data) {
    keProduk(`Gagal memperbarui stok: ${sekarang.error?.message ?? "produk tidak ditemukan"}`, "error");
  }

  const { error } = await db()
    .from("produk")
    .update({ stok: Number(sekarang.data.stok) + hasil.nilai })
    .eq("id", id);
  if (error) keProduk(`Gagal memperbarui stok: ${error.message}`, "error");

  revalidatePath("/produk");
  keProduk("Stok diperbarui.", "success");
}

export async function hapusProduk(id: string): Promise<void> {
  await requireSesi();

  const { error } = await db().from("produk").delete().eq("id", id);
  if (error) keProduk(`Gagal menghapus produk: ${error.message}`, "error");

  revalidatePath("/produk");
  keProduk("Produk dihapus. Riwayat transaksi tetap tersimpan.", "success");
}
