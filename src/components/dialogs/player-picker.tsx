"use client";

import { useEffect, useRef } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format, t } from "@/i18n";
import { MAX_PLAYERS } from "@/lib/rules";

/**
 * Asientos de la partida, en orden: un campo por jugador. Vacío es
 * «Jugador N» (así se llama en el grimorio y al robar). La ✕ quita el asiento
 * y el último hueco, «Añadir jugador», suma uno vacío sin abrir el teclado.
 * Enter («Siguiente» en el móvil) pasa al siguiente o, en el último, añade
 * otro: los nombres se escriben seguidos sin cerrar el teclado.
 */
export function PlayerSeats({
  value,
  onChange,
}: {
  /** Nombres en orden de asiento; "" es un asiento sin nombre. */
  value: string[];
  onChange: (names: string[]) => void;
}) {
  const m = t().players;
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  // Campo que recibe el foco cuando ya exista (tras añadir con Enter).
  const focusNext = useRef<number | null>(null);

  useEffect(() => {
    if (focusNext.current === null) return;
    inputs.current[focusNext.current]?.focus();
    focusNext.current = null;
  }, [value.length]);

  const rename = (i: number, name: string) =>
    onChange(value.map((n, j) => (j === i ? name : n)));
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));

  const next = (i: number) => {
    if (i < value.length - 1) inputs.current[i + 1]?.focus();
    else if (value.length < MAX_PLAYERS) {
      focusNext.current = value.length;
      onChange([...value, ""]);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {value.map((name, i) => {
        const label = name.trim() || format(t().token.unnamed, { n: i + 1 });
        return (
          <div key={i} className="relative">
            <Input
              ref={(el) => {
                inputs.current[i] = el;
              }}
              value={name}
              placeholder={format(t().token.unnamed, { n: i + 1 })}
              aria-label={label}
              enterKeyHint="next"
              autoComplete="off"
              className="pr-10 md:text-base"
              onChange={(e) => rename(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                next(i);
              }}
            />
            <button
              type="button"
              aria-label={format(m.remove, { name: label })}
              onClick={() => remove(i)}
              className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-full text-neutral-400 hover:text-neutral-700"
            >
              <X className="size-4" />
            </button>
          </div>
        );
      })}
      {value.length < MAX_PLAYERS && (
        <button
          type="button"
          onClick={() => onChange([...value, ""])}
          className="flex h-10 items-center justify-center gap-1.5 rounded-3xl border-2 border-dashed border-neutral-300 text-base text-neutral-500 hover:text-neutral-800"
        >
          <Plus className="size-4" /> {m.add}
        </button>
      )}
    </div>
  );
}
