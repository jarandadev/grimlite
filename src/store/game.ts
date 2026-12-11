"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  CHARACTER_BY_ID,
  charactersOfEdition,
  defaultAlignment,
  IDENTITY_REMINDERS,
  isCharacterReminder,
  reminderText,
  TEAM_ORDER,
  type Alignment,
} from "@/lib/characters";
import { DRUNK, LUNATIC, MARIONETTE, shuffle } from "@/lib/rules";
import { format, messages, type Locale } from "@/i18n";
import legacyEs from "@/data/legacy-es.json";

export type Seat = {
  id: string;
  characterId: string | null;
  name: string;
  alive: boolean;
  ghostVote: boolean;
  /** Alineamiento si difiere del habitual del personaje. */
  alignment: Alignment | null;
  x: number;
  y: number;
};

export type Reminder = {
  id: string;
  /** Personaje del que procede (para el icono). */
  characterId: string;
  /**
   * Etiqueta oficial en inglés (o `key` del personaje si es su ficha como
   * recordatorio); se traduce al mostrarla con `reminderText`.
   */
  label: string;
  /** `false` mientras está en la bandeja inferior. */
  placed: boolean;
  /** Ficha a la que se pegó al soltarlo; la acompaña al moverla. */
  seatId?: string | null;
  x: number;
  y: number;
};

export type Script = {
  id: string;
  name: string;
  characterIds: string[];
};

export type Game = {
  script: Script;
  seats: Seat[];
  reminders: Reminder[];
  bluffs: (string | null)[];
  /** Faroles que se enseñan al Lunático (cree ser el Demonio). */
  lunaticBluffs?: (string | null)[];
  /** Robo de fichas en curso (el móvil pasa de mano en mano). */
  draw?: DrawState;
  /** Votos recibidos por cada jugador nominado (marca de ejecución). */
  executions?: Record<string, number>;
};

/**
 * Pasos del robo: para cada jugador se le pasa el móvil y ve su personaje; al
 * final se devuelve al narrador para que nadie vea el grimorio.
 */
export type DrawStep = "handoff" | "reveal" | "return";

export type DrawState = {
  /** Fichas boca abajo que quedan. */
  pool: string[];
  step: DrawStep;
  /** Personaje recién robado (paso «reveal»), tal y como lo ve el jugador. */
  revealed?: string;
  /** Aldeano que cree ser el Borracho: quien lo robe es el Borracho. */
  drunkCover?: string;
  /** Bueno que cree ser la Marioneta: quien lo robe es la Marioneta. */
  marionetteCover?: string;
  /** Lo que ve quien roba ciertas fichas (el Lunático ve al Demonio). */
  shown?: Record<string, string>;
};

/** Estado del robo, aceptando el formato antiguo (solo la lista de fichas). */
export function drawState(game: Game | null): DrawState | null {
  const draw = game?.draw as DrawState | string[] | undefined;
  if (!draw) return null;
  if (Array.isArray(draw)) return { pool: draw, step: "handoff" };
  // Pasos de versiones anteriores («names», «pick»): se retoma al pasar el móvil.
  const known: DrawStep[] = ["handoff", "reveal", "return"];
  return known.includes(draw.step) ? draw : { ...draw, step: "handoff" };
}

/** Jugador al que le toca robar: el primer asiento sin personaje. */
export function drawingSeatIndex(game: Game) {
  return game.seats.findIndex((s) => s.characterId === null);
}

export type View = { x: number; y: number; scale: number };

export type Settings = {
  /** Duración del temporizador, que se ajusta con +/− en reposo. */
  timerMinutes: number;
  /** Muestra la habilidad de cada personaje al crear la partida. */
  setupAbilities?: boolean;
  /** Idioma elegido; si no hay, el del navegador. */
  locale?: Locale;
};

export type Timer = {
  /** Marca de tiempo de fin si está en marcha. */
  endsAt: number | null;
  /** Tiempo restante cuando está en pausa. */
  remainingMs: number;
};

