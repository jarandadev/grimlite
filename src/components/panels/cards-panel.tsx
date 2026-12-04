"use client";

import { useState } from "react";
import {
  Flame,
  Hand,
  IdCard,
  Megaphone,
  Pointer,
  Presentation,
  ScrollText,
  Sparkles,
  Target,
  ThumbsDown,
  ThumbsUp,
  UserRoundSearch,
  Users,
  VenetianMask,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { SectionLabel } from "@/components/list";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { getCharacter, TEAM_ORDER } from "@/lib/characters";
import { cn } from "@/lib/utils";
import { scriptCharacters, useGame } from "@/store/game";
import { useUi } from "@/store/ui";
import { showBluffs } from "@/lib/bluffs";
import { showGrimoire } from "@/lib/spy";

type Messages = ReturnType<typeof t>["cards"];
type CardKey = keyof Messages;

/** Icono de una tarjeta: uno de Lucide o dos juntos. */
export type CardIcon = React.ComponentType<{ className?: string }>;

/**
 * Dos iconos juntos, para elegir dos cosas: dos dedos que señalan (dos
 * jugadores) o dedo y guion (jugador y personaje).
 */
function pair(A: LucideIcon, B: LucideIcon): CardIcon {
  function Pair({ className }: { className?: string }) {
    return (
      <span className="inline-flex items-center">
        <A className={className} />
        <B className={cn(className, "-ml-1.5")} />
      </span>
    );
  }
  return Pair;
}

/**
 * Icono de cada tarjeta, el mismo en Tarjetas y en el orden nocturno. Elegir
 * es siempre señalar (dedo) y el guion es el de los personajes; el botón
 * genérico «Mostrar» usa el de diálogo.
 */
export const CARD_ICONS = {
  demon: Flame,
  minions: Users,
  bluffs: VenetianMask,
  choosePlayer: Pointer,
  chooseTwoPlayers: pair(Pointer, Pointer),
  chooseCharacter: ScrollText,
  choosePlayerAndCharacter: pair(Pointer, ScrollText),
  youAre: IdCard,
  youAreGood: ThumbsUp,
  youAreEvil: ThumbsDown,
  thisPlayerIs: UserRoundSearch,
  selectedYou: Target,
  showGrimoire: Presentation,
  useAbility: Sparkles,
  votedToday: Hand,
  nominatedToday: Megaphone,
} satisfies Partial<Record<CardKey, CardIcon>>;

export type Card = keyof typeof CARD_ICONS;

/** Tipo de cada tarjeta: las que necesitan algo más antes de mostrarse. */
type CardKind = "character" | "inPlay" | "script" | "bluffs" | "grimoire";

const CARD_KIND: Partial<Record<Card, CardKind>> = {
  bluffs: "bluffs",
  // El narrador elige qué personaje enseñar.
  youAre: "character",
  selectedYou: "character",
  // Es el personaje de otro jugador: empieza filtrando los que están en juego.
  thisPlayerIs: "inPlay",
  // El jugador señala uno en el guion, en la pantalla.
  chooseCharacter: "script",
  choosePlayerAndCharacter: "script",
  showGrimoire: "grimoire",
};

/** Personajes del guion, por tipo, para que el jugador señale uno. */
export function scriptForPointing() {
  const game = useGame.getState().game;
  return (game?.script.characterIds ?? [])
    .map(getCharacter)
    .filter(
      (c) =>
        c !== undefined &&
        ["townsfolk", "outsider", "minion", "demon"].includes(c.team),
    )
    .sort((a, b) => TEAM_ORDER.indexOf(a!.team) - TEAM_ORDER.indexOf(b!.team))
    .map((c) => c!.id);
}

/**
 * Abre una tarjeta (desde Tarjetas o el orden nocturno): las de personaje
 * piden antes cuál; las de elegir personaje enseñan el guion.
 */
export function openCard(key: Card) {
  const kind = CARD_KIND[key];
  const { openShow, openPicker } = useUi.getState();
  const title = t().cards[key];
  if (kind === "bluffs") return showBluffs();
  if (kind === "grimoire") return showGrimoire();
  if (kind === "script")
    return openShow({ title, ids: scriptForPointing(), pick: true });
  if (kind === "character" || kind === "inPlay")
    return openPicker({
      title,
      ...scriptCharacters(useGame.getState().game),
      startInPlay: kind === "inPlay",
      onPick: (id) => openShow({ title, ids: [id] }),
    });
  openShow({ title, ids: [] });
}

/**
 * Tarjetas del juego agrupadas por para qué se usan, de la más frecuente a la
 * menos dentro de cada grupo.
 */
const GROUPS: { title: CardKey; cards: Card[] }[] = [
  { title: "groupFirstNight", cards: ["demon", "minions", "bluffs"] },
  {
    title: "groupChoose",
    cards: [
      "choosePlayer",
      "chooseTwoPlayers",
      "chooseCharacter",
      "choosePlayerAndCharacter",
    ],
  },
  {
    title: "groupInform",
    cards: [
      "youAre",
      "youAreGood",
      "youAreEvil",
      "thisPlayerIs",
      "selectedYou",
      "showGrimoire",
    ],
  },
  {
    title: "groupAsk",
    cards: ["useAbility", "votedToday", "nominatedToday"],
  },
];

export function CardsPanel() {
  const openShow = useUi((s) => s.openShow);
  const [custom, setCustom] = useState("");
  const m = t().cards;
  // Las etiquetas cortas de los atajos nocturnos.
  const short = t().night.cards;

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 pt-2 pb-4">
      {GROUPS.map((group) => (
        <section key={group.title} className="mb-3">
          <SectionLabel className="pt-1 pb-1.5">{m[group.title]}</SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {group.cards.map((card) => (
              <CardButton
                key={card}
                label={short[card]}
                icon={CARD_ICONS[card]}
                onClick={() => openCard(card)}
              />
            ))}
          </div>
        </section>
      ))}

      <form
        className="mt-1 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (custom.trim()) openShow({ title: custom.trim(), ids: [] });
        }}
      >
        <SectionLabel as="p">{m.custom}</SectionLabel>
        <div className="flex gap-2">
          <Input
            aria-label={m.custom}
            value={custom}
            placeholder={m.customPlaceholder}
            onChange={(e) => setCustom(e.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={!custom.trim()}>
            {m.showCustom}
          </Button>
        </div>
      </form>
    </div>
  );
}

/**
 * Botón de una tarjeta: icono y etiqueta corta. El mismo en Tarjetas y en los
 * atajos del orden nocturno; la frase completa sale al enseñarla.
 */
export function CardButton({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: CardIcon;
  onClick: () => void;
}) {
  return (
    <Button
      variant="secondary"
      className="h-auto min-h-10 py-2 whitespace-normal"
      onClick={onClick}
    >
      <Icon /> {label}
    </Button>
  );
}
