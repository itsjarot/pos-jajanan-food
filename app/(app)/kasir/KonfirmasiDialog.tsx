"use client";

import { useId, useState } from "react";
import { useDialog } from "@/lib/useDialog";

type Props = {
  judul: string;
  deskripsi?: string;
  labelKonfirmasi: string;
  bahaya?: boolean;
  butuhAlasan?: boolean;
  labelAlasan?: string;
  onKonfirmasi: (alasan?: string) => Promise<string | null> | string | null;
  onTutup: () => void;
};

export function KonfirmasiDialog({
  judul,
  deskripsi,
  labelKonfirmasi,
  bahaya = false,
  butuhAlasan = false,
  labelAlasan = "Alasan (opsional)",
  onKonfirmasi,
  onTutup,
}: Props) {
  const [alasan, setAlasan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const ref = useDialog<HTMLDivElement>(onTutup, loading);
  const id = useId();

  async function kirim() {
    setLoading(true);
    setError(null);
    try {
      const pesan = await onKonfirmasi(butuhAlasan ? alasan.trim() : undefined);
      if (pesan) {
        setError(pesan);
      } else {
        onTutup();
      }
    } catch {
      setError("Aksi gagal diproses. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="modal-lapisan"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) event.preventDefault();
      }}
    >
      <div
        ref={ref}
        className="card modal-kartu"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        aria-describedby={deskripsi ? `${id}-deskripsi` : undefined}
      >
        <div className="card-header">
          <h2 id={id}>{judul}</h2>
        </div>
        <div className="card-body">
          {deskripsi ? (
            <p className="page-description" id={`${id}-deskripsi`}>
              {deskripsi}
            </p>
          ) : null}

          {butuhAlasan ? (
            <div className="form-group">
              <label className="form-label" htmlFor={`${id}-alasan`}>
                {labelAlasan}
              </label>
              <textarea
                id={`${id}-alasan`}
                className="form-control"
                rows={3}
                maxLength={250}
                value={alasan}
                onChange={(event) => setAlasan(event.target.value)}
                data-autofocus
              />
            </div>
          ) : null}

          {error ? (
            <div className="alert alert-error mb-16" role="alert">
              {error}
            </div>
          ) : null}

          <div className="modal-aksi">
            <button
              type="button"
              className={bahaya ? "btn btn-danger" : "btn btn-primary"}
              onClick={kirim}
              disabled={loading}
            >
              {loading ? "Memproses…" : labelKonfirmasi}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onTutup}
              disabled={loading}
              data-autofocus={butuhAlasan ? undefined : true}
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
