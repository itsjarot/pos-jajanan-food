"use client";

import { useEffect, useRef } from "react";

const FOKUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useDialog<T extends HTMLElement = HTMLDivElement>(
  onTutup: () => void,
) {
  const ref = useRef<T>(null);
  const tutupRef = useRef(onTutup);
  tutupRef.current = onTutup;

  useEffect(() => {
    const sebelumnya =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const simpul = ref.current;
    if (!simpul) return;

    const daftar = () =>
      Array.from(simpul.querySelectorAll<HTMLElement>(FOKUSABLE)).filter(
        (el) => el.offsetParent !== null,
      );

    const awal = simpul.matches("[data-autofocus]")
      ? simpul
      : (simpul.querySelector<HTMLElement>("[data-autofocus]") ?? daftar()[0]);
    awal?.focus();

    function tombol(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        tutupRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const fokus = daftar();
      if (!fokus.length) return;
      const pertama = fokus[0];
      const terakhir = fokus[fokus.length - 1];

      if (event.shiftKey && document.activeElement === pertama) {
        event.preventDefault();
        terakhir.focus();
      } else if (!event.shiftKey && document.activeElement === terakhir) {
        event.preventDefault();
        pertama.focus();
      }
    }

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", tombol);

    return () => {
      document.removeEventListener("keydown", tombol);
      document.body.style.overflow = overflow;
      sebelumnya?.focus();
    };
  }, []);

  return ref;
}
