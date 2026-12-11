"use client";

import {
  Axe,
  Users,
  type LucideIcon,
  Menu,
  Plus,
  Info,
  Undo2,
  Redo2,
  Crosshair,
  Orbit,
  QrCode,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { arrangeInCircle, gameStats, useGame } from "@/store/game";
import { useUi } from "@/store/ui";
import { votesRequired } from "@/lib/rules";
import { fitView } from "@/components/grimoire/grimoire-canvas";
import { BAR_ICONS, FloatingBar } from "./icon-button";
import { DayTimer } from "./day-timer";
import { shareGame } from "@/lib/script-link";
import { LanguageSubmenu } from "@/components/language-menu";

/**
 * Cabecera fija en una sola fila: a la izquierda el menú con el estado de la
 * partida en la misma barra; a la derecha el temporizador. Nada aparece ni
 * desaparece. En móviles más estrechos que 375px (360px de muchos Android,
 * 320px de los más pequeños) se aprietan márgenes y, por debajo de 360px,
 * cifras e icono de jugadores, para que «20/20», 10 votos y «60:00» quepan.
 */
export function TopBar() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-1.5 p-3 max-[374px]:gap-1 max-[374px]:p-2 sm:gap-2">
      <AppMenu />
      <DayTimer />
    </div>
  );
}

function AppMenu() {
  const game = useGame((s) => s.game);
  const canUndo = useGame((s) => s.past.length > 0);
  const canRedo = useGame((s) => s.future.length > 0);
  const covered = useGame((s) => s.hidden);
  const anyMarked = useGame(
    (s) => Object.keys(s.game?.executions ?? {}).length > 0,
  );
  const ui = useUi();
  const m = t();

  return (
    <DropdownMenu>
      <FloatingBar className={BAR_ICONS}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label={m.menu.open}
            />
          }
        >
          <Menu />
        </DropdownMenuTrigger>
        {game && <Stats />}
        {game && (
          <span className="hidden border-l border-neutral-200 px-3 text-sm font-medium sm:block">
            {game.script.name}
          </span>
        )}
      </FloatingBar>
      <DropdownMenuContent align="start" className="w-64">
        {/* Tapado, todo sigue en su sitio pero solo compartir el guion,
          idioma y «Acerca de» funcionan (no desvelan nada). */}
        <DropdownMenuItem disabled={covered} onClick={ui.openSetup}>
          <Plus /> {m.menu.newGame}
        </DropdownMenuItem>
        {/* El guion es público: se puede compartir con el grimorio tapado
          (p. ej. con el móvil en la mesa). */}
        <DropdownMenuItem
          disabled={!game}
          onClick={() => game && ui.set({ share: shareGame(game) })}
        >
          <QrCode /> {t().sheet.share}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={covered || !canUndo}
          closeOnClick={false}
          onClick={() => useGame.getState().undo()}
        >
          <Undo2 /> {m.menu.undo}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={covered || !canRedo}
          closeOnClick={false}
          onClick={() => useGame.getState().redo()}
        >
          <Redo2 /> {m.menu.redo}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!game} onClick={() => fitView()}>
          <Crosshair /> {m.menu.recenter}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={covered || !game}
          onClick={() => {
            useGame.getState().update(arrangeInCircle);
            requestAnimationFrame(() => fitView());
          }}
        >
          <Orbit /> {m.menu.arrangeCircle}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={covered || !anyMarked}
          onClick={() =>
            useGame.getState().update((g) => ({ ...g, executions: {} }))
          }
        >
          <Axe /> {m.menu.clearExecutions}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <LanguageSubmenu />
        <DropdownMenuItem onClick={() => ui.set({ aboutOpen: true })}>
          <Info /> {m.menu.about}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Contador, en la barra del menú: solo informa, así que es texto sin botón.
 * Mismo margen a la derecha que arriba y abajo.
 */
function Stats() {
  const game = useGame((s) => s.game);
  const stats = gameStats(game);
  const m = t().stats;
  return (
    <div className="flex items-center gap-2.5 pr-3 pl-1 max-[374px]:gap-1.5 max-[374px]:pr-2">
      <Stat
        icon={Users}
        iconClassName="max-[359px]:hidden"
        label={`${m.alive} / ${m.players}`}
        value={`${stats.alive}/${stats.players}`}
      />
      <Stat icon={Axe} label={m.votes} value={votesRequired(stats.alive)} />
    </div>
  );
}

function Stat({
  icon: Icon,
  iconClassName,
  label,
  value,
}: {
  icon: LucideIcon;
  iconClassName?: string;
  label: string;
  value: number | string;
}) {
  return (
    <span
      aria-label={`${label}: ${value}`}
      title={label}
      className="flex items-center gap-1.5 max-[374px]:gap-1"
    >
      <Icon
        className={cn("size-4 text-neutral-500", iconClassName)}
        aria-hidden
      />
      <span className="text-base font-semibold tabular-nums max-[359px]:text-sm sm:text-lg">
        {value}
      </span>
    </span>
  );
}
