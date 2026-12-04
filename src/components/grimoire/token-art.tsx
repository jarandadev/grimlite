"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import {
  iconPath,
  translateReminder,
  type Alignment,
  type Character,
} from "@/lib/characters";
import { teamRing } from "@/components/characters/team";

/**
 * Ficha circular con fondo de pergamino, icono oficial y el nombre curvado en
 * la parte inferior, como las fichas físicas del juego.
 */
export function CharacterArt({
  character,
  alignment,
  blank = false,
  size,
  className,
}: {
  character: Character | undefined;
  alignment?: Alignment | null;
  /** Boca abajo: pergamino liso, sin «?». */
  blank?: boolean;
  size: number;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      className={cn(
        "token-parchment relative shrink-0 rounded-full",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {character ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={iconPath(character, alignment)}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-[4%] left-[14%] w-[72%] select-none"
        />
      ) : blank ? null : (
        <span className="absolute inset-0 grid place-items-center text-[0.6em] text-[rgb(59_42_23_/_0.5)]">
          ?
        </span>
      )}
      {character && <CurvedLabel id={id} text={character.name} size={size} />}
    </div>
  );
}

export function ReminderArt({
  character,
  label,
  size,
  className,
}: {
  character: Character | undefined;
  label: string;
  size: number;
  className?: string;
}) {
  const id = useId();
  // La ficha de un personaje usada como recordatorio (quién dice ser quién):
  // disco blanco como los recordatorios, pero con el borde de su tipo y el
  // nombre en mayúsculas, como las fichas de personaje.
  const asCharacter = !!character && label === character.key;
  const text = asCharacter ? character.name : translateReminder(label);
  return (
    <div
      className={cn(
        "token-parchment token-reminder relative shrink-0 rounded-full",
        asCharacter && teamRing(character.team),
        className,
      )}
      style={{ width: size, height: size }}
      title={character ? `${character.name}: ${text}` : text}
    >
      {character && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={iconPath(character)}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-[2%] left-[18%] w-[64%] select-none"
        />
      )}
      <CurvedLabel id={id} text={text} size={size} small={!asCharacter} />
    </div>
  );
}

function CurvedLabel({
  id,
  text,
  size,
  small = false,
}: {
  id: string;
  text: string;
  size: number;
  small?: boolean;
}) {
  // Arco inferior: de izquierda a derecha pasando por abajo.
  const r = 38;
  const length = text.length;
  // Recordatorios: tan grandes como quepan en el arco (se leen en la bandeja).
  const fontSize = small
    ? Math.min(18, 190 / Math.max(length, 6))
    : Math.min(13, 170 / Math.max(length, 8));
  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0"
      width={size}
      height={size}
      aria-hidden
    >
      <defs>
        <path
          id={`arc-${id}`}
          d={`M ${50 - r} 50 A ${r} ${r} 0 0 0 ${50 + r} 50`}
        />
      </defs>
      <text
        className="token-label"
        fontSize={fontSize}
        textAnchor="middle"
        letterSpacing={small ? 0.2 : 0.6}
      >
        <textPath href={`#arc-${id}`} startOffset="50%">
          {small ? text : text.toUpperCase()}
        </textPath>
      </text>
    </svg>
  );
}
