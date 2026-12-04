import { getCharacter } from "@/lib/characters";
import { LUNATIC, shuffle } from "@/lib/rules";
import { t } from "@/i18n";
import { charactersInPlay, useGame, type Game } from "@/store/game";
import { useUi } from "@/store/ui";

export const MAX_BLUFFS = 3;

/** De quién son los faroles: el Demonio o el Lunático (que cree serlo). */
export type BluffSet = "demon" | "lunatic";

const FIELD = { demon: "bluffs", lunatic: "lunaticBluffs" } as const;

/** Faroles elegidos de un juego (sin huecos). */
export function bluffsOf(game: Game | null, set: BluffSet = "demon") {
  return (game?.[FIELD[set]] ?? []).filter((b): b is string => b !== null);
}

/** Hay un Lunático en juego: necesita su propio juego de faroles. */
export function hasLunatic(game: Game | null) {
  return !!game?.seats.some((s) => s.characterId === LUNATIC);
}

/** Posibles faroles: buenos del guion que no están en juego. */
function candidates(game: Game) {
  // El Borracho está en juego aunque su ficha sea la del Aldeano que cree ser.
  const inPlay = charactersInPlay(game);
  return game.script.characterIds.filter((id) => {
    const c = getCharacter(id);
    return (
      c && (c.team === "townsfolk" || c.team === "outsider") && !inPlay.has(id)
    );
  });
}

function setBluffs(set: BluffSet, ids: string[]) {
  useGame.getState().update((g) => ({
    ...g,
    [FIELD[set]]: Array.from({ length: MAX_BLUFFS }, (_, i) => ids[i] ?? null),
  }));
}

/**
 * Abre el selector múltiple de faroles. Con `thenShow` (al ir a enseñarlos sin
 * haberlos elegido), al completar los tres se cierra y los enseña.
 */
export function openBluffPicker(
  set: BluffSet = "demon",
  { thenShow = false }: { thenShow?: boolean } = {},
) {
  const game = useGame.getState().game;
  if (!game) return;
  useUi.getState().openPicker({
    title: set === "lunatic" ? t().bluffs.lunatic : t().bluffs.demon,
    ids: candidates(game),
    multi: {
      selected: bluffsOf(game, set),
      max: MAX_BLUFFS,
      onChange: (ids) => {
        setBluffs(set, ids);
        if (thenShow && ids.length === MAX_BLUFFS) {
          useUi.getState().closePicker();
          useUi.getState().openShow({ title: t().cards.bluffs, ids });
        }
      },
    },
  });
}

/** Elige tres faroles al azar (se deshace desde ☰ como todo). */
export function randomBluffs(set: BluffSet = "demon") {
  const game = useGame.getState().game;
  if (!game) return;
  setBluffs(set, shuffle(candidates(game)).slice(0, MAX_BLUFFS));
}

/** Enseña los faroles; si aún no hay, abre el selector. */
export function showBluffs(set: BluffSet = "demon") {
  const bluffs = bluffsOf(useGame.getState().game, set);
  if (bluffs.length === 0) return openBluffPicker(set, { thenShow: true });
  useUi.getState().openShow({ title: t().cards.bluffs, ids: bluffs });
}
