"use client";

import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { Chip, ChipList } from "@/components/chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format, t } from "@/i18n";
import { useGame } from "@/store/game";

/**
 * Jugadores de la partida, elegidos de los nombres recordados. Se tocan en
 * orden de asiento; los nombres nuevos se recuerdan para la próxima partida.
 * Elegir un nombre lo rellena y cambia su ✕ por ✓: no cambia de tamaño ni
 * mueve a los demás.
 */
export function PlayerPicker({
  value,
  unnamed,
  onChange,
  onRemoveUnnamed,
}: {
  /** Jugadores elegidos, en orden de asiento. */
  value: string[];
  /**
   * Asientos sin nombre («Jugador 6»…), detrás de los elegidos: se ven como
   * chips elegidos al final y tocarlos los quita.
   */
  unnamed: number;
  onChange: (names: string[]) => void;
  onRemoveUnnamed: () => void;
}) {
  const roster = useGame((s) => s.roster);
  const setRoster = useGame((s) => s.setRoster);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const m = t().players;

  // Los recordados, más los de la partida que no lo estén (p. ej. «Jugador 3»).
  const names = [...roster, ...value.filter((n) => !roster.includes(n))];

  const toggle = (name: string) =>
    onChange(
      value.includes(name) ? value.filter((n) => n !== name) : [...value, name],
    );

  const add = () => {
    const name = draft.trim();
    if (!name) return;
    if (!roster.includes(name)) setRoster([...roster, name]);
    if (!value.includes(name)) onChange([...value, name]);
    setDraft("");
    // Sigue escribiendo: el teclado no se cierra entre un nombre y otro.
    inputRef.current?.focus();
  };

  const forget = (name: string) => setRoster(roster.filter((n) => n !== name));

  return (
    <div className="flex flex-col gap-3">
      {names.length + unnamed > 0 && (
        <ChipList>
          {names.map((name) => (
            <Chip
              key={name}
              selected={value.includes(name)}
              onClick={() => toggle(name)}
              action={
                roster.includes(name) && (
                  <button
                    type="button"
                    aria-label={format(m.forget, { name })}
                    onClick={() => forget(name)}
                    className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-400 hover:text-neutral-700"
                  >
                    <X className="size-4" />
                  </button>
                )
              }
            >
              {name}
            </Chip>
          ))}
          {/* Numerados por su asiento, como en el robo («Jugador 6»). */}
          {Array.from({ length: unnamed }, (_, i) => (
            <Chip key={`unnamed-${i}`} selected onClick={onRemoveUnnamed}>
              {format(t().token.unnamed, { n: value.length + i + 1 })}
            </Chip>
          ))}
        </ChipList>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Input
          ref={inputRef}
          value={draft}
          placeholder={m.add}
          aria-label={m.add}
          enterKeyHint="enter"
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button
          type="submit"
          variant="secondary"
          size="icon"
          aria-label={m.add}
          disabled={!draft.trim()}
          // Sin quitarle el foco al campo, para que no se cierre el teclado.
          onPointerDown={(e) => e.preventDefault()}
        >
          <Plus />
        </Button>
      </form>
    </div>
  );
}