export type Panel =
  "characters" | "night" | "bluffs" | "cards" | "notes" | null;

type State = {
  game: Game | null;
  past: Game[];
  future: Game[];
  view: View;
  notes: string;
  /** Nombres de jugadores conocidos, para elegirlos rápido en cada partida. */
  roster: string[];
  /** Guiones personalizados guardados, para cambiar entre ellos sin pegarlos. */
  scripts: Script[];
  settings: Settings;
  timer: Timer;
  panel: Panel;
  nightTab: "first" | "other";
  /** Grimorio bloqueado: las fichas no se mueven y arrastrar solo navega. */
  locked: boolean;
  /** Grimorio tapado: sin personajes, recordatorios ni orden nocturno. */
  hidden: boolean;
};

type Actions = {
  /** Aplica un cambio a la partida guardándolo en el historial. */
  update: (fn: (game: Game) => Game) => void;
  /** Igual que `update` pero sin historial (p. ej. durante un arrastre). */
  updateSilently: (fn: (game: Game) => Game) => void;
  /** Guarda una instantánea en el historial (al empezar un arrastre). */
  checkpoint: () => void;
  undo: () => void;
  redo: () => void;
  startGame: (opts: {
    script: Script;
    playerCount: number;
    characterIds: string[];
    names: string[];
    /** Sin robo: cada ficha va directa a un asiento, al azar. */
    deal?: boolean;
  }) => void;
  /** El jugador al que le toca confirma que tiene el móvil: ve su ficha. */
  drawToken: () => void;
  /** Tras ver su ficha: pasa al siguiente jugador o a devolver el móvil. */
  nextDraw: () => void;
  /** El narrador recupera el móvil: termina el robo. */
  finishDraw: () => void;
  endGame: () => void;
  setView: (view: Partial<View>) => void;
  setNotes: (notes: string) => void;
  setRoster: (roster: string[]) => void;
  /** Guarda un guion personalizado (sustituye al que tenga el mismo nombre). */
  saveScript: (script: Script) => void;
  forgetScript: (id: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  setTimer: (t: Timer) => void;
  setPanel: (p: Panel) => void;
  togglePanel: (p: Exclude<Panel, null>) => void;
  toggleLocked: () => void;
  toggleHidden: () => void;
  setNightTab: (tab: "first" | "other") => void;
};

const HISTORY_LIMIT = 150;

export const uid = () => Math.random().toString(36).slice(2, 10);

export const TOKEN_SIZE = 96;
export const REMINDER_SIZE = 76;
/** Distancia a la que un recordatorio se considera pegado a una ficha. */
export const ATTACH_RADIUS = TOKEN_SIZE * 1.1;

/** Posiciones de los asientos en círculo (en coordenadas del mundo). */
export function circlePositions(count: number) {
  const radius = Math.max(220, (count * (TOKEN_SIZE + 48)) / (2 * Math.PI));
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i / count) * 2 * Math.PI;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

/**
 * Vuelve a poner a los jugadores en un círculo regular, en el orden en que
 * están sentados, y los legendarios y lóricos en el centro. Los recordatorios
 * pegados a una ficha se mueven con ella; los sueltos se quedan donde estaban.
 */
export function arrangeInCircle(game: Game): Game {
  const players = seatsInTableOrder(game.seats);
  const extras = game.seats.filter((s) => !isPlayer(s));
  const target = new Map<string, { x: number; y: number }>();
  circlePositions(players.length).forEach((p, i) =>
    target.set(players[i].id, p),
  );
  extras.forEach((s, i) =>
    target.set(s.id, {
      x: (i - (extras.length - 1) / 2) * (TOKEN_SIZE + 24),
      y: 0,
    }),
  );
  // Ficha a la que va pegado cada recordatorio (los guardados antes de
  // recordarla, la más cercana).
  const holder = (r: Reminder) => {
    if (r.seatId !== undefined) return r.seatId;
    let best: { id: string; d: number } | null = null;
    for (const s of game.seats) {
      const d = Math.hypot(s.x - r.x, s.y - r.y);
      if (d < ATTACH_RADIUS && (!best || d < best.d)) best = { id: s.id, d };
    }
    return best?.id ?? null;
  };
  const delta = (seatId: string | null) => {
    const seat = game.seats.find((s) => s.id === seatId);
    const to = seat && target.get(seat.id);
    return seat && to ? { x: to.x - seat.x, y: to.y - seat.y } : null;
  };
  return {
    ...game,
    seats: game.seats.map((s) => ({ ...s, ...target.get(s.id) })),
    reminders: game.reminders.map((r) => {
      const d = r.placed ? delta(holder(r)) : null;
      return d ? { ...r, x: r.x + d.x, y: r.y + d.y } : r;
    }),
  };
}

/**
 * Recordatorios tras poner en juego un personaje a mitad de partida (viajero
 * nuevo, Hechicera del pozo…): sus recordatorios van a la bandeja solo si
 * ninguna ficha lo tenía ya, para no duplicarlos (Mujer escarlata que pasa a
 * Diablillo).
 */
export function remindersAfterAdding(game: Game, characterId: string) {
  if (game.seats.some((s) => s.characterId === characterId))
    return game.reminders;
  // En su sitio del orden nocturno, tras el último que va antes que él.
  const rank = nightRank(characterId);
  const after = game.reminders.findLastIndex(
    (r) => nightRank(r.characterId) <= rank,
  );
  return [
    ...game.reminders.slice(0, after + 1),
    ...remindersFor([characterId]),
    ...game.reminders.slice(after + 1),
  ];
}

/**
 * Posición de un personaje en la bandeja: primero los que despiertan la
 * primera noche, en su orden (lo que se coloca al empezar); después los que
 * solo despiertan las otras noches, en el suyo, y al final los que no
 * despiertan, por tipo.
 */
function nightRank(characterId: string) {
  const c = CHARACTER_BY_ID[characterId];
  if (!c) return Infinity;
  if (c.firstNight) return c.firstNight;
  if (c.otherNight) return 1000 + c.otherNight;
  return 2000 + TEAM_ORDER.indexOf(c.team);
}

/**
 * Recordatorios que necesitan los personajes en juego (más legendarios), en
 * el orden de la noche.
 */
export function remindersFor(characterIds: string[]): Reminder[] {
  const seen = new Set<string>();
  const result: Reminder[] = [];
  const ordered = characterIds
    .map((id, i) => [id, i] as const)
    .sort(([a, i], [b, j]) => nightRank(a) - nightRank(b) || i - j)
    .map(([id]) => id);
  for (const id of ordered) {
    if (seen.has(id)) continue;
    seen.add(id);
    const c = CHARACTER_BY_ID[id];
    if (!c) continue;
    for (const label of [...c.reminders, ...c.remindersGlobal]) {
      result.push({
        id: uid(),
        characterId: id,
        label,
        placed: false,
        x: 0,
        y: 0,
      });
    }
  }
  return result;
}

/**
 * Marca al Borracho o a la Marioneta: pega su recordatorio («Es el Borracho»,
 * «Es la Marioneta») a la ficha del personaje que cree ser, entre la ficha y
 * el centro del círculo.
 */
function markHidden(game: Game, seatId: string, characterId: string): Game {
  const seat = game.seats.find((s) => s.id === seatId);
  const label = IDENTITY_REMINDERS.get(characterId);
  if (!seat || !label) return game;
  const length = Math.hypot(seat.x, seat.y) || 1;
  const offset = (TOKEN_SIZE + REMINDER_SIZE) / 2 + 4;
  const position = {
    x: seat.x - (seat.x / length) * offset,
    y: seat.y - (seat.y / length) * offset,
  };
  const existing = game.reminders.find(
    (r) => r.characterId === characterId && r.label === label && !r.placed,
  );
  const reminder: Reminder = {
    id: existing?.id ?? uid(),
    characterId,
    label,
    placed: true,
    seatId,
    ...position,
  };
  return {
    ...game,
    reminders: existing
      ? game.reminders.map((r) => (r.id === existing.id ? reminder : r))
      : [...game.reminders, reminder],
  };
}

/** Nombre visible de un asiento: el suyo o «Jugador N». */
export function seatLabel(seat: Seat, index: number) {
  return seat.name || format(messages().token.unnamed, { n: index + 1 });
}

export function seatAlignment(seat: Seat): Alignment | null {
  const c = CHARACTER_BY_ID[seat.characterId ?? ""];
  return seat.alignment ?? (c ? defaultAlignment(c.team) : null);
}

/**
 * Personajes en juego tal y como se ven en el grimorio, con quién los lleva:
 * las fichas y los que revela un recordatorio de identidad. Un Borracho que
 * cree ser Enterrador da los dos, Enterrador y Borracho, con el mismo nombre:
 * el orden nocturno le despierta como Enterrador, pero de verdad es el
 * Borracho (lo que se enseña si no hay nada que lo falsee).
 */
export function charactersInPlay(game: Game | null) {
  const holders = new Map<string, string[]>();
  const add = (id: string, name?: string) =>
    holders.set(id, [...(holders.get(id) ?? []), ...(name ? [name] : [])]);
  game?.seats.forEach((s, i) => {
    if (s.characterId)
      add(s.characterId, isPlayer(s) ? seatLabel(s, i) : undefined);
  });
  for (const r of game?.reminders ?? []) {
    if (!r.placed || IDENTITY_REMINDERS.get(r.characterId) !== r.label)
      continue;
    const i = game!.seats.findIndex((s) => s.id === r.seatId);
    add(r.characterId, i >= 0 ? seatLabel(game!.seats[i], i) : undefined);
  }
  return holders;
}

/**
 * Qué une los dos personajes de quien lleva dos: en el Borracho, «cree ser
 * Enterrador» (la ficha que tiene); en el Enterrador, «Es el Borracho» (el
 * recordatorio). Por personaje y nombre, ya en el idioma activo.
 */
export function holderNotes(game: Game | null) {
  const notes: Record<string, Record<string, string>> = {};
  const note = (id: string, name: string, text: string) =>
    (notes[id] = { ...notes[id], [name]: text });
  const m = messages().panel;
  for (const r of game?.reminders ?? []) {
    if (!r.placed || IDENTITY_REMINDERS.get(r.characterId) !== r.label)
      continue;
    const i = game!.seats.findIndex((s) => s.id === r.seatId);
    const seat = game!.seats[i];
    const token = CHARACTER_BY_ID[seat?.characterId ?? ""];
    if (!token || !isPlayer(seat)) continue;
    const name = seatLabel(seat, i);
    note(
      r.characterId,
      name,
      format(r.characterId === DRUNK ? m.believesToBe : m.playingAs, {
        character: token.name,
      }),
    );
    note(token.id, name, reminderText(r));
  }
  return notes;
}

/**
 * Jugadores que llevan más de un personaje en juego (el Borracho y el Aldeano
 * que cree ser): su nombre se marca como aviso.
 */
export function doubledHolders(holders: Map<string, string[]>) {
  const all = [...holders.values()].flat();
  return [...new Set(all.filter((n, i) => all.indexOf(n) !== i))];
}

/**
 * Personajes puestos en el grimorio como recordatorio (faroles, quién dice ser
 * quién, lo inventado para alguien borracho) que no están en juego.
 */
export function claimedCharacters(game: Game | null) {
  const inPlay = charactersInPlay(game);
  return [
    ...new Set(
      (game?.reminders ?? [])
        .filter(
          (r) =>
            r.placed && isCharacterReminder(r) && !inPlay.has(r.characterId),
        )
        .map((r) => r.characterId),
    ),
  ];
}

/**
 * Personajes para los selectores con filtro «Todos / En juego»: los del guion
 * más los que estén en juego sin ser del guion (p. ej. viajeros). «En juego»
 * lleva el nombre de quién los lleva y, aparte, los que están como
 * recordatorio.
 */
export function scriptCharacters(game: Game | null) {
  const script = game?.script ?? DEFAULT_SCRIPT;
  const holders = charactersInPlay(game);
  const inPlay = [...holders.keys()];
  return {
    ids: [
      ...script.characterIds,
      ...inPlay.filter((id) => !script.characterIds.includes(id)),
    ],
    inPlay: game ? inPlay : undefined,
    holders: Object.fromEntries(holders),
    doubled: doubledHolders(holders),
    claimed: claimedCharacters(game),
  };
}

export const DEFAULT_SCRIPT: Script = {
  id: "tb",
  name: "Trouble Brewing",
  characterIds: charactersOfEdition("tb"),
};

export const useGame = create<State & Actions>()(
  persist(
    (set, get) => ({
      game: null,
      past: [],
      future: [],
      view: { x: 0, y: 0, scale: 1 },
      notes: "",
      roster: [],
      scripts: [],
      settings: { timerMinutes: 5 },
      timer: { endsAt: null, remainingMs: 5 * 60_000 },
      panel: null,
      nightTab: "first",
      locked: false,
      hidden: false,

      update: (fn) => {
        const { game, past } = get();
        if (!game) return;
        set({
          game: fn(game),
          past: [...past, game].slice(-HISTORY_LIMIT),
          future: [],
        });
      },
      updateSilently: (fn) => {
        const { game } = get();
        if (game) set({ game: fn(game) });
      },
      checkpoint: () => {
        const { game, past } = get();
        if (game)
          set({ past: [...past, game].slice(-HISTORY_LIMIT), future: [] });
      },
      undo: () => {
        const { game, past, future } = get();
        if (!game || past.length === 0) return;
        set({
          game: past[past.length - 1],
          past: past.slice(0, -1),
          future: [game, ...future],
        });
      },
      redo: () => {
        const { game, past, future } = get();
        if (!game || future.length === 0) return;
        set({
          game: future[0],
          past: [...past, game],
          future: future.slice(1),
        });
      },

      startGame: ({ script, playerCount, characterIds, names, deal }) => {
        // Se roban (cada jugador ve su ficha uno a uno) o se reparten.
        const positions = circlePositions(playerCount);
        // El Borracho no va a la bolsa: en su lugar va un Aldeano al azar de
        // los elegidos, y quien lo robe es el Borracho.
        const townsfolk = characterIds.filter(
          (id) => CHARACTER_BY_ID[id]?.team === "townsfolk",
        );
        const drunkCover = characterIds.includes(DRUNK)
          ? shuffle(townsfolk)[0]
          : undefined;
        // La Marioneta, igual, pero con un bueno cualquiera de los elegidos
        // (ni el Borracho ni su tapadera, ni el Lunático, que ve al Demonio).
        const good = characterIds.filter(
          (id) =>
            ["townsfolk", "outsider"].includes(CHARACTER_BY_ID[id]?.team) &&
            ![DRUNK, LUNATIC, drunkCover].includes(id),
        );
        const marionetteCover = characterIds.includes(MARIONETTE)
          ? shuffle(good)[0]
          : undefined;
        const assigned = shuffle(
          characterIds.filter(
            (id) =>
              !(id === DRUNK && drunkCover) &&
              !(id === MARIONETTE && marionetteCover),
          ),
        );
        // El Lunático ve al Demonio en juego.
        const demon = characterIds.find(
          (id) => CHARACTER_BY_ID[id]?.team === "demon",
        );
        // La Marioneta se sienta junto al Demonio: las fichas van en orden
        // de asiento (al robar y al repartir), así que se cambia su tapadera
        // por la de un vecino del Demonio si no lo es ya.
        if (marionetteCover && demon) {
          const n = playerCount;
          const at = (id: string) => assigned.indexOf(id);
          const k = at(demon);
          const neighbours = [(k + 1) % n, (k - 1 + n) % n];
          if (!neighbours.includes(at(marionetteCover))) {
            const j = neighbours.find((i) => i < assigned.length);
            if (j !== undefined) {
              const c = at(marionetteCover);
              [assigned[c], assigned[j]] = [assigned[j], assigned[c]];
            }
          }
        }
        const shown =
          characterIds.includes(LUNATIC) && demon
            ? { [LUNATIC]: demon }
            : undefined;
        const seats: Seat[] = positions.map((p, i) => ({
          id: uid(),
          // Repartir: las fichas ya barajadas, una por asiento.
          characterId: deal ? (assigned[i] ?? null) : null,
          name: names[i]?.trim() ?? "",
          alive: true,
          ghostVote: true,
          alignment: null,
          x: p.x,
          y: p.y,
        }));
        let game: Game = {
          script,
          seats,
          reminders: remindersFor(characterIds),
          bluffs: [null, null, null],
          draw:
            assigned.length > 0 && !deal
              ? {
                  pool: assigned,
                  step: "handoff",
                  drunkCover,
                  marionetteCover,
                  shown,
                }
              : undefined,
        };
        // Sin robo, quien tiene la tapadera es el Borracho o la Marioneta.
        if (deal) {
          for (const [cover, hidden] of [
            [drunkCover, DRUNK],
            [marionetteCover, MARIONETTE],
          ] as const) {
            const seat = cover && seats.find((s) => s.characterId === cover);
            if (seat) game = markHidden(game, seat.id, hidden);
          }
        }
        set({
          game,
          // La partida anterior queda en el historial: «Deshacer» la recupera.
          past: get().game
            ? [...get().past, get().game!].slice(-HISTORY_LIMIT)
            : [],
          future: [],
          view: { ...get().view, x: 0, y: 0, scale: get().view.scale },
          nightTab: "first",
          // Las notas son de cada partida.
          notes: "",
          // Cada partida empieza con el grimorio desbloqueado y a la vista.
          locked: false,
          hidden: false,
        });
      },

      drawToken: () => {
        const { game } = get();
        const draw = drawState(game);
        if (!game || !draw || draw.pool.length === 0) return;
        const seatIndex = drawingSeatIndex(game);
        if (seatIndex < 0) return;
        // Las fichas ya están barajadas: la primera es tan al azar como otra.
        const [characterId, ...pool] = draw.pool;
        const seatId = game.seats[seatIndex].id;
        let next: Game = {
          ...game,
          seats: game.seats.map((s, i) =>
            i === seatIndex ? { ...s, characterId } : s,
          ),
          draw: {
            ...draw,
            pool,
            step: "reveal",
            revealed: draw.shown?.[characterId] ?? characterId,
          },
        };
        if (characterId === draw.drunkCover)
          next = markHidden(next, seatId, DRUNK);
        if (characterId === draw.marionetteCover)
          next = markHidden(next, seatId, MARIONETTE);
        set({ game: next });
      },
      nextDraw: () => {
        const { game } = get();
        const draw = drawState(game);
        if (!game || !draw) return;
        const more = draw.pool.length > 0 && drawingSeatIndex(game) >= 0;
        set({
          game: {
            ...game,
            draw: {
              ...draw,
              step: more ? "handoff" : "return",
              revealed: undefined,
            },
          },
        });
      },
      finishDraw: () => {
        const { game } = get();
        if (!game) return;
        set({ game: { ...game, draw: undefined } });
      },

      endGame: () => set({ game: null, past: [], future: [] }),

      setView: (view) => set({ view: { ...get().view, ...view } }),
      setNotes: (notes) => set({ notes }),
      setRoster: (roster) => set({ roster }),
      saveScript: (script) =>
        set({
          scripts: [
            ...get().scripts.filter(
              (x) => x.id !== script.id && x.name !== script.name,
            ),
            script,
          ],
        }),
      forgetScript: (id) =>
        set({ scripts: get().scripts.filter((x) => x.id !== id) }),
      setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
      setTimer: (timer) => set({ timer }),
      setPanel: (panel) => set({ panel }),
      togglePanel: (p) => set({ panel: get().panel === p ? null : p }),
      toggleLocked: () => set({ locked: !get().locked }),
      // Tapar cierra el panel abierto: con el grimorio tapado no se abre nada.
      toggleHidden: () =>
        get().hidden
          ? set({ hidden: false })
          : set({ hidden: true, panel: null }),
      setNightTab: (nightTab) => set({ nightTab }),
    }),
    {
      name: "grimoire",
      version: 2,
      migrate: (persisted, version) =>
        version < 2 ? migrateLabels(persisted as Persisted) : persisted,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        game: s.game,
        past: s.past.slice(-30),
        future: s.future.slice(0, 30),
        view: s.view,
        notes: s.notes,
        roster: s.roster,
        scripts: s.scripts,
        settings: s.settings,
        timer: s.timer,
        panel: s.panel,
        nightTab: s.nightTab,
        locked: s.locked,
        hidden: s.hidden,
      }),
    },
  ),
);

