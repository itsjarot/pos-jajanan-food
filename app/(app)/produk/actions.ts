"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/guard";
import { getSupabase } from "@/lib/supabase";
import { tambahStokAman, type StokStore } from "@/lib/stok";

type Jenis = "success" | "error";

function flash(pesan: string, jenis: Jenis): never {
  revalidatePath("/produk");
  redirect(`/produk?pesan=${encodeURIComponent(pesan)}&jenis=${jenis}`);
}

function angka(value: FormDataEntryValue | null): number {
  if (typeof value !== "string" || value.trim() === "") return Number.NaN;
  return Number(value);
}

export async function tambahProduk(formData: FormData): Promise<void> {
  await requireRole(["admin"]);

  const nama = String(formData.get("nama") ?? "").trim();
  const kategori = String(formData.get("kategori") ?? "").trim();
  const harga = angka(formData.get("harga"));
  const stok = angka(formData.get("stok"));

  if (
    !nama ||
    !Number.isInteger(harga) ||
    harga < 0 ||
    !Number.isInteger(stok) ||
    stok < 0
  ) {
    flash("Periksa kembali data produk.", "error");
  }

  const { error } = await getSupabase().from("produk").insert({
    nama,
    kategori: kategori || null,
    harga,
    stok,
  });

  if (error) {
    console.error(error);
    flash("Gagal menambah produk.", "error");
  }

  flash("Produk ditambahkan.", "success");
}

export async function tambahStok(id: string, formData: FormData): Promise<void> {
  await requireRole(["admin"]);

  const tambah = angka(formData.get("tambah"));
  if (!Number.isInteger(tambah) || tambah <= 0) {
    flash("Jumlah stok tidak valid.", "error");
  }

  const supabase = getSupabase();
  const store: StokStore = {
    ambil: async (pid) => {
      const { data, error } = await supabase
        .from("produk")
        .select("stok")
        .eq("id", pid)
        .single();
      if (error || !data) return null;
      return Number(data.stok);
    },
    update: async (pid, lama, baru) => {
      const { data, error } = await supabase
        .from("produk")
        .update({ stok: baru })
        .eq("id", pid)
        .eq("stok", lama)
        .select("id");
      if (error) throw error;
      return Array.isArray(data) && data.length > 0;
    },
  };

  try {
    const hasil = await tambahStokAman(store, id, tambah);
    if (!hasil.ok) {
      if (hasil.alasan === "tidak_ditemukan") {
        flash("Produk tidak ditemukan.", "error");
      }
      flash("Stok berubah bersamaan dengan transaksi lain. Coba lagi.", "error");
    }
  } catch (error) {
    console.error(error);
    flash("Gagal memperbarui stok.", "error");
  }

  flash("Stok diperbarui.", "success");
}

export async function hapusProduk(id: string): Promise<void> {
  await requireRole(["admin"]);

  const { error } = await getSupabase().from("produk").delete().eq("id", id);

  if (error) {
    console.error(error);
    flash("Gagal menghapus produk.", "error");
  }

  flash("Produk dihapus. Riwayat transaksi tetap tersimpan.", "success");
}
