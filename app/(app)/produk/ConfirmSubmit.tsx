"use client";

import type { ReactNode } from "react";

type ConfirmSubmitProps = {
  message: string;
  className?: string;
  children: ReactNode;
};

export function ConfirmSubmit({ message, className, children }: ConfirmSubmitProps) {
  return (
    <button
      className={className}
      type="submit"
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
