"use client";

import { useMemo, useState } from "react";
import { Dices, Minus, Plus, Shuffle, QrCode } from "lucide-react";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { CHARACTER_BY_ID, iconPath } from "@/lib/characters";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  countByTeam,
  distributionWithModifiers,
  randomSelection,
  type Modifier,
} from "@/lib/rules";
import { format, t } from "@/i18n";
import {
  DEFAULT_SCRIPT,
  seatsInTableOrder,
  useGame,
  type Script,
} from "@/store/game";
import { PlayerPicker } from "./player-picker";
import { ScriptPicker } from "./script-picker";
import { useUi } from "@/store/ui";
import { shareScript } from "@/lib/script-link";
import {
  CHOICE_GRID,
  CHOICE_LIST,
  CharacterChoice,
} from "@/components/characters/character-choice";
import { SectionLabel } from "@/components/list";
import { fitView } from "@/components/grimoire/grimoire-canvas";

const CORE_TEAMS = ["townsfolk", "outsider", "minion", "demon"] as const;

/**
 * Asientos sin nombre con los que empieza la primera partida: con 7 ya hay
 * información de Esbirros y Demonio, así que se ve casi todo.
 */
const FIRST_GAME_PLAYERS = 7;

/** Creador de partida. Lo demás se ajusta después sobre el grimorio. */
export function SetupDialog() {
  const open = useUi((s) => s.setupOpen);
  const set = useUi((s) => s.set);
  return (
    <Modal
      open={open}
      onOpenChange={(o) => set({ setupOpen: o })}
      className="sm:max-w-3xl"
    >
      {open && <SetupBody onDone={() => set({ setupOpen: false })} />}
    </Modal>
  );
}

