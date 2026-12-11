"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { getCharacter } from "@/lib/characters";
import { useViewport } from "@/lib/use-viewport";
import { format, t } from "@/i18n";
import { drawState, drawingSeatIndex, useGame } from "@/store/game";
import { CharacterArt } from "@/components/grimoire/token-art";
import { CardTitle, Fullscreen } from "@/components/characters/fullscreen";
import { fitView } from "@/components/grimoire/grimoire-canvas";

/**
 * Robo de fichas en persona: el móvil pasa de mano en mano en orden de asiento.
 * Cada jugador confirma que lo tiene y ve su personaje. Al final se pide
 * devolverlo al narrador, para que el último jugador no vea el grimorio.
 */
export function DrawScreen() {
  const game = useGame((s) => s.game);
  const draw = drawState(game);
  if (!game || !draw) return null;

  const seatIndex = drawingSeatIndex(game);
  const seat = game.seats[seatIndex];
  const name =
    seat?.name || format(t().draw.namePlaceholder, { n: seatIndex + 1 });

  return (
    <Fullscreen>
      <TrapBack />
      {draw.step === "handoff" && <Handoff name={name} />}
      {draw.step === "reveal" && <Reveal characterId={draw.revealed} />}
      {draw.step === "return" && <Return />}
    </Fullscreen>
  );
}

/**
 * Mientras se roba, «atrás» (botón o gesto del móvil) no hace nada: si no,
 * un jugador podría salir de la app o del navegador con el móvil en la mano.
 * Se deja una entrada de más en el historial y, si se vuelve de ella, se repone.
 */
function TrapBack() {
  useEffect(() => {
    const trap = () => {
      if (!history.state?.grimliteDraw)
        history.pushState({ ...history.state, grimliteDraw: true }, "");
    };
    trap();
    window.addEventListener("popstate", trap);
    return () => {
      window.removeEventListener("popstate", trap);
      // Al acabar, se quita la entrada de más: si no, el primer «atrás»
      // después del robo no haría nada.
      if (history.state?.grimliteDraw) history.back();
    };
  }, []);
  return null;
}

/** Pantalla centrada común a todos los pasos. */
function Step({ children }: { children: React.ReactNode }) {
  return (
    <div className="m-auto flex w-full flex-col items-center gap-8 px-6 py-12">
      {children}
    </div>
  );
}

function Handoff({ name }: { name: string }) {
  const m = t().draw;
  return (
    <Step>
      <p className="text-lg text-white/60">{m.passTo}</p>
      <CardTitle>{name}</CardTitle>
      <Button
        size="lg"
        variant="secondary"
        onClick={() => useGame.getState().drawToken()}
      >
        {format(m.ready, { name })}
      </Button>
    </Step>
  );
}

function Reveal({ characterId }: { characterId?: string }) {
  const character = getCharacter(characterId);
  const { width, height } = useViewport();
  const m = t().draw;
  const size = Math.min(width * 0.75, height * 0.5, 440);
  return (
    <Step>
      <CardTitle>{m.reveal}</CardTitle>
      <CharacterArt character={character} size={size} />
      <p
        className="text-center text-sm leading-snug text-white/70 sm:text-base"
        style={{ maxWidth: Math.max(size, 280) }}
      >
        {character?.ability}
      </p>
      <Button
        size="lg"
        variant="secondary"
        onClick={() => useGame.getState().nextDraw()}
      >
        {m.done}
      </Button>
    </Step>
  );
}

function Return() {
  const m = t().draw;
  return (
    <Step>
      <CardTitle>{m.returnTitle}</CardTitle>
      <Button
        size="lg"
        variant="secondary"
        onClick={() => {
          useGame.getState().finishDraw();
          requestAnimationFrame(() => fitView());
        }}
      >
        {m.returnReady}
      </Button>
    </Step>
  );
}
