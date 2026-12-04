"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Capa opaca a pantalla completa para enseñar algo a un jugador sin que pueda
 * entrever el grimorio que hay detrás.
 */
export function Fullscreen({
  onClose,
  closeLabel,
  children,
}: {
  onClose?: () => void;
  closeLabel?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal
      className="no-invert fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-neutral-950 text-white"
    >
      {onClose && (
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={closeLabel}
          onClick={onClose}
          className="absolute top-3 right-3 z-10 text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X />
        </Button>
      )}
      {children}
    </div>,
    document.body,
  );
}

/** Título con la tipografía de las fichas. */
export function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-center font-[family-name:var(--font-token)] text-3xl leading-tight font-extrabold text-balance sm:text-5xl">
      {children}
    </h2>
  );
}