type Persisted = { game: Game | null; past?: Game[]; future?: Game[] };

/**
 * Hasta la versión 2 los recordatorios se guardaban ya traducidos al
 * castellano. Ahora se guarda la etiqueta oficial en inglés (o el nombre
 * inglés del personaje para su ficha como recordatorio), que se traduce al
 * mostrarla en el idioma elegido.
 */
function migrateLabels(state: Persisted): Persisted {
  const english = new Map(
    Object.entries(legacyEs.reminders).map(([en, es]) => [es, en]),
  );
  const names = legacyEs.names as Record<string, string>;
  const fix = (game: Game | null): Game | null =>
    game && {
      ...game,
      reminders: game.reminders.map((r) => ({
        ...r,
        label:
          r.label === names[r.characterId]
            ? (CHARACTER_BY_ID[r.characterId]?.key ?? r.label)
            : (english.get(r.label) ?? r.label),
      })),
    };
  return {
    ...state,
    game: fix(state.game),
    past: state.past?.map((g) => fix(g)!),
    future: state.future?.map((g) => fix(g)!),
  };
}

/** Datos derivados de la partida para la cabecera. */
/**
 * Es un jugador (cuenta, vota y puede morir). Los legendarios y lóricos son
 * fichas de la partida, sin asiento.
 */
