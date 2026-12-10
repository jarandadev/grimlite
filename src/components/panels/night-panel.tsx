"use client";

import {
  ArrowRight,
  FlaskConical,
  GlassWater,
  Ban,
  Shield,
  Sparkle,
  Flame,
  MessageCircleMore,
  Skull,
  Users,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { Segmented } from "@/components/segmented";
import { ROW_ART, RowIcon } from "@/components/list";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getCharacter, NIGHT_ORDER, scriptExtras } from "@/lib/characters";
import { format, t } from "@/i18n";
import {
  charactersInPlay,
  isPlayer,
  scriptCharacters,
  useGame,
  type Seat,
} from "@/store/game";
import { CharacterArt } from "@/components/grimoire/token-art";
import { useUi } from "@/store/ui";
import { showBluffs } from "@/lib/bluffs";
import { seatStatuses, sleepsForGood, type SeatStatus } from "@/lib/rules";
import { CARD_ICONS, CardButton, openCard, type CardIcon } from "./cards-panel";
import {
  characterCards,
  SEVEN_PLUS_CARDS,
  type NightCard,
} from "@/lib/night-cards";

type Step =
  | { kind: "special"; id: "minioninfo" | "demoninfo" }
  | { kind: "character"; id: string; seats: { seat: Seat; index: number }[] };

const SPECIAL_ICON = {
  minioninfo: Users,
  demoninfo: Flame,
};

export function NightPanel() {
  const game = useGame((s) => s.game);
  const tab = useGame((s) => s.nightTab);
  const setTab = useGame((s) => s.setNightTab);
  const filter = useUi((s) => s.nightFilter);
  const m = t().panel;

  if (!game) return null;

  // «Todos»: el guion entero, como consulta (quién despierta antes que quién
  // aunque no esté en juego). Lo que no está en juego sale atenuado.
  const all = filter === "all";
  const script = new Set([
    ...scriptCharacters(game).ids,
    ...scriptExtras(game.script).map((c) => c.id),
  ]);

  // Información de Esbirros y Demonio: con 7 o más jugadores, sin contar
  // viajeros.
  const players = game.seats.filter(
    (s) => isPlayer(s) && getCharacter(s.characterId)?.team !== "traveller",
  ).length;
  const steps: Step[] = [];
  for (const id of NIGHT_ORDER[tab]) {
    if (id === "dusk" || id === "dawn") continue;
    if (id === "minioninfo" || id === "demoninfo") {
      if (all || players >= 7) steps.push({ kind: "special", id });
    } else {
      const seats = game.seats
        .map((seat, index) => ({ seat, index }))
        .filter(({ seat }) => seat.characterId === id);
      if (seats.length || (all && script.has(id)))
        steps.push({ kind: "character", id, seats });
    }
  }

  // Si ningún personaje despierta, se avisa al final.
  const nobody = !steps.some((s) => s.kind === "character");

  return (
    <div className="flex h-full flex-col">
      {/* Una sola fila, como en Personajes: las noches ocupan el resto y el
          filtro va compacto a la derecha. */}
      <div className="flex gap-2 p-3 pb-2">
        <Segmented
          className="min-w-0 flex-1"
          value={tab}
          onChange={setTab}
          options={[
            { value: "first", label: m.firstNight },
            { value: "other", label: m.otherNights },
          ]}
        />
        <Segmented
          value={filter}
          onChange={(v) => useUi.getState().set({ nightFilter: v })}
          options={[
            { value: "all", label: m.all },
            { value: "inPlay", label: m.inPlay },
          ]}
        />
      </div>
      <ol className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {steps.map((step) => {
          // Sin nadie que despertar (solo en «Todos»): atenuado y sin atajos.
          const idle =
            step.kind === "character" ? step.seats.length === 0 : players < 7;
          // Todos los que lo llevan están muertos y ya no despiertan:
          // atenuado como lo que no está en juego, pero con sus atajos por si
          // acaso (Diablillo que se mata antes de cambiar la ficha).
          const asleep =
            step.kind === "character" &&
            step.seats.length > 0 &&
            step.seats.every(({ seat }) =>
              sleepsForGood(
                seatStatuses(seat, game.reminders),
                seat.characterId,
              ),
            );
          return (
            <li key={step.id} className={cn((idle || asleep) && "opacity-50")}>
              <div className="flex gap-3 p-2">
                <StepIcon step={step} />
                <div className="min-w-0 flex-1">
                  <StepText step={step} />
                </div>
              </div>
              {!idle && <StepCards id={step.id} tab={tab} players={players} />}
            </li>
          );
        })}
        {nobody && (
          <li className="px-2 py-2 text-sm text-neutral-500">{m.noPlayers}</li>
        )}
        {/* Al acabar la primera noche: pasar a las demás y cerrar el panel,
          para no olvidar cambiar de pestaña. */}
        {tab === "first" && (
          <li className="px-2 pt-4">
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => {
                setTab("other");
                useGame.setState({ panel: null });
              }}
            >
              <ArrowRight /> {m.toOtherNights}
            </Button>
          </li>
        )}
      </ol>
    </div>
  );
}

