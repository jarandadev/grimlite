import {
  CHARACTER_BY_ID,
  charactersOfEdition,
  SCRIPT_EDITIONS,
} from "@/lib/characters";
import { isPlayer, type Game, type Script } from "@/store/game";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/lib/rules";

/** Ruta de la hoja del guion para los jugadores. */
export const SCRIPT_PATH = "/script";

export type SharedScript = {
  /** Edición oficial («tb», «bmr», «snv»): el enlace la nombra sin listarla. */
  edition: string | null;
  name: string;
  ids: string[];
  /** Jugadores sin contar viajeros, para el reparto (si está entre 5 y 15). */
  players: number | null;
};

/** Ni viajeros ni ids desconocidos en la hoja. */
const onSheet = (id: string) =>
  !!CHARACTER_BY_ID[id] && CHARACTER_BY_ID[id].team !== "traveller";

/**
 * Lo que necesitan saber los jugadores, como en la hoja oficial: el guion y
 * los legendarios o lóricos que se usen. Sin viajeros: si alguno se une, el
 * narrador dice en voz alta quién es (y puede enseñarlo).
 */
export function shareScript(
  script: Script,
  players: number,
  fabled: string[] = [],
): SharedScript {
  const edition = isEdition(script.id) ? script.id : null;
  const ids = [...(edition ? [] : script.characterIds), ...fabled];
  return {
    edition,
    name: script.name,
    ids: [...new Set(ids.filter(onSheet))],
    players: validPlayers(players),
  };
}

/** La hoja de una partida empezada: con sus legendarios y lóricos. */
export function shareGame(game: Game): SharedScript {
  const fabled = game.seats
    .filter((s) => !isPlayer(s) && s.characterId)
    .map((s) => s.characterId!);
  const players = game.seats.filter(
    (s) =>
      isPlayer(s) && CHARACTER_BY_ID[s.characterId ?? ""]?.team !== "traveller",
  ).length;
  return shareScript(game.script, players, fabled);
}

function isEdition(id: string | null) {
  return !!id && (SCRIPT_EDITIONS as readonly string[]).includes(id);
}

function validPlayers(n: number) {
  return n >= MIN_PLAYERS && n <= MAX_PLAYERS ? Math.floor(n) : null;
}

/**
 * Enlace a la hoja: todo va en la consulta (sin servidor). Las ediciones
 * oficiales van por su nombre corto y los ids solo llevan letras, así que se
 * separan con comas sin codificar: el QR queda lo más pequeño posible.
 */
export function scriptUrl(shared: SharedScript, origin: string) {
  const parts = [
    shared.edition
      ? `s=${shared.edition}`
      : `n=${encodeURIComponent(shared.name)}`,
    shared.players ? `p=${shared.players}` : "",
    shared.ids.length ? `c=${shared.ids.join(",")}` : "",
  ].filter(Boolean);
  return `${origin}${SCRIPT_PATH}?${parts.join("&")}`;
}

/** Lee el guion de la consulta; ignora personajes que no existen y viajeros. */
export function parseScriptUrl(
  params: URLSearchParams,
  editionName: (edition: string) => string,
): SharedScript | null {
  const edition = isEdition(params.get("s")) ? params.get("s")! : null;
  const ids = [
    ...(edition ? charactersOfEdition(edition) : []),
    ...(params.get("c") ?? "").split(","),
  ].filter(onSheet);
  if (ids.length === 0) return null;
  return {
    edition,
    name: edition ? editionName(edition) : (params.get("n") ?? ""),
    ids: [...new Set(ids)],
    players: validPlayers(Number(params.get("p"))),
  };
}
