"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Opción de texto que se elige tocándola (jugadores, guiones): elegida, se
 * rellena y lleva ✓. A la derecha hay siempre el mismo hueco, para la ✓ o
 * para una acción (p. ej. la ✕ de olvidar): elegir no cambia el tamaño ni
 * mueve a las demás.
 */
export function Chip({
  selected,
  onClick,
  action,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  /** Acción del hueco derecho cuando no está elegida (40px). */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn(
        "flex h-10 max-w-full min-w-0 items-center rounded-full text-sm font-medium transition-colors",
        selected
          ? "bg-primary text-primary-foreground"
          : "ring-1 ring-neutral-200",
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        className="flex h-full min-w-0 cursor-pointer items-center rounded-full pr-1 pl-4"
      >
        <span className="truncate">{children}</span>
      </button>
      {selected || !action ? (
        <span
          aria-hidden
          className={cn(
            "grid size-10 shrink-0 place-items-center",
            !selected && "invisible",
          )}
        >
          <Check className="size-4" />
        </span>
      ) : (
        action
      )}
    </li>
  );
}

/** Lista de opciones de texto. */
export function ChipList({ children }: { children: React.ReactNode }) {
  return <ul className="flex flex-wrap gap-2">{children}</ul>;
}
