"use client";

import { useState } from "react";
import {
  Axe,
  Hand,
  Heart,
  MessageCircleMore,
  Replace,
  Skull,
  Trash2,
  LogOut,
  ArrowLeftRight,
} from "lucide-react";
import { TokenMenu } from "./token-menu";
import { Block, ROW_ART_LARGE, SectionLabel } from "@/components/list";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  CHARACTER_BY_ID,
  scriptExtras,
  getCharacter,
  type Character,
} from "@/lib/characters";
import { format, t } from "@/i18n";
import {
  gameStats,
  isPlayer,
  remindersAfterAdding,
  scriptCharacters,
  seatAlignment,
  seatLabel,
  useGame,
} from "@/store/game";
import { executionLeader, votesRequired } from "@/lib/rules";
import { useIsMobile } from "@/lib/use-viewport";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui";
import { CharacterArt } from "./token-art";
import { teamColor } from "@/components/characters/team";

export function SeatMenu({
  seatId,
  anchor,
  onClose,
}: {
  seatId: string;
  anchor: HTMLElement;
  onClose: () => void;
}) {
  const seat = useGame((s) => s.game?.seats.find((x) => x.id === seatId));
  const seatIndex = useGame(
    (s) => s.game?.seats.findIndex((x) => x.id === seatId) ?? 0,
  );
  const script = useGame((s) => s.game?.script);
  const update = useGame((s) => s.update);
  const { openPicker, openShow } = useUi();
  const [name, setName] = useState(seat?.name ?? "");
  const mobile = useIsMobile();
  const locked = useGame((s) => s.locked);
  const m = t().token;

  if (!seat) return null;
  const character = getCharacter(seat.characterId);
  const alignment = seatAlignment(seat);

  const remove = () => {
    onClose();
    update((g) => ({
      ...g,
      seats: g.seats.filter((s) => s.id !== seatId),
      // Sus recordatorios vuelven a la bandeja, como si se arrastraran.
      reminders: g.reminders.map((r) =>
        r.placed && r.seatId === seatId
          ? { ...r, placed: false, seatId: null }
          : r,
      ),
      executions: withoutKey(g.executions, seatId),
    }));
  };

  // Legendarios y lóricos: fichas de la partida, no jugadores.
  if (!isPlayer(seat))
    return (
      <TokenMenu
        anchor={anchor}
        title={character?.name ?? ""}
        onClose={onClose}
        className="gap-4 sm:w-80 sm:p-4"
      >
        <Header character={character} alignment={null} nameOnDesktopOnly />
        <MenuList>
          {character && (
            <MenuItem
              icon={<MessageCircleMore />}
              onClick={() => {
                onClose();
                openShow({ title: "", ids: [character.id] });
              }}
            >
              {t().panel.show}
            </MenuItem>
          )}
          <MenuItem icon={<Trash2 />} destructive onClick={remove}>
            {t().common.remove}
          </MenuItem>
        </MenuList>
      </TokenMenu>
    );

  const patch = (p: Partial<typeof seat>) =>
    update((g) => ({
      ...g,
      seats: g.seats.map((s) => (s.id === seatId ? { ...s, ...p } : s)),
    }));

  const commitName = () => {
    if (name !== seat.name) patch({ name });
  };

  const close = () => {
    commitName();
    onClose();
  };

  const pickCharacter = () => {
    close();
    const inPlay = scriptCharacters(useGame.getState().game);
    openPicker({
      title: character ? m.changeCharacter : m.setCharacter,
      // El guion y, aparte en un desplegable, sus viajeros (pueden unirse a
      // la partida).
      ids: (script?.characterIds ?? []).filter(
        (id) => CHARACTER_BY_ID[id]?.team !== "traveller",
      ),
      travellers: (script ? scriptExtras(script) : [])
        .filter((c) => c.team === "traveller")
        .map((c) => c.id),
      // Quién lleva cada uno y cuál tiene ahora (Diablillo que se mata,
      // Encantador de Serpientes, Bruja de la Fosa…).
      holders: inPlay.holders,
      doubled: inPlay.doubled,
      current: seat.characterId,
      onPick: (id) =>
        update((g) => ({
          ...g,
          seats: g.seats.map((s) =>
            s.id === seatId ? { ...s, characterId: id, alignment: null } : s,
          ),
          reminders: remindersAfterAdding(g, id),
        })),
    });
  };

  const toggleAlignment = () => {
    if (!character) return;
    const next = alignment === "evil" ? "good" : "evil";
    const natural =
      character.team === "minion" || character.team === "demon"
        ? "evil"
        : "good";
    patch({
      alignment:
        next === natural && character.team !== "traveller" ? null : next,
    });
  };

  // En móvil el nombre se edita en la cabecera del cajón, en lugar del título.
  const nameInput = (
    <Input
      value={name}
      placeholder={format(m.unnamed, { n: seatIndex + 1 })}
      aria-label={m.playerName}
      onChange={(e) => setName(e.target.value)}
      onBlur={commitName}
      onKeyDown={(e) => e.key === "Enter" && close()}
    />
  );

  return (
    <TokenMenu
      anchor={anchor}
      title={seat.name || format(m.unnamed, { n: seatIndex + 1 })}
      header={nameInput}
      onClose={close}
      className="gap-4 sm:w-80 sm:p-4"
    >
      <Header character={character} alignment={alignment} />
      {!mobile && nameInput}

      {/* Lo más frecuente, en botones grandes. */}
      {seat.alive ? (
        <div className="flex flex-col gap-1.5">
          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              // Se cierra: «Revivir» queda en el mismo sitio y un doble toque
              // rápido lo deshacía.
              close();
              patch({ alive: false });
            }}
          >
            <Skull /> {m.kill}
          </Button>
          {/* El atajo, donde se aprende: con el grimorio bloqueado no va. */}
          {!locked && (
            <p className="text-center text-sm text-neutral-500">{m.killHint}</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              close();
              patch({ alive: true, ghostVote: true });
            }}
          >
            <Heart /> {m.revive}
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => patch({ ghostVote: !seat.ghostVote })}
          >
            <Hand /> {seat.ghostVote ? m.useGhostVote : m.restoreGhostVote}
          </Button>
        </div>
      )}

      <ExecutionVotes seatId={seatId} />

      <MenuList>
        {/* Enseñar su ficha a pantalla completa, como en Personajes. */}
        {character && (
          <MenuItem
            icon={<MessageCircleMore />}
            onClick={() => {
              close();
              openShow({ title: "", ids: [character.id] });
            }}
          >
            {t().panel.show}
          </MenuItem>
        )}
        <MenuItem icon={<Replace />} onClick={pickCharacter}>
          {character ? m.changeCharacter : m.setCharacter}
        </MenuItem>
        {character && (
          <MenuItem icon={<ArrowLeftRight />} onClick={toggleAlignment}>
            {format(m.changeAlignment, {
              alignment:
                t().alignment[
                  alignment === "evil" ? "good" : "evil"
                ].toLowerCase(),
            })}
          </MenuItem>
        )}
        {/* Los jugadores no se quitan (tampoco se añaden): solo un viajero
          puede irse a mitad de partida. Exiliarlo es matarlo: se queda en su
          sitio, muerto. */}
        {character?.team === "traveller" && (
          <MenuItem icon={<LogOut />} destructive onClick={remove}>
            {m.travellerLeaves}
          </MenuItem>
        )}
      </MenuList>
    </TokenMenu>
  );
}

