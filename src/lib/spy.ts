import { fitView } from "@/components/grimoire/grimoire-canvas";
import { useGame } from "@/store/game";
import { useUi } from "@/store/ui";

/** Vista del narrador antes de enseñar el grimorio, para volver a ella. */
let saved: ReturnType<typeof useGame.getState>["view"] | null = null;

/** Enseña el grimorio (al Espía o la Viuda): sin interfaz, solo mirar. */
export function showGrimoire() {
  const game = useGame.getState();
  saved = game.view;
  game.setPanel(null);
  useUi.getState().set({ spyView: true, picker: null, show: null });
  requestAnimationFrame(() => fitView({ bare: true }));
}

/** Vuelve a la vista del narrador tal y como estaba. */
export function hideGrimoire() {
  useUi.getState().set({ spyView: false });
  if (saved) useGame.getState().setView(saved);
  saved = null;
}
