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
  ubahItem,
  ubahQty,
  type ItemKeranjang,
  type PerubahanItem,
} from "@/lib/pos/keranjang";
import { rupiah } from "@/lib/format";
import { Katalog } from "./Katalog";
import { Keranjang } from "./Keranjang";
import { Pembayaran, type PembayaranInput } from "./Pembayaran";
import { Struk } from "./Struk";
import { strukDariKeranjang, type StrukData } from "@/lib/pos/struk";
import { Antrean } from "./Antrean";
import { KonfirmasiDialog } from "./KonfirmasiDialog";
import { UbahItemDialog } from "./UbahItemDialog";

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
  const [ubah, setUbah] = useState<ItemKeranjang | null>(null);
  const [kosongkan, setKosongkan] = useState(false);
  const [pesan, setPesan] = useState<{ id: number; teks: string } | null>(null);
  const [undo, setUndo] = useState<{
    items: ItemKeranjang[];
    nama: string;
  } | null>(null);
  const [jedaUndo, setJedaUndo] = useState(false);

  useEffect(() => {
    if (!undo || jedaUndo) return;
    const timer = setTimeout(() => setUndo(null), 15000);
    return () => clearTimeout(timer);
  }, [undo, jedaUndo]);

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
    setJedaUndo(false);
    setItems((prev) => hapusItem(prev, key));
  }

  function handleTambah(item: Omit<ItemKeranjang, "key">) {
    setItems((prev) => tambahItem(prev, { ...item, key: crypto.randomUUID() }));
    setPesan({
      id: Date.now(),
      teks: `${item.varianNama} ditambahkan ke pesanan.`,
    });
  }

  function handleUbah(key: string, perubahan: PerubahanItem) {
    setItems((prev) => ubahItem(prev, key, perubahan));
  }

  function kePembayaran() {
    const kurangiGerak = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document.getElementById("pembayaran")?.scrollIntoView({
      behavior: kurangiGerak ? "auto" : "smooth",
      block: "start",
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
  const jumlahItem = items.reduce((jumlah, item) => jumlah + item.qty, 0);
  const toppingUbah = ubah
    ? (katalog.find((kategori) =>
        kategori.varian.some((varian) => varian.id === ubah.varianId),
      )?.topping ?? [])
    : [];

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
        <div
          className="toast-undo"
          role="status"
          aria-live="polite"
          onMouseEnter={() => setJedaUndo(true)}
          onMouseLeave={() => setJedaUndo(false)}
          onFocus={() => setJedaUndo(true)}
          onBlur={() => setJedaUndo(false)}
        >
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

      {ubah ? (
        <UbahItemDialog
          item={ubah}
          pilihanTopping={toppingUbah}
          onSimpan={handleUbah}
          onTutup={() => setUbah(null)}
        />
      ) : null}

      <div className="cashier-layout">
        <Katalog katalog={katalog} onTambah={handleTambah} />
        <div className="kasir-side">
          <Keranjang
            items={items}
            total={total}
            onUbahQty={(key, qty) => setItems((prev) => ubahQty(prev, key, qty))}
            onUbah={setUbah}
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

      {items.length > 0 ? (
        <div className="kasir-bar">
          <div>
            <span className="kasir-bar-label">{jumlahItem} item</span>
            <strong>{rupiah(total)}</strong>
          </div>
          <button type="button" className="btn btn-primary" onClick={kePembayaran}>
            Lanjut bayar
          </button>
        </div>
      ) : null}

      <Antrean antrean={antrean} selesai={selesai} />
    </>
  );
}
