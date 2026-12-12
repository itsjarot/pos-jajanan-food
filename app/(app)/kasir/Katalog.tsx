"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { rupiah } from "@/lib/format";
import { gambarProduk } from "@/lib/pos/gambar";
import type { ItemKeranjang } from "@/lib/pos/keranjang";
import type { Kategori, Varian } from "@/lib/pos/types";

type Props = {
  katalog: Kategori[];
  onTambah: (item: Omit<ItemKeranjang, "key">) => void;
};

export function Katalog({ katalog, onTambah }: Props) {
  const [kategoriId, setKategoriId] = useState(katalog[0]?.id ?? "");
  const refsKategori = useRef<(HTMLButtonElement | null)[]>([]);

  const kategori = katalog.find((item) => item.id === kategoriId) ?? katalog[0];

  function pindahKategori(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const tombol = [
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
      "Home",
      "End",
    ];
    if (!tombol.includes(event.key)) return;
    event.preventDefault();

    let tujuan = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      tujuan = (index + 1) % katalog.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      tujuan = (index - 1 + katalog.length) % katalog.length;
    } else if (event.key === "Home") {
      tujuan = 0;
    } else if (event.key === "End") {
      tujuan = katalog.length - 1;
    }

    setKategoriId(katalog[tujuan].id);
    refsKategori.current[tujuan]?.focus();
  }

  function tambahVarian(kategoriAktif: Kategori, varian: Varian) {
    onTambah({
      varianId: varian.id,
      kategoriNama: kategoriAktif.nama,
      varianNama: varian.nama,
      hargaVarian: varian.harga,
      topping: [],
      qty: 1,
      catatan: "",
    });
  }

  if (!katalog.length) {
    return (
      <section className="card empty-state">
        <p>Katalog belum tersedia. Hubungi admin toko.</p>
      </section>
    );
  }

  return (
    <section>
      <div className="toolbar product-toolbar">
        <div className="pilihan-grup" role="radiogroup" aria-label="Kategori">
          {katalog.map((item, index) => (
            <button
              key={item.id}
              ref={(el) => {
                refsKategori.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={item.id === kategori?.id}
              tabIndex={item.id === kategori?.id ? 0 : -1}
              className="btn btn-sm pilihan"
              onClick={() => setKategoriId(item.id)}
              onKeyDown={(event) => pindahKategori(event, index)}
            >
              {item.nama}
            </button>
          ))}
        </div>
        <span className="results-count">
          {kategori?.varian.length ?? 0} varian
        </span>
      </div>

      <div className="product-grid">
        {kategori?.varian.map((item) => {
          const foto = kategori ? gambarProduk(kategori.nama, item.nama) : null;

          return (
            <button
              key={item.id}
              type="button"
              className="product-card"
              onClick={() => kategori && tambahVarian(kategori, item)}
            >
              {foto ? (
                <span className="product-photo">
                  <Image
                    src={foto}
                    alt=""
                    width={512}
                    height={384}
                    sizes="(max-width: 620px) 45vw, (max-width: 1279px) 30vw, 180px"
                  />
                </span>
              ) : (
                <span
                  className="product-photo product-photo-kosong"
                  aria-hidden="true"
                >
                  Gambar menyusul
                </span>
              )}
              <span className="product-info">
                <span className="product-name">{item.nama}</span>
                <span className="product-price">{rupiah(item.harga)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
