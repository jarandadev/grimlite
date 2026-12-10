import {
  CHARACTER_BY_ID,
  isCharacterReminder,
  reminderKey,
  type Team,
} from "./characters";

export type Distribution = Record<
  "townsfolk" | "outsider" | "minion" | "demon",
  number
>;

const BASE: Record<number, [number, number, number, number]> = {
  5: [3, 0, 1, 1],
  6: [3, 1, 1, 1],
  7: [5, 0, 1, 1],
  8: [5, 1, 1, 1],
  9: [5, 2, 1, 1],
  10: [7, 0, 2, 1],
  11: [7, 1, 2, 1],
  12: [7, 2, 2, 1],
  13: [9, 0, 3, 1],
  14: [9, 1, 3, 1],
  15: [9, 2, 3, 1],
};

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 15;

/**
 * Cambios de Forasteros que provocan algunos personajes: los valores que
 * admite cada uno (el Padrino, −1 o +1; el Globero, 0 o +1…).
 */
const OUTSIDER_MODIFIERS: Record<string, number[]> = {
  baron: [2],
  fanggu: [1],
  vigormortis: [-1],
  godfather: [-1, 1],
  balloonist: [0, 1],
  hermit: [-1, 0],
};

/** Cambios de Forasteros posibles con estos personajes (todas las sumas). */
export function outsiderDeltas(selected: string[]): number[] {
  let sums = [0];
  for (const id of selected) {
    const options = OUTSIDER_MODIFIERS[id];
    if (!options) continue;
    sums = [...new Set(sums.flatMap((a) => options.map((b) => a + b)))];
  }
  return sums.sort((a, b) => a - b);
}

/**
 * El Borracho no va a la bolsa: su jugador roba un Aldeano y cree serlo. Por
 * eso, si está elegido, hace falta un Aldeano más.
 */
export const DRUNK = "drunk";

/**
 * El Lunático cree ser el Demonio: al robar ve la ficha del Demonio en juego,
 * aunque en el grimorio sigue siendo el Lunático.
 */
export const LUNATIC = "lunatic";

export function baseDistribution(players: number): Distribution {
  const p = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players));
  const [townsfolk, outsider, minion, demon] = BASE[p];
  return { townsfolk, outsider, minion, demon };
}

/**
 * Distribución esperada teniendo en cuenta modificadores como el Barón. Si
 * admiten varios valores (Padrino, Globero…), la que más se acerca a los
 * Forasteros elegidos: así solo se avisa si ninguna opción cuadra.
 */
export function expectedDistribution(
  players: number,
  selected: string[],
  pick?: (options: number[]) => number,
): Distribution {
  const d = baseDistribution(players);
  const drunk = selected.includes(DRUNK) ? 1 : 0;
  const options = outsiderDeltas(selected).map((delta) =>
    Math.max(-d.outsider, Math.min(d.townsfolk, delta)),
  );
  const chosen = countByTeam(selected).outsider ?? 0;
  const shift = pick
    ? pick(options)
    : options.reduce((best, o) =>
        Math.abs(d.outsider + o - chosen) < Math.abs(d.outsider + best - chosen)
          ? o
          : best,
      );
  return {
    ...d,
    outsider: d.outsider + shift,
    townsfolk: d.townsfolk - shift + drunk,
  };
}

export function countByTeam(ids: string[]) {
  const counts: Partial<Record<Team, number>> = {};
  for (const id of ids) {
    const team = CHARACTER_BY_ID[id]?.team;
    if (team) counts[team] = (counts[team] ?? 0) + 1;
  }
  return counts;
}

/** Votos necesarios para que una nominación lleve a ejecución. */
export function votesRequired(alive: number) {
  return Math.ceil(alive / 2);
}

