"use client";

import { Axe, Hand, Skull } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCharacter } from "@/lib/characters";
import { format, t } from "@/i18n";
import { TOKEN_SIZE, seatAlignment, type Seat } from "@/store/game";
import { teamRing } from "@/components/characters/team";
import { CharacterArt } from "./token-art";

export function SeatToken({
  seat,
  covered = false,
  highlight = false,
}: {
  seat: Seat;
  /** Grimorio tapado: la ficha boca abajo (solo nombre y si está muerto). */
  covered?: boolean;
  /** Un recordatorio arrastrado quedará pegado a esta ficha. */
  highlight?: boolean;
}) {
  const character = covered ? undefined : getCharacter(seat.characterId);
  const alignment = seatAlignment(seat);

  return (
    <div className="relative" style={{ width: TOKEN_SIZE, height: TOKEN_SIZE }}>
      {highlight && (
        <div className="attach-halo pointer-events-none absolute -inset-[15px] rounded-full border-[3px] border-dashed border-neutral-900 bg-neutral-900/10" />
      )}
      <CharacterArt
        character={character}
        alignment={alignment}
        blank={covered}
        size={TOKEN_SIZE}
        // Borde del tipo de personaje: distingue aldeanos de forasteros, etc.
        className={character ? teamRing(character.team) : undefined}
      />
      {!seat.alive && <Shroud />}
    </div>
  );
}

/**
 * Forma común de las insignias: círculo de 32px (o pastilla si lleva más),
 * con la misma sombra y el mismo borde fino; cambian solo color y contenido.
 */
const BADGE =
  "grid h-8 min-w-8 grid-flow-col place-items-center gap-1 rounded-full text-sm font-bold tabular-nums shadow ring-1";

/**
 * Insignias de una ficha (orden nocturno, voto fantasma y votos recibidos).
 * Van en una capa aparte, por encima de los recordatorios, para que ninguno
 * las tape.
 */
export function SeatBadges({
  seat,
  nightNumber,
  execution,
  executionLeader = false,
}: {
  seat: Seat;
  nightNumber?: number;
  /** Votos recibidos al ser nominado. */
  execution?: number;
  /** Es el único con más votos: sería el ejecutado. */
  executionLeader?: boolean;
}) {
  return (
    <div
      className="pointer-events-none relative"
      style={{ width: TOKEN_SIZE, height: TOKEN_SIZE }}
    >
      {/* Sin nombre no se muestra etiqueta: «Jugador 3» solo sería ruido. */}
      {seat.name && (
        <div className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2">
          <span
            className={cn(
              "bg-card block max-w-36 truncate rounded-full px-2.5 py-0.5 text-center text-xs font-medium shadow ring-1 ring-neutral-200",
              !seat.alive && "bg-neutral-100 text-neutral-500",
            )}
          >
            {seat.name}
          </span>
        </div>
      )}

      {nightNumber !== undefined && (
        <span
          className={cn(
            BADGE,
            // Información neutra: oscura como la etiqueta del nombre.
            "bg-card absolute -top-2 -left-2 ring-neutral-200",
          )}
        >
          {nightNumber}
        </span>
      )}

      {/* Voto fantasma: solo mientras se conserva. */}
      {!seat.alive && seat.ghostVote && (
        <span
          className={cn(
            BADGE,
            // Negro del sudario y su mismo borde: los dos dicen «muerto».
            "bg-shroud absolute -top-2 -right-2 text-white ring-neutral-300",
          )}
          title={t().token.ghostVoteAvailable}
        >
          <Hand className="size-4" />
        </span>
      )}

      {execution !== undefined && (
        <span
          className={cn(
            BADGE,
            "absolute -right-2 -bottom-1 px-2",
            executionLeader
              ? "bg-danger ring-danger text-white"
              : "bg-card ring-neutral-200",
          )}
          title={format(t().token.votesReceived, { votes: execution })}
        >
          <Axe className="size-3.5" />
          {execution}
        </span>
      )}
    </div>
  );
}

/**
 * Sudario de muerto: una banda negra lisa con la punta en cola de golondrina
 * y una calavera. Mismo negro y mismo borde que la insignia del voto
 * fantasma.
 */
function Shroud() {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      aria-label={t().token.dead}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 overflow-visible">
        <path
          d="M32 -3 H68 V37 L50 28 L32 37 Z"
          fill="var(--shroud)"
          stroke="var(--color-neutral-300)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
      <Skull className="absolute top-[4%] left-1/2 size-[19%] -translate-x-1/2 text-white" />
    </div>
  );
}
