"use client";

import { useMemo, useState } from "react";
import { ChevronDown, MessageCircleMore, Plus, UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Block, Row, ROW_ART, SectionLabel } from "@/components/list";
import {
  CHARACTER_BY_ID,
  JINXES,
  scriptExtras,
  TEAM_ORDER,
  type Character,
} from "@/lib/characters";
import { t } from "@/i18n";
import {
  DEFAULT_SCRIPT,
  charactersInPlay,
  claimedCharacters,
  doubledHolders,
  holderNotes,
  remindersAfterAdding,
  uid,
  useGame,
} from "@/store/game";
import { useUi } from "@/store/ui";
import { CharacterArt, ReminderArt } from "@/components/grimoire/token-art";
import { normalize } from "@/components/characters/character-picker";
import { Holders } from "@/components/characters/character-choice";
import { screenToWorld } from "@/lib/drag";
import { isMobileWidth } from "@/lib/use-viewport";

/** Referencia de personajes: el uso principal es leer las habilidades. */
export function CharactersPanel() {
  const game = useGame((s) => s.game);
  const [query, setQuery] = useState("");
  const [showExtra, setShowExtra] = useState(false);
  const filter = useUi((s) => s.charactersFilter);
  const onlyInPlay = filter === "inPlay" && game !== null;
  const script = game?.script ?? DEFAULT_SCRIPT;
  // Como en el grimorio: las fichas y lo que revela un recordatorio («Es el
  // Borracho»), con quién los lleva.
  const inPlay = useMemo(() => charactersInPlay(game), [game]);
  const doubled = useMemo(() => doubledHolders(inPlay), [inPlay]);
  const notes = useMemo(() => holderNotes(game), [game]);
  // Quién lo lleva, con cualquier filtro: así se ve qué está ocupado.
  const holders = (id: string) => {
    const names = inPlay.get(id);
    return names?.length ? (
      <Holders names={names} doubled={doubled} notes={notes[id]} />
    ) : undefined;
  };
  const m = t().panel;

  const q = normalize(query);
  const matches = (c: Character) =>
    (!onlyInPlay || inPlay.has(c.id)) &&
    (!q || normalize(c.name).includes(q) || normalize(c.ability).includes(q));

  // Viajeros, legendarios y lóricos van aparte, al final (en «Todos», en un
  // desplegable cerrado), aunque el guion los liste.
  const extraIds = new Set(scriptExtras(script).map((c) => c.id));
  const scriptChars = script.characterIds
    .map((id) => CHARACTER_BY_ID[id])
    .filter((c) => c && !extraIds.has(c.id) && matches(c));
  // Aparte: los puestos como recordatorio (faroles, quién dice ser quién…).
  const claimed = onlyInPlay
    ? claimedCharacters(game)
        .map((id) => CHARACTER_BY_ID[id])
        .filter(
          (c) =>
            c &&
            (!q ||
              normalize(c.name).includes(q) ||
              normalize(c.ability).includes(q)),
        )
    : [];
  const extra = scriptExtras(script).filter(matches);
  const extraTeams = new Set(scriptExtras(script).map((c) => c.team));
  const singleTeam = extraTeams.size === 1 ? [...extraTeams][0] : undefined;

  const relevant = (id: string) =>
    onlyInPlay ? inPlay.has(id) : script.characterIds.includes(id);
  const jinxes = JINXES.filter((j) => relevant(j.a) && relevant(j.b));

  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-2 p-3 pb-2">
        <Input
          className="min-w-0 flex-1"
          placeholder={t().common.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {game && (
          <Segmented
            value={filter}
            onChange={(v) => useUi.getState().set({ charactersFilter: v })}
            options={[
              { value: "all", label: m.all },
              { value: "inPlay", label: m.inPlay },
            ]}
          />
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <TeamGroups characters={scriptChars} holders={holders} />

        {onlyInPlay ? (
          <>
            <TeamGroups characters={extra} holders={holders} />
            {claimed.length > 0 && (
              <section className="mt-2">
                <SectionLabel className="mb-1">{m.claimed}</SectionLabel>
                <ul className="flex flex-col">
                  {claimed.map((c) => (
                    <CharacterRow key={c.id} character={c} claimed />
                  ))}
                </ul>
              </section>
            )}
          </>
        ) : extra.length === 0 ? null : (
          <>
            <button
              type="button"
              onClick={() => setShowExtra((v) => !v)}
              className="mt-2 flex w-full items-center justify-between rounded-xl py-2 pr-1 text-neutral-500"
            >
              {/* De un solo tipo, la cabecera ya es su etiqueta (con su
                color) y dentro no se repite; mezclados, cada grupo la suya. */}
              <SectionLabel as="span" team={singleTeam}>
                {extra.every((c) => c.team === "traveller")
                  ? m.travellers
                  : extra.some((c) => c.team === "traveller")
                    ? m.travellersFabled
                    : t().teams.fabled}
              </SectionLabel>
              <ChevronDown
                className={`size-4 transition-transform ${showExtra || q ? "rotate-180" : ""}`}
              />
            </button>
            {(showExtra || q) && (
              <TeamGroups
                characters={extra}
                hideLabel={!!singleTeam}
                holders={holders}
              />
            )}
          </>
        )}

        {jinxes.length > 0 && !q && (
          <section className="mt-4">
            <SectionLabel className="mb-2">{m.jinxes}</SectionLabel>
            <div className="flex flex-col gap-2">
              {jinxes.map((j) => (
                <Block key={j.a + j.b} className="p-3 text-sm leading-snug">
                  <span className="font-semibold">
                    {CHARACTER_BY_ID[j.a]?.name} + {CHARACTER_BY_ID[j.b]?.name}
                  </span>
                  <p className="mt-0.5 text-neutral-600">{j.reason}</p>
                </Block>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function TeamGroups({
  characters,
  holders,
  hideLabel = false,
}: {
  characters: Character[];
  holders?: (id: string) => React.ReactNode;
  hideLabel?: boolean;
}) {
  return (
    <>
      {TEAM_ORDER.map((team) => {
        const items = characters.filter((c) => c.team === team);
        if (items.length === 0) return null;
        return (
          <section key={team} className="mt-2">
            {!hideLabel && (
              <SectionLabel team={team} className="mb-1">
                {t().teams[team]}
              </SectionLabel>
            )}
            <ul className="flex flex-col">
              {items.map((c) => (
                <CharacterRow
                  key={c.id}
                  character={c}
                  holders={holders?.(c.id)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function CharacterRow({
  character,
  holders,
  claimed = false,
}: {
  character: Character;
  /** Quién lo lleva, junto al nombre (como en el orden nocturno). */
  holders?: React.ReactNode;
  /** Puesto como recordatorio: se ve como en el grimorio. */
  claimed?: boolean;
}) {
  const hasGame = useGame((s) => s.game !== null);
  const openShow = useUi((s) => s.openShow);
  const m = t().panel;

  // Solo se añaden viajeros (jugadores que se unen a mitad de partida) y
  // legendarios o lóricos (fichas de la partida, en el centro del círculo).
  // Un error del reparto se arregla repartiendo de nuevo.
  const traveller = character.team === "traveller";
  const canAdd =
    traveller || character.team === "fabled" || character.team === "loric";

  const addToGrimoire = () => {
    // En móvil el cajón tapa el grimorio: se cierra para ver la ficha nueva.
    if (isMobileWidth()) useGame.getState().setPanel(null);
    const seats = useGame.getState().game?.seats ?? [];
    const center =
      traveller || seats.length === 0
        ? screenToWorld(window.innerWidth / 2, window.innerHeight / 2)
        : {
            x: seats.reduce((n, s) => n + s.x, 0) / seats.length,
            y: seats.reduce((n, s) => n + s.y, 0) / seats.length,
          };
    useGame.getState().update((g) => ({
      ...g,
      seats: [
        ...g.seats,
        {
          id: uid(),
          characterId: character.id,
          name: "",
          alive: true,
          ghostVote: true,
          alignment: null,
          x: center.x + (Math.random() - 0.5) * 60,
          y: center.y + (Math.random() - 0.5) * 60,
        },
      ],
      reminders: remindersAfterAdding(g, character.id),
    }));
  };

  return (
    <li>
      <Row
        art={
          claimed ? (
            <ReminderArt
              character={character}
              label={character.name}
              size={ROW_ART}
            />
          ) : (
            <CharacterArt character={character} size={ROW_ART} />
          )
        }
        title={
          <>
            {character.name}
            {holders && (
              <span className="font-normal text-neutral-500"> · {holders}</span>
            )}
          </>
        }
        trailing={
          <div className="flex shrink-0 flex-col gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label={m.show}
              title={m.show}
              onClick={() => openShow({ title: "", ids: [character.id] })}
            >
              <MessageCircleMore />
            </Button>
            {hasGame && canAdd && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={traveller ? m.addPlayer : m.addToGrimoire}
                title={traveller ? m.addPlayer : m.addToGrimoire}
                onClick={addToGrimoire}
              >
                {traveller ? <UserPlus /> : <Plus />}
              </Button>
            )}
          </div>
        }
      >
        {character.ability}
      </Row>
    </li>
  );
}