/**
 * Atajos de los pasos de información: solo los faroles. Quién es el Demonio y
 * quiénes los Esbirros se señala con la mano.
 */
const SPECIAL_CARDS: Partial<Record<string, NightCard[]>> = {
  demoninfo: ["bluffs"],
};

/**
 * Atajos de un paso: las tarjetas que hay que enseñar o con las que se pide
 * elegir. Las fijas enseñan su personaje directamente; «Mostrar personaje»
 * pide cuál y enseña solo la ficha (p. ej. al Enterrador).
 */
function StepCards({
  id,
  tab,
  players,
}: {
  id: string;
  tab: "first" | "other";
  players: number;
}) {
  const game = useGame((s) => s.game);
  const all =
    id === "minioninfo" || id === "demoninfo"
      ? SPECIAL_CARDS[id]
      : characterCards(id, tab);
  if (!all || !game) return null;
  // El Demonio en juego (para la Mujer escarlata o el Encantador).
  const demon = game.seats
    .map((s) => getCharacter(s.characterId))
    .find((c) => c?.team === "demon");
  const outsiders = outsidersInPlay();
  const cards = all.filter(
    (card) =>
      // Como la información de Esbirros y Demonio, solo con 7 o más.
      !(players < 7 && SEVEN_PLUS_CARDS.includes(card)) &&
      // Sin Forasteros en juego no hay nada que enseñar.
      !(card === "outsiders" && outsiders.length === 0),
  );
  if (cards.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 pb-2 pl-[68px]">
      {cards.map((card, i) => {
        const { label, icon } = describe(card, id, demon?.name);
        return (
          <CardButton
            key={i}
            label={label}
            icon={icon}
            onClick={() => openNightCard(card, id, demon?.id)}
          />
        );
      })}
    </div>
  );
}

/** Texto e icono de un atajo; los fijos llevan el nombre del personaje. */
function describe(card: NightCard, stepId: string, demonName?: string) {
  const m = t().night.cards;
  if (typeof card === "object") {
    const name = card.who === "demon" ? demonName : getCharacter(stepId)?.name;
    const base = card.alignment
      ? m[card.alignment === "good" ? "youAreGood" : "youAreEvil"]
      : m[card.card];
    return {
      label: name ? `${base}: ${name}` : base,
      icon: CARD_ICONS[card.card] as CardIcon,
    };
  }
  if (card === "character" || card === "twoCharacters")
    return { label: m[card], icon: MessageCircleMore as CardIcon };
  if (card === "lunaticBluffs")
    return { label: m.lunaticBluffs, icon: CARD_ICONS.bluffs as CardIcon };
  if (card === "outsiders")
    return { label: m.outsiders, icon: MessageCircleMore as CardIcon };
  return { label: m[card], icon: CARD_ICONS[card] as CardIcon };
}

/**
 * Pasos cuyo «Mostrar personaje» casi siempre enseña uno en juego (el
 * ejecutado, el elegido): su selector empieza en «En juego».
 */
const SHOWS_IN_PLAY = ["undertaker", "ravenkeeper"];

function openNightCard(card: NightCard, stepId: string, demonId?: string) {
  const { openPicker, openShow, closePicker } = useUi.getState();
  const cards = t().cards;
  if (typeof card === "object") {
    const title = card.alignment
      ? cards[card.alignment === "good" ? "youAreGood" : "youAreEvil"]
      : cards[card.card];
    const id = card.who === "demon" ? demonId : stepId;
    // Sin Demonio en juego, se elige a mano.
    if (!id) return openCard(card.card);
    return openShow({ title, ids: [id] });
  }
  if (card === "lunaticBluffs") return showBluffs("lunatic");
  if (card === "outsiders")
    return openShow({ title: "", ids: outsidersInPlay() });
  if (card === "character")
    return openPicker({
      title: t().night.cards.character,
      ...scriptCharacters(useGame.getState().game),
      startInPlay: SHOWS_IN_PLAY.includes(stepId),
      onPick: (c) => openShow({ title: "", ids: [c] }),
    });
  if (card === "twoCharacters")
    return openPicker({
      title: t().night.cards.twoCharacters,
      ...scriptCharacters(useGame.getState().game),
      multi: {
        selected: [],
        max: 2,
        // Al elegir el segundo se enseñan los dos.
        onChange: (ids) => {
          if (ids.length < 2) return;
          closePicker();
          openShow({ title: "", ids });
        },
      },
    });
  openCard(card);
}

