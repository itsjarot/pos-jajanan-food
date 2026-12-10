"use client";

import { useId } from "react";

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

export function PilihanGrup<T extends string>({
  label,
  nilai,
  opsi,
  onPilih,
  rapat = false,
}: Props<T>) {
  const id = useId();

  return (
    <div className={`form-group${rapat ? " mt-0" : ""}`}>
      <span className="form-label" id={id}>
        {label}
      </span>
      <div className="pilihan-grup" role="radiogroup" aria-labelledby={id}>
        {opsi.map((item) => (
          <button
            key={item.nilai}
            type="button"
            role="radio"
            aria-checked={nilai === item.nilai}
            className="btn btn-sm pilihan"
            onClick={() => onPilih(item.nilai)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
