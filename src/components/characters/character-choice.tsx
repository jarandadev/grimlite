"use client";

import { Check } from "lucide-react";
import { CharacterArt } from "@/components/grimoire/token-art";
import type { Character } from "@/lib/characters";
import { cn } from "@/lib/utils";
import { ROW_ART } from "@/components/list";

/**
 * Quién lleva un personaje en juego. Si alguien lleva dos (el Borracho y el
 * Aldeano que cree ser), su nombre va en ámbar, como un aviso.
 */
export function Holders({
  names,
  doubled = [],
  notes,
}: {
  names: string[];
  doubled?: string[];
  /** Qué une sus dos personajes («cree ser Enterrador», «Es el Borracho»). */
  notes?: Record<string, string>;
}) {
  return names.map((name, i) => (
    <span key={name}>
      {i > 0 && ", "}
      <span className={cn(doubled.includes(name) && "text-amber-700")}>
        {name}
      </span>
      {notes?.[name] && ` (${lowerFirst(notes[name])})`}
    </span>
  ));
}

const lowerFirst = (s: string) => s.charAt(0).toLocaleLowerCase() + s.slice(1);

/** Rejilla de fichas sin habilidad, igual en todos los selectores. */
export const CHOICE_GRID =
  "grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-1";
/** Lista con habilidad (dos columnas en escritorio). */
export const CHOICE_LIST = "grid gap-1 sm:grid-cols-2";

/**
 * Personaje elegible, igual en el creador de partida y en el selector: la ficha
 * sola o, con «Habilidades», ficha y texto. Al elegir varios (`on` definido),
 * el elegido lleva anillo y ✓, y los demás se atenúan.
 */
export function CharacterChoice({
  character,
  on,
  withAbility,
  disabled = false,
  caption,
  art,
  onClick,
}: {
  character: Character;
  /** Quién lo lleva (bajo la ficha, o junto al nombre con habilidad). */
  caption?: React.ReactNode;
  /** Otra imagen en lugar de la ficha (p. ej. como recordatorio). */
  art?: React.ReactNode;
  /** Solo al elegir varios: si está elegido. */
  on?: boolean;
  withAbility: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={withAbility ? undefined : character.ability}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative rounded-2xl p-2 transition hover:bg-neutral-100 disabled:opacity-30 disabled:hover:bg-transparent",
        withAbility
          ? "flex items-center gap-3 text-left"
          : // Arriba, no centradas: con el nombre de quien lo lleva debajo
            // la fila crece y las demás fichas quedaban más bajas.
            "grid content-start justify-items-center",
        on && "bg-neutral-100 ring-2 ring-neutral-900",
        on === false && !disabled && "opacity-50",
      )}
    >
      {art ?? (
        <CharacterArt character={character} size={withAbility ? ROW_ART : 64} />
      )}
      {caption && !withAbility && (
        <span className="mt-1 block max-w-full truncate text-xs text-neutral-500">
          {caption}
        </span>
      )}
      {withAbility && (
        <span className="min-w-0 pr-6">
          <span className="block text-sm font-semibold">
            {character.name}
            {caption && (
              <span className="font-normal text-neutral-500"> · {caption}</span>
            )}
          </span>
          <span className="block text-sm leading-snug text-neutral-600">
            {character.ability}
          </span>
        </span>
      )}
      {on && (
        <span className="bg-primary text-primary-foreground absolute top-1 right-1 grid size-6 place-items-center rounded-full">
          <Check className="size-3.5" />
        </span>
      )}
    </button>
  );
}
