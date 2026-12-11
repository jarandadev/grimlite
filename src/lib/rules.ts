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

/**
 * La Marioneta tampoco va a la bolsa: su jugador roba un personaje bueno
 * (Aldeano o Forastero) y cree serlo, y se sienta junto al Demonio. Por eso,
 * si está elegida, hace falta un personaje bueno más.
 */
export const MARIONETTE = "marionette";

/** Cambio en el reparto que provoca un personaje (Barón +2 Forasteros…). */
export type Modifier = {
  characterId: string;
  team: keyof Distribution;
  delta: number;
};

export function baseDistribution(players: number): Distribution {
  const p = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players));
  const [townsfolk, outsider, minion, demon] = BASE[p];
  return { townsfolk, outsider, minion, demon };
}

/**
 * Distribución esperada teniendo en cuenta modificadores como el Barón, y qué
 * personaje provoca cada cambio. Si alguno admite varios valores (Padrino,
 * Globero…), la combinación que más se acerca a lo elegido: así solo se avisa
 * si ninguna opción cuadra. Con `pick` se elige cada valor (p. ej. al azar).
 */
export function distributionWithModifiers(
  players: number,
  selected: string[],
  pick?: (options: number[]) => number,
): { distribution: Distribution; modifiers: Modifier[] } {
  const d = baseDistribution(players);
  const counts = countByTeam(selected);
  const sources = selected.filter((id) => OUTSIDER_MODIFIERS[id]);
  // Cada combinación de valores posibles, una por personaje.
  let combos: number[][] = [[]];
  for (const id of sources) {
    const options = pick
      ? [pick(OUTSIDER_MODIFIERS[id])]
      : OUTSIDER_MODIFIERS[id];
    combos = combos.flatMap((c) => options.map((o) => [...c, o]));
  }
  // Los Forasteros no bajan de 0 ni se llevan más Aldeanos de los que hay.
  const clamp = (n: number) => Math.max(-d.outsider, Math.min(d.townsfolk, n));
  const total = (c: number[]) => clamp(c.reduce((a, b) => a + b, 0));
  const chosen = counts.outsider ?? 0;
  const combo = combos.reduce((best, c) =>
    Math.abs(d.outsider + total(c) - chosen) <
    Math.abs(d.outsider + total(best) - chosen)
      ? c
      : best,
  );
  const shift = total(combo);
  const modifiers: Modifier[] = [];
  // Lo que pone cada uno, ya recortado (un Vigormortis sin Forasteros no
  // quita nada).
  let running = 0;
  sources.forEach((id, i) => {
    const before = clamp(running);
    running += combo[i];
    const delta = clamp(running) - before;
    if (delta === 0) return;
    modifiers.push({ characterId: id, team: "outsider", delta });
    modifiers.push({ characterId: id, team: "townsfolk", delta: -delta });
  });
  const distribution = {
    ...d,
    outsider: d.outsider + shift,
    townsfolk: d.townsfolk - shift,
  };
  if (selected.includes(DRUNK)) {
    distribution.townsfolk += 1;
    modifiers.push({ characterId: DRUNK, team: "townsfolk", delta: 1 });
  }
  if (selected.includes(MARIONETTE)) {
    // Un bueno más: Forastero si sobra uno entre los elegidos; si no, Aldeano.
    const team =
      !pick && (counts.outsider ?? 0) > distribution.outsider
        ? "outsider"
        : "townsfolk";
    distribution[team] += 1;
    modifiers.push({ characterId: MARIONETTE, team, delta: 1 });
  }
  return { distribution, modifiers };
}

export function expectedDistribution(
  players: number,
  selected: string[],
  pick?: (options: number[]) => number,
): Distribution {
  return distributionWithModifiers(players, selected, pick).distribution;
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

export type Winner = { team: "good" | "evil"; reason: "demonDead" | "twoAlive" };

/**
 * Las dos victorias generales del juego, sacadas del grimorio: sin Demonio
 * vivo ganan los buenos y con solo dos jugadores vivos, los malvados. Solo
 * cuentan los jugadores (no viajeros, legendarios ni lóricos) y el sudario.
 * Si la Mujer Escarlata sigue viva con 5 o más jugadores vivos al morir el
 * Demonio (4 o más tras su muerte), pasa a serlo: no se avisa. Lo demás
 * (Santo, Alcalde, Gemelo Malvado…) lo anuncia el narrador.
 */
export function winner(
  seats: { alive: boolean; characterId?: string | null }[],
): Winner | null {
  const players = seats.filter((s) => {
    const team = CHARACTER_BY_ID[s.characterId ?? ""]?.team;
    return team && team !== "traveller" && team !== "fabled" && team !== "loric";
  });
  const isDemon = (s: (typeof players)[number]) =>
    CHARACTER_BY_ID[s.characterId ?? ""]?.team === "demon";
  if (!players.some(isDemon)) return null;
  const alive = players.filter((s) => s.alive);
  if (!alive.some(isDemon)) {
    const heir = alive.some((s) => s.characterId === "scarletwoman");
    if (heir && alive.length >= 4) return null;
    return { team: "good", reason: "demonDead" };
  }
  if (alive.length <= 2) return { team: "evil", reason: "twoAlive" };
  return null;
}
