"use client";

import { useId, useRef, type KeyboardEvent } from "react";

type Opsi<T extends string> = {
  nilai: T;
  label: string;
};

type Props<T extends string> = {
  label: string;
  nilai: T;
  opsi: Opsi<T>[];
  onPilih: (nilai: T) => void;
  rapat?: boolean;
};

const TOMBOL_NAVIGASI = [
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "ArrowUp",
  "Home",
  "End",
];

export function PilihanGrup<T extends string>({
  label,
  nilai,
  opsi,
  onPilih,
  rapat = false,
}: Props<T>) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function pindah(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!TOMBOL_NAVIGASI.includes(event.key)) return;
    event.preventDefault();

    let tujuan = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      tujuan = (index + 1) % opsi.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      tujuan = (index - 1 + opsi.length) % opsi.length;
    } else if (event.key === "Home") {
      tujuan = 0;
    } else if (event.key === "End") {
      tujuan = opsi.length - 1;
    }

    onPilih(opsi[tujuan].nilai);
    refs.current[tujuan]?.focus();
  }

  return (
    <div className={`form-group${rapat ? " mt-0" : ""}`}>
      <span className="form-label" id={id}>
        {label}
      </span>
      <div className="pilihan-grup" role="radiogroup" aria-labelledby={id}>
        {opsi.map((item, index) => (
          <button
            key={item.nilai}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={nilai === item.nilai}
            tabIndex={nilai === item.nilai ? 0 : -1}
            className="btn btn-sm pilihan"
            onClick={() => onPilih(item.nilai)}
            onKeyDown={(event) => pindah(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