/**
 * Jugadores en el orden en que están colocados alrededor del círculo (desde
 * arriba y en el sentido del reparto), no en el que se crearon: si el
 * narrador los arrastra a como se sientan, la próxima partida y el robo de
 * fichas siguen ese orden.
 */
export function seatsInTableOrder(seats: Seat[]) {
  const players = seats.filter(isPlayer);
  if (!players.length) return [];
  const cx = players.reduce((sum, s) => sum + s.x, 0) / players.length;
  const cy = players.reduce((sum, s) => sum + s.y, 0) / players.length;
  // Ángulo desde arriba (−π/2), creciente como en `circlePositions`.
  const turn = (s: Seat) =>
    (Math.atan2(s.y - cy, s.x - cx) + (5 * Math.PI) / 2) % (2 * Math.PI);
  return players
    .map((s, i) => ({ s, i, a: turn(s) }))
    .sort((a, b) => a.a - b.a || a.i - b.i)
    .map(({ s }) => s);
}

export function isPlayer(seat: Seat) {
  const team = CHARACTER_BY_ID[seat.characterId ?? ""]?.team;
  return team !== "fabled" && team !== "loric";
}

export function gameStats(game: Game | null) {
  const seats = game?.seats.filter(isPlayer) ?? [];
  const alive = seats.filter((s) => s.alive).length;
  const ghostVotes = seats.filter((s) => !s.alive && s.ghostVote).length;
  return { players: seats.length, alive, ghostVotes };
}