/** Quita una clave de un registro (o devuelve el mismo si no está). */
function withoutKey<T>(record: Record<string, T> | undefined, key: string) {
  if (!record || !(key in record)) return record;
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
}

/** Votos recibidos en la nominación: de los necesarios al total de jugadores. */
function ExecutionVotes({ seatId }: { seatId: string }) {
  const game = useGame((s) => s.game);
  const update = useGame((s) => s.update);
  if (!game) return null;
  const { players, alive } = gameStats(game);
  const min = votesRequired(alive);
  const current = game.executions?.[seatId];
  // El mismo color que la marca de la ficha: rojo si va en cabeza, gris si no.
  const leader = executionLeader(game.executions) === seatId;
  // Lo que hay que superar: los más votados de los demás. Con esos votos o
  // menos no saldría ejecutado, así que esos números se atenúan.
  const others = Object.entries(game.executions ?? {}).filter(
    ([id]) => id !== seatId,
  );
  const top = Math.max(0, ...others.map(([, v]) => v));
  const topNames = others
    .filter(([, v]) => v === top)
    .map(([id]) => {
      const i = game.seats.findIndex((s) => s.id === id);
      return i >= 0 ? seatLabel(game.seats[i], i) : null;
    })
    .filter(Boolean)
    .join(", ");

  // Tocar el número marcado lo quita; cualquier otro lo cambia.
  const pick = (votes: number) =>
    update((g) => ({
      ...g,
      executions:
        g.executions?.[seatId] === votes
          ? withoutKey(g.executions, seatId)
          : { ...g.executions, [seatId]: votes },
    }));

  return (
    <div className="flex flex-col gap-1.5">
      {/* El hacha, como en el contador y la marca de la ficha: de un
        vistazo se ve que es la ejecución. */}
      <SectionLabel as="p" className="flex items-center gap-1.5">
        <Axe className="size-3.5" aria-hidden />
        {t().token.execution}
        {top > 0 && topNames && (
          <span className="ml-auto truncate pl-2 tabular-nums">
            {topNames}: {top}
          </span>
        )}
      </SectionLabel>
      <div className="flex flex-wrap gap-1">
        {Array.from({ length: players - min + 1 }, (_, i) => min + i).map(
          (v) => {
            const on = current === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => pick(v)}
                className={cn(
                  "grid size-10 cursor-pointer place-items-center rounded-full text-sm font-semibold tabular-nums ring-1 transition-colors",
                  !on && "ring-neutral-200 hover:bg-neutral-100",
                  !on && v <= top && "opacity-50",
                  on &&
                    (leader
                      ? "bg-danger ring-danger text-white"
                      : "bg-neutral-200 text-neutral-600 ring-neutral-300"),
                )}
              >
                {v}
              </button>
            );
          },
        )}
      </div>
    </div>
  );
}

