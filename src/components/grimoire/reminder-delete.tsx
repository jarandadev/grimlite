"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { t } from "@/i18n";
import { useGame } from "@/store/game";

/**
 * Tocar un recordatorio del grimorio solo ofrece quitarlo: una ✕ en su borde,
 * sin abrir ningún menú. Igual en la bandeja. Se deshace desde ☰. Para
 * devolverlo a la bandeja se arrastra hasta ella. Tocar en cualquier otro
 * sitio la quita.
 */
export function ReminderDelete({
  reminderId,
  anchor,
  onClose,
}: {
  reminderId: string;
  anchor: HTMLElement;
  onClose: () => void;
}) {
  // Arriba a la derecha, sobre el borde del disco (a 45°). Se calcula al
  // tocar: cualquier gesto sobre el grimorio suelta el recordatorio.
  const [pos] = useState(() => {
    const r = anchor.getBoundingClientRect();
    const k = 0.5 + Math.SQRT1_2 / 2;
    return { x: r.left + r.width * k, y: r.top + r.height * (1 - k) };
  });

  const ref = useRef<HTMLButtonElement>(null);
  const remove = () => {
    useGame.getState().update((g) => ({
      ...g,
      reminders: g.reminders.filter((r) => r.id !== reminderId),
    }));
    onClose();
  };

  // Teclado (escritorio): Supr o Retroceso lo quitan; Esc lo suelta.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Escribiendo en un campo (p. ej. las notas), las teclas son suyas.
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "Delete" || e.key === "Backspace") remove();
    };
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown, true);
    };
  });

  // En el cuerpo: fuera de la bandeja, que se desplaza y recorta su contenido.
  return createPortal(
    <button
      ref={ref}
      type="button"
      aria-label={t().reminder.remove}
      title={t().reminder.remove}
      onClick={remove}
      onPointerDown={(e) => e.stopPropagation()}
      className="animate-in zoom-in-50 fixed z-30 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
      style={{ left: pos.x, top: pos.y }}
    >
      <span className="bg-danger grid size-8 place-items-center rounded-full text-white shadow-md ring-2 ring-white">
        <X className="size-4.5" strokeWidth={3} />
      </span>
    </button>,
    document.body,
  );
}