/** Jugador que sería ejecutado: el único con más votos (con empate, nadie). */
export function executionLeader(marks: Record<string, number> | undefined) {
  let leader: string | null = null;
  let max = 0;
  for (const [seatId, votes] of Object.entries(marks ?? {})) {
    if (votes > max) {
      max = votes;
      leader = seatId;
    } else if (votes === max) leader = null;
  }
  return leader;
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Selección aleatoria válida de personajes para un guion. */
export function randomSelection(
  scriptIds: string[],
  players: number,
): string[] {
  const pool = (team: Team) =>
    shuffle(scriptIds.filter((id) => CHARACTER_BY_ID[id]?.team === team));
  const base = baseDistribution(players);
  const minions = pool("minion").slice(0, base.minion);
  const demons = pool("demon").slice(0, base.demon);
  // Si el cambio de Forasteros admite varios valores, uno al azar.
  const d = expectedDistribution(
    players,
    [...minions, ...demons],
    (o) => shuffle(o)[0],
  );
  const outsiders = pool("outsider").slice(0, d.outsider);
  const townsfolk = d.townsfolk + (outsiders.includes(DRUNK) ? 1 : 0);
  return [
    ...pool("townsfolk").slice(0, townsfolk),
    ...outsiders,
    ...minions,
    ...demons,
  ];
}

export { shuffle };

/** Estado de un jugador que cambia cómo se le despierta de noche. */
export type SeatStatus =
  "dead" | "noAbility" | "drunk" | "poisoned" | "sober" | "safe" | "hasAbility";

/**
 * Recordatorios que cambian el estado de quien los lleva, en el orden en que
 * se muestran: primero lo que más cambia (muerto, sin habilidad), después lo
 * que la estropea (borracho, envenenado) y al final lo que protege.
 */
const STATUS_LABELS: [SeatStatus, string[]][] = [
  // «Muerto» del Diablillo y demás asesinos: ha muerto esta noche.
  ["dead", ["Dead"]],
  // La Marioneta cree ser un Aldeano, pero no tiene esa habilidad.
  ["noAbility", ["No Ability", "Is The Marionette"]],
  ["drunk", ["Drunk", "Is The Drunk", "Drunk 1", "Drunk 2", "Drunk 3"]],
  ["poisoned", ["Poisoned"]],
  // Barista: anula borracho y envenenado.
  ["sober", ["Sober & Healthy"]],
  ["safe", ["Safe", "Cannot Die"]],
  // Esbirro muerto por el Vigormortis o resucitado por el Coleccionista.
  ["hasAbility", ["Has Ability"]],
];
const EVERYONE_DRUNK = reminderKey("Everyone Is Drunk");
const STATUS_BY_LABEL = new Map(
  STATUS_LABELS.flatMap(([status, labels]) =>
    labels.map((l) => [reminderKey(l), status] as const),
  ),
);

/**
 * Estado de un jugador según si está muerto y los recordatorios pegados a su
 * ficha (p. ej. borracho: su habilidad no funciona y, si es de información,
 * recibe la falsa).
 */
export function seatStatuses(
  seat: { id: string; alive: boolean; characterId?: string | null },
  reminders: {
    characterId: string;
    label: string;
    placed: boolean;
    seatId?: string | null;
  }[],
): SeatStatus[] {
  const found = new Set<SeatStatus>(seat.alive ? [] : ["dead"]);
  for (const r of reminders) {
    // Las fichas de personaje como recordatorio son anotaciones (quién dice
    // ser quién, faroles…): no cambian nada, aunque la del Borracho se llame
    // igual que el recordatorio «Borracho».
    if (isCharacterReminder(r)) continue;
    const status = STATUS_BY_LABEL.get(reminderKey(r.label));
    if (status && r.placed && r.seatId === seat.id) found.add(status);
    // Juglar: todos borrachos menos él y los viajeros, esté donde esté.
    if (
      r.placed &&
      reminderKey(r.label) === EVERYONE_DRUNK &&
      seat.characterId !== r.characterId &&
      CHARACTER_BY_ID[seat.characterId ?? ""]?.team !== "traveller"
    )
      found.add("drunk");
  }
  if (found.has("sober")) {
    found.delete("drunk");
    found.delete("poisoned");
  }
  return STATUS_LABELS.map(([status]) => status).filter((s) => found.has(s));
}

/**
 * Personajes que despiertan (o cuyo paso nocturno ocurre) estando muertos:
 * el Guardián de Cuervos y la Sabia la noche que mueren, el Zombuul que
 * parece muerto, y los que se activan al morir (Barbero, Granjero…).
 */
const WAKES_WHEN_DEAD = new Set([
  "ravenkeeper",
  "sage",
  "zombuul",
  "moonchild",
  "sweetheart",
  "barber",
  "banshee",
  "farmer",
  "hatter",
  "plaguedoctor",
]);

/**
 * Si un jugador ya no despierta de noche: muerto, salvo los que actúan al
 * morir y los que conservan la habilidad (Esbirros del Vigormortis).
 */
export function sleepsForGood(
  statuses: SeatStatus[],
  characterId?: string | null,
) {
  return (
    statuses.includes("dead") &&
    !statuses.includes("hasAbility") &&
    !WAKES_WHEN_DEAD.has(characterId ?? "")
  );
}