/**
 * Forasteros en juego, para el Padrino: también el Borracho, aunque su ficha
 * sea la del Aldeano que cree ser.
 */
function outsidersInPlay() {
  // Lo que está en juego: las fichas y lo que revela «Es el Borracho» (no la
  // ficha del Borracho puesta como anotación).
  return [...charactersInPlay(useGame.getState().game).keys()].filter(
    (id) => getCharacter(id)?.team === "outsider",
  );
}

/**
 * Quiénes son el Demonio y los Esbirros, para despertarlos sin tener que
 * cerrar el panel y buscarlos en el grimorio.
 */
function EvilTeam() {
  const seats = useGame((s) => s.game?.seats ?? []);
  const m = t().night.cards;
  const names = (team: "demon" | "minion") =>
    seats
      .map((seat, index) => ({ seat, index }))
      .filter(
        ({ seat }) =>
          isPlayer(seat) && getCharacter(seat.characterId)?.team === team,
      )
      .map(
        ({ seat, index }) =>
          seat.name || format(t().token.unnamed, { n: index + 1 }),
      )
      .join(", ");
  const demon = names("demon");
  const minions = names("minion");
  return (
    <p className="text-sm text-neutral-500">
      {[demon && `${m.demon}: ${demon}`, minions && `${m.minions}: ${minions}`]
        .filter(Boolean)
        .join(" · ")}
    </p>
  );
}

function StepIcon({ step }: { step: Step }) {
  if (step.kind === "special") {
    const Icon = SPECIAL_ICON[step.id];
    return (
      <RowIcon>
        <Icon className="size-5" />
      </RowIcon>
    );
  }
  return <CharacterArt character={getCharacter(step.id)} size={ROW_ART} />;
}

function StepText({ step }: { step: Step }) {
  const n = t().night;
  const reminders = useGame((s) => s.game?.reminders ?? []);
  if (step.kind === "special") {
    return (
      <>
        <p className="text-sm font-semibold">{n[step.id]}</p>
        <EvilTeam />
        <p className="text-sm leading-snug text-neutral-600">
          {n[`${step.id}Text`]}
        </p>
      </>
    );
  }
  const c = getCharacter(step.id)!;
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-1.5 text-sm font-semibold">
        {c.name}
        {step.seats
          .filter(({ seat }) => isPlayer(seat))
          .map(({ seat, index }) => (
            <span
              key={seat.id}
              className="inline-flex flex-wrap items-center gap-1 text-sm font-normal text-neutral-500"
            >
              · {seat.name || format(t().token.unnamed, { n: index + 1 })}
              {seatStatuses(seat, reminders).map((status) => (
                <StatusChip key={status} status={status} />
              ))}
            </span>
          ))}
      </p>
      <p className="text-sm leading-snug text-neutral-600">{c.ability}</p>
    </>
  );
}

const STATUS_ICON: Record<SeatStatus, LucideIcon> = {
  dead: Skull,
  noAbility: Ban,
  drunk: Wine,
  poisoned: FlaskConical,
  sober: GlassWater,
  safe: Shield,
  hasAbility: Sparkle,
};

/**
 * Estado del jugador junto a su nombre: muerto en negro (como el sudario),
 * lo que estropea su habilidad en ámbar y lo que le protege en neutro.
 */
function StatusChip({ status }: { status: SeatStatus }) {
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={cn(
        // Todos con el mismo borde fino, del tono de su relleno.
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold ring-1",
        // Negro fijo como el sudario, con el mismo borde que el voto fantasma.
        status === "dead"
          ? "bg-shroud text-white ring-neutral-300"
          : status === "safe" || status === "sober" || status === "hasAbility"
            ? "bg-neutral-200 text-neutral-700 ring-neutral-300"
            : // Texto blanco como el de «Muerto»: igual de importantes.
              "bg-amber-100 text-white ring-amber-700/40",
      )}
    >
      <Icon className="size-3" />
      {t().night.status[status]}
    </span>
  );
}
