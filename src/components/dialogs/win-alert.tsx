"use client";

import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { winner, type Winner } from "@/lib/rules";
import { useGame } from "@/store/game";
import { useUi } from "@/store/ui";

const winnerOf = (seats: Parameters<typeof winner>[0] | undefined) =>
  seats ? winner(seats) : null;

/**
 * Avisa cuando la partida acaba de cumplir una victoria (`winner`): solo al
 * pasar a ella, no al abrir la app con una partida ya acabada. Si no es el
 * final (p. ej. el Diablillo que se mata y aún no se ha cambiado al Esbirro),
 * «Seguir jugando» lo cierra.
 */
export function WinAlert() {
  const [shown, setShown] = useState<Winner | null>(null);

  useEffect(() => {
    let prev = winnerOf(useGame.getState().game?.seats);
    return useGame.subscribe((s) => {
      const next = winnerOf(s.game?.seats);
      if (next && (next.team !== prev?.team || next.reason !== prev?.reason))
        setShown(next);
      if (!next) setShown(null);
      prev = next;
    });
  }, []);

  const m = t().win;
  return (
    <AlertDialog
      open={shown !== null}
      onOpenChange={(open) => !open && setShown(null)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {shown && (shown.team === "good" ? m.good : m.evil)}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {shown && m[shown.reason]}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="ghost" size="lg" onClick={() => setShown(null)}>
            {m.keepPlaying}
          </Button>
          <Button
            size="lg"
            onClick={() => {
              setShown(null);
              useUi.getState().openSetup();
            }}
          >
            {t().menu.newGame}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