function SetupBody({ onDone }: { onDone: () => void }) {
  const game = useGame((s) => s.game);
  const abilities = useGame((s) => s.settings.setupAbilities ?? false);
  const m = t().setup;

  const [script, setScript] = useState<Script>(game?.script ?? DEFAULT_SCRIPT);
  // Lo habitual es repetir grupo: empieza con los jugadores de la anterior,
  // en el orden en que el narrador los dejó colocados en el grimorio.
  const [names, setNames] = useState<string[]>(() =>
    seatsInTableOrder(game?.seats ?? [])
      .map((s) => s.name)
      .filter(Boolean),
  );
  // Asientos sin nombre («Jugador 6»…), para montar una partida rápido sin
  // escribir nombres. Van detrás de los elegidos; también se repiten. La
  // primera vez (sin partida ni nombres guardados) se empieza con 7, para
  // probar la app sin preparar nada.
  const [unnamed, setUnnamed] = useState(() =>
    game
      ? seatsInTableOrder(game.seats).filter((s) => !s.name).length
      : useGame.getState().roster.length === 0
        ? FIRST_GAME_PLAYERS
        : 0,
  );
  const players = names.length + unnamed;
  // Sin personajes elegidos: se eligen a mano o con «Aleatorio».
  const [selected, setSelected] = useState<string[]>([]);
  // Robo o reparto pendiente de confirmar porque la distribución no cuadra.
  const [confirm, setConfirm] = useState<"draw" | "deal" | null>(null);
  const validCount = players >= MIN_PLAYERS && players <= MAX_PLAYERS;

  const reroll = (ids: string[], count: number) =>
    setSelected(randomSelection(ids, Math.max(count, MIN_PLAYERS)));

  // Un nombre nuevo ocupa el primer asiento sin nombre, si lo hay: el total
  // no cambia (se le pone nombre a «Jugador 6»).
  const changePlayers = (next: string[]) => {
    const added = next.length - names.length;
    if (added > 0) setUnnamed((n) => Math.max(0, n - added));
    setNames(next);
  };

  // Los elegidos eran de otro guion: se empieza de cero.
  const changeScript = (next: Script) => {
    setScript(next);
    setSelected([]);
  };

  const { distribution: expected, modifiers } = distributionWithModifiers(
    players,
    selected,
  );
  const counts = countByTeam(selected);
  const coreSelected = CORE_TEAMS.reduce(
    (n, team) => n + (counts[team] ?? 0),
    0,
  );
  const mismatch = CORE_TEAMS.some(
    (team) => (counts[team] ?? 0) !== expected[team],
  );
  // Con el Borracho o la Marioneta hay una ficha más que jugadores (el bueno
  // que cree ser): lo que suman sus cambios, porque los del Barón y demás
  // se compensan.
  const expectedTotal =
    players + modifiers.reduce((n, x) => n + x.delta, 0);
  const countOk = coreSelected === expectedTotal && !mismatch;

  const toggle = (id: string) => {
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  };

  const byTeam = useMemo(
    () =>
      CORE_TEAMS.map((team) => ({
        team,
        ids: script.characterIds.filter(
          (id) => CHARACTER_BY_ID[id]?.team === team,
        ),
      })),
    [script],
  );

  const start = (deal: boolean) => {
    // Recuerda a todos los que juegan para las siguientes partidas.
    const { roster, setRoster } = useGame.getState();
    setRoster([...roster, ...names.filter((n) => !roster.includes(n))]);
    useGame.getState().startGame({
      script,
      playerCount: players,
      characterIds: selected.filter((id) =>
        CORE_TEAMS.includes(CHARACTER_BY_ID[id]?.team as never),
      ),
      names: [...names, ...Array<string>(unnamed).fill("")],
      deal,
    });
    onDone();
    requestAnimationFrame(() => fitView());
  };

  const submit = (mode: "draw" | "deal") =>
    countOk ? start(mode === "deal") : setConfirm(mode);

  const close = () => useUi.getState().set({ setupOpen: false });

  return (
    <>
      <ModalHeader onClose={close}>{t().menu.newGame}</ModalHeader>

      <ModalBody className="flex flex-col gap-6">
        {/* Guion */}
        <section className="flex flex-col gap-2">
          {/* Compartir ya aquí: los jugadores leen la hoja mientras roban. */}
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>{m.script}</SectionTitle>
            <Button
              variant="ghost"
              onClick={() =>
                useUi.getState().set({ share: shareScript(script, players) })
              }
            >
              <QrCode /> {t().sheet.shareShort}
            </Button>
          </div>
          <ScriptPicker value={script} onChange={changeScript} />
        </section>

        {/* Jugadores */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle count={players} ok={validCount}>
              {m.playerCount}
            </SectionTitle>
            {/* + suma asientos sin nombre («Jugador N»); − quita el último
              jugador: primero los sin nombre y después el último elegido. */}
            <div className="flex items-center gap-1">
              <Button
                variant="secondary"
                size="icon"
                aria-label={t().players.removeUnnamed}
                disabled={players === 0}
                onClick={() =>
                  unnamed > 0
                    ? setUnnamed((n) => n - 1)
                    : setNames((list) => list.slice(0, -1))
                }
              >
                <Minus />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label={t().players.addUnnamed}
                disabled={players >= MAX_PLAYERS}
                onClick={() => setUnnamed((n) => n + 1)}
              >
                <Plus />
              </Button>
            </div>
          </div>
          <PlayerPicker
            value={names}
            unnamed={unnamed}
            onChange={changePlayers}
            onRemoveUnnamed={() => setUnnamed((n) => n - 1)}
          />
        </section>

        {/* Personajes */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle
              count={`${coreSelected}/${expectedTotal}`}
              ok={countOk}
            >
              {m.characters}
            </SectionTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                disabled={selected.length === 0}
                onClick={() => setSelected([])}
              >
                {t().common.clear}
              </Button>
              <Button
                variant="secondary"
                onClick={() => reroll(script.characterIds, players)}
              >
                <Dices /> {t().common.random}
              </Button>
            </div>
          </div>
          <Label className="gap-2 self-start font-normal text-neutral-600">
            <Switch
              checked={abilities}
              onCheckedChange={(v) =>
                useGame.getState().setSettings({ setupAbilities: v })
              }
            />
            {m.abilities}
          </Label>
          {byTeam.map(({ team, ids }) =>
            ids.length === 0 ? null : (
              <div key={team}>
                {/* Subtítulo de equipo, como en todas partes, con cuántos
                    tocan (en ámbar si no cuadra). */}
                <SectionLabel team={team} className="mt-1 mb-1.5">
                  {t().teams[team]}{" "}
                  <span
                    className={cn(
                      "tabular-nums",
                      (counts[team] ?? 0) !== expected[team]
                        ? "text-amber-700"
                        : "text-neutral-400",
                    )}
                  >
                    {counts[team] ?? 0}/{expected[team]}
                  </span>
                  <ModifierHints
                    modifiers={modifiers.filter((x) => x.team === team)}
                  />
                </SectionLabel>
                <div className={abilities ? CHOICE_LIST : CHOICE_GRID}>
                  {ids.map((id) => (
                    <CharacterChoice
                      key={id}
                      character={CHARACTER_BY_ID[id]}
                      on={selected.includes(id)}
                      withAbility={abilities}
                      onClick={() => toggle(id)}
                    />
                  ))}
                </div>
              </div>
            ),
          )}
        </section>
      </ModalBody>

      {/* En una fila también en el móvil: apilados ocupaban demasiado del
        creador. La principal a la derecha y ocupa lo que sobra. */}
      <ModalFooter className="flex-row-reverse items-center sm:justify-start">
        <Button
          size="lg"
          className="min-w-0 flex-1 sm:flex-none"
          disabled={!validCount}
          onClick={() => submit("draw")}
        >
          <Shuffle /> {t().draw.start}
        </Button>
        {/* Sin pasar el móvil: el narrador reparte las fichas físicas o ya
          sabe qué tiene cada uno. */}
        <Button
          variant="ghost"
          size="lg"
          disabled={!validCount}
          onClick={() => submit("deal")}
        >
          {t().draw.deal}
        </Button>
      </ModalFooter>

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.mismatchTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {format(m.mismatchText, { n: players })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="ghost" size="lg" onClick={() => setConfirm(null)}>
              {m.review}
            </Button>
            <Button
              size="lg"
              onClick={() => {
                setConfirm(null);
                start(confirm === "deal");
              }}
            >
              {m.continue}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * Por qué cambia lo que toca de un tipo: el icono del personaje que lo
 * provoca y cuánto (Barón +2 en Forasteros y −2 en Aldeanos).
 */
function ModifierHints({ modifiers }: { modifiers: Modifier[] }) {
  return modifiers.map(({ characterId, delta }) => {
    const character = CHARACTER_BY_ID[characterId];
    return (
      <span
        key={characterId}
        className="ml-1.5 inline-flex items-center gap-0.5 align-middle text-neutral-400 tabular-nums"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={iconPath(character)}
          alt={character.name}
          title={character.name}
          className="-my-1 size-5"
        />
        {delta > 0 ? `+${delta}` : `−${-delta}`}
      </span>
    );
  });
}

/** Título de apartado con un contador opcional (en ámbar si no es válido). */
function SectionTitle({
  children,
  count,
  ok = true,
}: {
  children: React.ReactNode;
  count?: number | string;
  ok?: boolean;
}) {
  return (
    <h3 className="flex items-baseline gap-2 text-base font-semibold tracking-tight">
      {children}
      {count !== undefined && (
        <span
          className={cn(
            "text-sm font-medium tabular-nums",
            ok ? "text-neutral-400" : "text-amber-700",
          )}
        >
          {count}
        </span>
      )}
    </h3>
  );
}
