"use client";

import { useState } from "react";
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
  onChange,
}: {
  /** Jugadores elegidos, en orden de asiento. */
  value: string[];
  onChange: (names: string[]) => void;
}) {
  const roster = useGame((s) => s.roster);
  const setRoster = useGame((s) => s.setRoster);
  const [draft, setDraft] = useState("");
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
  };

  const forget = (name: string) => setRoster(roster.filter((n) => n !== name));

  return (
    <div className="flex flex-col gap-3">
      {names.length > 0 && (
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
          value={draft}
          placeholder={m.add}
          aria-label={m.add}
          enterKeyHint="done"
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button
          type="submit"
          variant="secondary"
          size="icon"
          aria-label={m.add}
          disabled={!draft.trim()}
        >
          <Plus />
        </Button>
      </form>
    </div>
  );
}
