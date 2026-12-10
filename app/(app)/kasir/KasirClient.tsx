"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  Kategori,
  StatusBayar,
  TransaksiAntrean,
  TransaksiMasuk,
} from "@/lib/pos/types";
import {
  hapusItem,
  pulihkanItem,
  tambahItem,
  totalKeranjang,
  ubahQty,
  type ItemKeranjang,
} from "@/lib/pos/keranjang";
import { Katalog } from "./Katalog";
import { Keranjang } from "./Keranjang";
import { Pembayaran, type PembayaranInput } from "./Pembayaran";
import { Struk } from "./Struk";
import { strukDariKeranjang, type StrukData } from "@/lib/pos/struk";
import { Antrean } from "./Antrean";
import { KonfirmasiDialog } from "./KonfirmasiDialog";

export function KasirClient({
  katalog,
  antrean,
  selesai,
}: {
  katalog: Kategori[];
  antrean: TransaksiAntrean[];
  selesai: TransaksiAntrean[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<ItemKeranjang[]>([]);
  const [struk, setStruk] = useState<StrukData | null>(null);
  const [kosongkan, setKosongkan] = useState(false);
  const [pesan, setPesan] = useState<{ id: number; teks: string } | null>(null);
  const [undo, setUndo] = useState<{
    items: ItemKeranjang[];
    nama: string;
  } | null>(null);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (!pesan) return;
    const timer = setTimeout(() => setPesan(null), 3000);
    return () => clearTimeout(timer);
  }, [pesan]);

  function handleHapus(key: string) {
    const dihapus = items.find((item) => item.key === key);
    if (!dihapus) return;
    setUndo((prev) => ({
      items: [...(prev?.items ?? []), dihapus],
      nama: dihapus.varianNama,
    }));
    setItems((prev) => hapusItem(prev, key));
  }

  function handleTambah(item: Omit<ItemKeranjang, "key">) {
    setItems((prev) => tambahItem(prev, { ...item, key: crypto.randomUUID() }));
    setPesan({
      id: Date.now(),
      teks: `${item.varianNama} ditambahkan ke pesanan.`,
    });
  }

  async function simpan(bayar: PembayaranInput): Promise<string | null> {
    setUndo(null);
    const payload: TransaksiMasuk = {
      ...bayar,
      items: items.map((item) => ({
        varian_id: item.varianId,
        qty: item.qty,
        ...(item.catatan ? { catatan: item.catatan } : {}),
        toppings: item.topping.map((topping) => topping.id),
      })),
    };

    let res: Response;
    try {
      res = await fetch("/api/transaksi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      return "Tidak dapat menghubungi server. Coba lagi.";
    }

    let data: unknown;
    try {
      data = await res.json();
    } catch {
      return "Respons server tidak valid.";
    }

    if (!res.ok) {
      const pesan =
        typeof data === "object" && data !== null && "error" in data
          ? String((data as { error: unknown }).error)
          : "Transaksi gagal disimpan.";
      return pesan;
    }

    const hasil = data as {
      nomor_antrean: number;
      total: number;
      status_bayar: StatusBayar;
      kembalian: number | null;
      paid_at: string | null;
    };

    setStruk(
      strukDariKeranjang({
        nomorAntrean: hasil.nomor_antrean,
        total: hasil.total,
        items,
        sumber: bayar.sumber,
        namaPemesan: bayar.nama_pemesan ?? null,
        statusBayar: hasil.status_bayar,
        metode: bayar.metode ?? null,
        diterima: bayar.diterima ?? null,
        kembalian: hasil.kembalian ?? null,
        lunasPada: hasil.paid_at ?? null,
        waktu: new Date().toISOString(),
      }),
    );
    setItems([]);
    router.refresh();
    return null;
  }

  const total = totalKeranjang(items);

  return (
    <>
      {struk ? (
        <Struk
          transaksi={struk}
          judul="Transaksi tersimpan"
          onTutup={() => setStruk(null)}
        />
      ) : null}

      {kosongkan ? (
        <KonfirmasiDialog
          judul="Kosongkan keranjang?"
          deskripsi="Semua item di keranjang akan dihapus."
          labelKonfirmasi="Ya, kosongkan"
          bahaya
          onKonfirmasi={() => {
            setItems([]);
            setUndo(null);
            return null;
          }}
          onTutup={() => setKosongkan(false)}
        />
      ) : null}

      {undo ? (
        <div className="toast-undo" role="status" aria-live="polite">
          <span>
            {undo.items.length > 1
              ? `${undo.items.length} item dihapus.`
              : `${undo.nama} dihapus.`}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => {
              setItems((prev) => pulihkanItem(prev, undo.items));
              setUndo(null);
            }}
          >
            Urungkan
          </button>
        </div>
      ) : null}

      {!undo && pesan ? (
        <div className="toast-undo toast-info" role="status" aria-live="polite">
          <span>{pesan.teks}</span>
        </div>
      ) : null}

      <div className="cashier-layout">
        <Katalog katalog={katalog} onTambah={handleTambah} />
        <div className="kasir-side">
          <Keranjang
            items={items}
            total={total}
            onUbahQty={(key, qty) => setItems((prev) => ubahQty(prev, key, qty))}
            onHapus={handleHapus}
            onKosongkan={() => setKosongkan(true)}
          />
          <Pembayaran
            total={total}
            disabled={items.length === 0}
            onSimpan={simpan}
          />
        </div>
      </div>

      <Antrean antrean={antrean} selesai={selesai} />
    </>
  );
}