function Header({
  character,
  alignment,
  nameOnDesktopOnly = false,
}: {
  character: Character | undefined;
  alignment: "good" | "evil" | null;
  /** En móvil el nombre ya es el título del cajón. */
  nameOnDesktopOnly?: boolean;
}) {
  if (!character) {
    return <p className="text-sm text-neutral-500">{t().token.noCharacter}</p>;
  }
  return (
    <div className="flex gap-3">
      <CharacterArt
        character={character}
        alignment={alignment}
        size={ROW_ART_LARGE}
      />
      <div className="min-w-0">
        <p
          className={cn(
            "leading-tight font-semibold",
            nameOnDesktopOnly && "max-sm:hidden",
          )}
        >
          {character.name}
        </p>
        <p className={`text-xs font-medium ${teamColor(character.team)}`}>
          {t().teamSingular[character.team]}
        </p>
        <p className="mt-1 text-sm leading-snug text-neutral-600">
          {character.ability}
        </p>
      </div>
    </div>
  );
}

/** Acciones menos frecuentes: un bloque gris, sin líneas separadoras. */
function MenuList({ children }: { children: React.ReactNode }) {
  return <Block className="flex flex-col p-1">{children}</Block>;
}

export function MenuItem({
  icon,
  children,
  onClick,
  destructive = false,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors hover:bg-neutral-200 [&_svg]:size-4 [&_svg]:shrink-0 ${
        destructive ? "text-destructive" : "text-neutral-700"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
