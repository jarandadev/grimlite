"use client";

import { useEffect } from "react";
import {
  BookOpen,
  MessageCircleMore,
  Moon,
  NotebookPen,
  VenetianMask,
} from "lucide-react";
import { t } from "@/i18n";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";
import { BAR_ICONS, FloatingBar, IconButton } from "./icon-button";
import { CanvasControls } from "./canvas-controls";

/**
 * Barra de accesos, una sola a todo el ancho en móvil: los paneles y, al final,
 * los controles del grimorio (bloquear y tapar). Deshacer y rehacer están en
 * el menú ☰ y con Ctrl+Z / Ctrl+Shift+Z. Con el grimorio tapado, todo se
 * queda en su sitio pero desactivado, salvo el ojo para destaparlo.
 */
export function Dock({ className }: { className?: string }) {
  const panel = useGame((s) => s.panel);
  const togglePanel = useGame((s) => s.togglePanel);
  const covered = useGame((s) => s.hidden);
  const m = t().dock;

  // Atajos de teclado: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest("input, textarea, [contenteditable]")
      )
        return;
      if (!(e.ctrlKey || e.metaKey) || useGame.getState().hidden) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        useGame.getState().undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        useGame.getState().redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const panels = [
    ["characters", m.characters, BookOpen],
    ["night", m.night, Moon],
    // Tarjetas junto a Noche: de noche se va de una a otra.
    ["cards", m.cards, MessageCircleMore],
    ["bluffs", m.bluffs, VenetianMask],
    ["notes", m.notes, NotebookPen],
  ] as const;

  return (
    <FloatingBar
      className={cn(
        "h-16 shrink-0 justify-between gap-0 rounded-full px-2 sm:h-20 sm:justify-start sm:gap-1 sm:px-4",
        // Móvil: los botones se reparten todo el ancho (hasta 48px) y miden
        // 48px de alto, para acertar con el dedo sin cambiar la barra; iconos
        // de 20px. Escritorio: botones de 48px, como la bandeja de 80px.
        "[&_button]:h-12 [&_button]:max-w-12 [&_button]:min-w-0 [&_button]:flex-1 " +
          BAR_ICONS,
        "sm:[&_button]:size-12 sm:[&_button]:flex-none",
        className,
      )}
    >
      {panels.map(([id, label, Icon]) => (
        <IconButton
          key={id}
          side="top"
          label={label}
          active={panel === id}
          disabled={covered}
          onClick={() => togglePanel(id)}
        >
          <Icon />
        </IconButton>
      ))}
      {/* Separa los paneles de los interruptores del grimorio. */}
      <span aria-hidden className="h-6 w-px shrink-0 bg-neutral-200 sm:mx-1" />
      <CanvasControls />
    </FloatingBar>
  );
}
