"use client";

import { useEffect, useRef } from "react";

const FOKUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useDialog<T extends HTMLElement = HTMLDivElement>(
  onTutup: () => void,
  terkunci = false,
) {
  const ref = useRef<T>(null);
  const tutupRef = useRef(onTutup);
  const kunciRef = useRef(terkunci);
  tutupRef.current = onTutup;
  kunciRef.current = terkunci;

  useEffect(() => {
    const sebelumnya =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const simpul = ref.current;
    if (!simpul) return;
    const el: T = simpul;

    const daftar = () =>
      Array.from(el.querySelectorAll<HTMLElement>(FOKUSABLE)).filter(
        (el) => el.offsetParent !== null,
      );

    const awal = el.matches("[data-autofocus]")
      ? el
      : (el.querySelector<HTMLElement>("[data-autofocus]") ?? daftar()[0]);
    awal?.focus();

    function tarikFokus(event: FocusEvent) {
      if (el.contains(event.target as Node)) return;
      (daftar()[0] ?? el).focus();
    }

    function tombol(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (kunciRef.current) return;
        event.preventDefault();
        tutupRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const fokus = daftar();
      const aktif = document.activeElement;
      if (!fokus.length) {
        event.preventDefault();
        el.focus();
        return;
      }
      const pertama = fokus[0];
      const terakhir = fokus[fokus.length - 1];

      if (event.shiftKey) {
        if (aktif === pertama || aktif === el) {
          event.preventDefault();
          terakhir.focus();
        }
      } else if (aktif === terakhir || !el.contains(aktif)) {
        event.preventDefault();
        pertama.focus();
      }
    }

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", tombol);
    document.addEventListener("focusin", tarikFokus);

    return () => {
      document.removeEventListener("keydown", tombol);
      document.removeEventListener("focusin", tarikFokus);
      document.body.style.overflow = overflow;
      if (sebelumnya?.isConnected && !sebelumnya.matches(":disabled")) {
        sebelumnya.focus();
      } else {
        document.querySelector<HTMLElement>("main")?.focus();
      }
    };
  }, []);

  return ref;
}
