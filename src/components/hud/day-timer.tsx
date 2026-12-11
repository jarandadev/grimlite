"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Minus, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { t } from "@/i18n";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/lib/use-viewport";
import { BAR_ICONS, FloatingBar, IconButton } from "./icon-button";

/**
 * Temporizador del día: tiempo, play/pausa y reiniciar. Tocar el tiempo
 * despliega +1 / −1 min. Guarda la hora de fin, así sobrevive a recargas.
 * En reposo, +/− cambian la duración, que es a la que vuelve «Reiniciar»;
 * en marcha o en pausa solo añaden o quitan tiempo a la cuenta actual.
 * Al llegar a cero se para solo, vibra y lo avisa; cerrar el aviso lo
 * reinicia.
 */
export function DayTimer() {
  const timer = useGame((s) => s.timer);
  const minutes = useGame((s) => s.settings.timerMinutes);
  const setTimer = useGame((s) => s.setTimer);
  const [now, setNow] = useState(() => Date.now());
  const running = timer.endsAt !== null;
  const duration = minutes * 60_000;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  // Al acabar se para solo. Vibra solo si acaba de pasar (no al recargar).
  useEffect(() => {
    if (!running || timer.endsAt! > now) return;
    if (now - timer.endsAt! < 2000) navigator.vibrate?.([200, 100, 200]);
    setTimer({ endsAt: null, remainingMs: 0 });
  }, [running, now, timer.endsAt, setTimer]);

  const remaining = running
    ? Math.max(0, timer.endsAt! - now)
    : timer.remainingMs;
  const done = remaining === 0;
  const atRest = !running && remaining === duration;
  const m = t().timer;
  const mobile = useIsMobile();

  // −1 no hace nada: en reposo, en la duración mínima; en pausa, en 0:01.
  const minusDisabled =
    (atRest && minutes <= 1) || (!running && !atRest && remaining <= 1000);
  const reset = () => setTimer({ endsAt: null, remainingMs: duration });

  const toggle = () => {
    if (running) setTimer({ endsAt: null, remainingMs: remaining });
    else {
      const ms = remaining > 0 ? remaining : duration;
      setNow(Date.now());
      setTimer({ endsAt: Date.now() + ms, remainingMs: ms });
    }
  };

  const adjust = (deltaMin: number) => {
    if (atRest) {
      const next = Math.min(60, Math.max(1, minutes + deltaMin));
      useGame.getState().setSettings({ timerMinutes: next });
      setTimer({ endsAt: null, remainingMs: next * 60_000 });
      return;
    }
    // En pausa no baja de 1 s: llegar a 0 sin que corra el tiempo sacaría el
    // aviso de «se acabó».
    const ms = Math.max(running ? 0 : 1000, remaining + deltaMin * 60_000);
    setTimer(
      running
        ? { endsAt: Date.now() + ms, remainingMs: ms }
        : { endsAt: null, remainingMs: ms },
    );
  };

  const total = Math.ceil(remaining / 1000);
  const label = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;

  return (
    <FloatingBar className={cn("gap-0", BAR_ICONS)}>
      {/* Ancho de «00:00» aunque se vea «5:00»: al pasar a dos cifras nada
        se mueve. */}
      {mobile ? (
        // Móvil: no caben los botones; tocar el tiempo despliega +1 / −1.
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                aria-label={m.adjust}
                className="h-10 rounded-full px-2 text-base font-semibold tabular-nums max-[359px]:px-1.5 max-[359px]:text-sm"
              />
            }
          >
            <TimeLabel label={label} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            <DropdownMenuItem closeOnClick={false} onClick={() => adjust(1)}>
              <Plus /> {m.plus}
            </DropdownMenuItem>
            <DropdownMenuItem
              closeOnClick={false}
              disabled={minusDisabled}
              onClick={() => adjust(-1)}
            >
              <Minus /> {m.minus}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        // Escritorio: −1 y +1 min a la vista, a los lados; el tiempo solo
        // informa (texto, no botón), con el mismo margen que el botón.
        <>
          <IconButton
            label={m.minus}
            disabled={minusDisabled}
            onClick={() => adjust(-1)}
          >
            <Minus />
          </IconButton>
          <span className="flex h-10 items-center px-2 text-lg font-semibold tabular-nums">
            <TimeLabel label={label} />
          </span>
          <IconButton label={m.plus} onClick={() => adjust(1)}>
            <Plus />
          </IconButton>
        </>
      )}
      <IconButton
        label={running ? m.pause : m.start}
        onClick={toggle}
        active={running}
      >
        {running ? <Pause /> : <Play />}
      </IconButton>
      <IconButton
        label={m.reset}
        disabled={atRest}
        onClick={reset}
      >
        <RotateCcw />
      </IconButton>
      {/* Cualquier forma de cerrarlo reinicia el reloj. */}
      <AlertDialog open={done} onOpenChange={(open) => !open && reset()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.done}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button size="lg" onClick={reset}>
              <RotateCcw /> {m.reset}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FloatingBar>
  );
}

function TimeLabel({ label }: { label: string }) {
  return (
    <span className="grid">
      <span className="invisible col-start-1 row-start-1">00:00</span>
      <span className="col-start-1 row-start-1 text-center">{label}</span>
    </span>
  );
}
