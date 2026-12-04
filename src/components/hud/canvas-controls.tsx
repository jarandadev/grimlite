"use client";

import { Eye, EyeClosed, Lock, LockOpen } from "lucide-react";
import { t } from "@/i18n";
import { useGame } from "@/store/game";
import { IconButton } from "./icon-button";

/**
 * Controles del propio grimorio, al final de la barra de accesos: bloquearlo
 * para navegar sin mover fichas y taparlo (para dejar el móvil sobre la mesa
 * sin que se vea nada secreto). Los dos cambian de icono como un interruptor.
 * Tapado, el ojo es lo único activo de la barra.
 */
export function CanvasControls() {
  const game = useGame((s) => s.game);
  const locked = useGame((s) => s.locked);
  const covered = useGame((s) => s.hidden);
  const toggleLocked = useGame((s) => s.toggleLocked);
  const toggleHidden = useGame((s) => s.toggleHidden);
  if (!game) return null;
  const m = t().canvas;
  return (
    <>
      <IconButton
        side="top"
        label={locked ? m.unlock : m.lock}
        active={locked}
        disabled={covered}
        onClick={toggleLocked}
      >
        {locked ? <Lock /> : <LockOpen />}
      </IconButton>
      <IconButton
        side="top"
        label={covered ? m.unhide : m.hide}
        active={covered}
        onClick={toggleHidden}
      >
        {covered ? <EyeClosed /> : <Eye />}
      </IconButton>
    </>
  );
}
