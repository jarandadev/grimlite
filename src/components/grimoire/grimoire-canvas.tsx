"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  useGame,
  isPlayer,
  seatLabel,
  TOKEN_SIZE,
  REMINDER_SIZE,
  type Seat,
} from "@/store/game";
import { useUi } from "@/store/ui";
import { cn } from "@/lib/utils";
import {
  bottomSpace,
  isMobileWidth,
  SIDE_PANEL_SPACE,
} from "@/lib/use-viewport";
import { NIGHT_ORDER } from "@/lib/characters";
import { executionLeader } from "@/lib/rules";
import { attachedSeatAt, dragReminder, startDrag } from "@/lib/drag";
import { SeatBadges, SeatToken } from "./seat-token";
import { ReminderToken } from "./reminder-token";
import { SeatMenu } from "./seat-menu";
import { ReminderDelete } from "./reminder-delete";

const MIN_SCALE = 0.3;
const MAX_SCALE = 2.5;

/** Ficha tocada: el jugador abre su menú; el recordatorio, solo su ✕. */
type MenuState =
  | { kind: "seat"; id: string; anchor: HTMLElement }
  | { kind: "reminder"; id: string; anchor: HTMLElement }
  | null;

export function clampScale(s: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));
}

/** Zoom manteniendo fijo el punto (px, py) relativo al centro de la pantalla. */
export function zoomAt(factor: number, px = 0, py = 0) {
  const { view, setView } = useGame.getState();
  const scale = clampScale(view.scale * factor);
  const k = scale / view.scale;
  setView({ scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k });
}

/**
 * Ajusta zoom y posición para que todas las fichas quepan en pantalla. Con
 * `bare`, sin reservar sitio para las barras (al enseñar el grimorio).
 */
export function fitView({ bare = false }: { bare?: boolean } = {}) {
  const { game, setView } = useGame.getState();
  if (!game || game.seats.length === 0) {
    setView({ x: 0, y: 0, scale: 1 });
    return;
  }
  const xs = game.seats.map((s) => s.x);
  const ys = game.seats.map((s) => s.y);
  const minX = Math.min(...xs) - TOKEN_SIZE / 2;
  const maxX = Math.max(...xs) + TOKEN_SIZE / 2;
  const minY = Math.min(...ys) - TOKEN_SIZE / 2;
  const maxY = Math.max(...ys) + TOKEN_SIZE / 2 + 28; // nombre bajo la ficha
  // Hueco libre entre la cabecera y la zona inferior (`bottomSpace`: en
  // móvil y tablet, bandeja sobre los accesos). En escritorio, el panel
  // lateral abierto ocupa la derecha.
  const mobile = isMobileWidth();
  const top = bare ? 24 : 76;
  const bottom = bare ? 24 : bottomSpace();
  const right =
    !bare && !mobile && useGame.getState().panel ? SIDE_PANEL_SPACE : 0;
  const availW = window.innerWidth - right - (mobile ? 24 : 96);
  const availH = window.innerHeight - top - bottom;
  const scale = clampScale(
    Math.min(1.25, availW / (maxX - minX), availH / (maxY - minY)),
  );
  // Centrado en la pantalla, como con el panel cerrado; si quedaría debajo
  // del panel, se aparta a la izquierda solo lo justo (no al centro del
  // hueco, que lo dejaba descolgado a la izquierda).
  const margin = mobile ? 12 : 48;
  const halfW = ((maxX - minX) / 2) * scale;
  // Nunca más allá del borde izquierdo: en una tablet estrecha con el panel
  // abierto, el grimorio a la escala mínima no cabe en el hueco y se salía.
  const shift = Math.max(
    12 + halfW - window.innerWidth / 2,
    Math.min(0, window.innerWidth / 2 - right - margin - halfW),
  );
  setView({
    scale,
    x: -((minX + maxX) / 2) * scale + shift,
    y: -((minY + maxY) / 2) * scale + (top - bottom) / 2,
  });
}

const LONG_PRESS_MS = 550;

/** Mata o revive a un jugador (al revivir recupera su voto fantasma). */
function toggleAlive(seatId: string) {
  const seat = useGame.getState().game?.seats.find((s) => s.id === seatId);
  if (!seat || !isPlayer(seat)) return;
  useGame.getState().update((g) => ({
    ...g,
    seats: g.seats.map((s) =>
      s.id === seatId
        ? { ...s, alive: !s.alive, ghostVote: s.alive ? s.ghostVote : true }
        : s,
    ),
  }));
}

export function GrimoireCanvas() {
  const game = useGame((s) => s.game);
  const view = useGame((s) => s.view);
  const nightTab = useGame((s) => s.nightTab);
  const locked = useGame((s) => s.locked);
  const spy = useUi((s) => s.spyView);
  const covered = useGame((s) => s.hidden);
  const [menu, setMenu] = useState<MenuState>(null);
  const attachSeatId = useUi((s) => s.reminderDrag?.seatId ?? null);
  const draggingId = useUi((s) => s.reminderDrag?.id ?? null);
  const pointerType = useRef("mouse");
  const leader = executionLeader(game?.executions);
  const ref = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; cx: number; cy: number } | null>(null);
  // Dedo que está sobre una ficha (táctil): si otro dedo toca el fondo, entra
  // en el pellizco en lugar de seguir arrastrando la ficha.
  const tokenPointer = useRef<{ id: number; x: number; y: number } | null>(
    null,
  );

  // Rueda del ratón / gesto del trackpad: zoom alrededor del cursor.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setMenu((m) => (m?.kind === "reminder" ? null : m));
      const px = e.clientX - window.innerWidth / 2;
      const py = e.clientY - window.innerHeight / 2;
      const delta = e.ctrlKey ? e.deltaY * 2.5 : e.deltaY;
      zoomAt(Math.exp(-delta * 0.0015), px, py);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Orden de despertar de los personajes en juego para la pestaña activa.
  const nightIndex = useMemo(() => {
    const map = new Map<string, number>();
    if (!game) return map;
    // Solo los vivos llevan número: así no quedan huecos al morir alguien.
    const inPlay = new Set(
      game.seats.filter((s) => s.alive).map((s) => s.characterId),
    );
    let n = 0;
    for (const id of NIGHT_ORDER[nightTab]) {
      if (inPlay.has(id)) map.set(id, ++n);
    }
    return map;
  }, [game, nightTab]);

  const onBackgroundDown = (e: React.PointerEvent) => {
    // Tocar fuera de un recordatorio elegido lo suelta (su ✕ ya no vale).
    setMenu((m) => (m?.kind === "reminder" ? null : m));
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // Un dedo ya estaba sobre una ficha: los dos forman el pellizco.
    const held = tokenPointer.current;
    if (held && held.id !== e.pointerId && !pointers.current.has(held.id))
      pointers.current.set(held.id, { x: held.x, y: held.y });
    try {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      // El puntero ya no está activo: se sigue sin capturarlo.
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        cx: (a.x + b.x) / 2,
        cy: (a.y + b.y) / 2,
      };
    }
  };

  const onBackgroundMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const { view, setView } = useGame.getState();
      setView({
        x: view.x + (cx - pinch.current.cx),
        y: view.y + (cy - pinch.current.cy),
      });
      zoomAt(
        dist / pinch.current.dist,
        cx - window.innerWidth / 2,
        cy - window.innerHeight / 2,
      );
      pinch.current = { dist, cx, cy };
      return;
    }
    const { view, setView } = useGame.getState();
    setView({ x: view.x + e.clientX - prev.x, y: view.y + e.clientY - prev.y });
  };

  const onBackgroundUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  /**
   * Con el grimorio bloqueado, tocar una ficha abre su menú y arrastrar sobre
   * ella navega (el evento sube al fondo): nada se mueve sin querer.
   */
  const tapOnly = (e: React.PointerEvent, open: () => void) => {
    pointerType.current = e.pointerType;
    startDrag(e, { onEnd: (moved) => !moved && open() });
  };

  /**
   * Otro dedo ya está en la pantalla (sobre una ficha o el fondo): este se
   * suma al pellizco en vez de arrastrar o abrir la ficha que toca. El evento
   * sigue hasta el fondo, que lleva el pellizco.
   */
  const joinsPinch = (e: React.PointerEvent) =>
    e.pointerType !== "mouse" &&
    (tokenPointer.current !== null || pointers.current.size > 0);

  const dragSeat = (e: React.PointerEvent, seat: Seat) => {
    // Enseñando o tapando el grimorio: solo se mira (el gesto navega).
    if (useUi.getState().spyView || useGame.getState().hidden) return;
    if (joinsPinch(e)) return;
    const anchor = e.currentTarget as HTMLElement;
    if (useGame.getState().locked)
      return tapOnly(e, () => setMenu({ kind: "seat", id: seat.id, anchor }));
    e.stopPropagation();
    const { updateSilently, checkpoint } = useGame.getState();
    const scale = useGame.getState().view.scale;
    const start = { x: seat.x, y: seat.y };
    // Solo la acompañan los recordatorios que se soltaron sobre ella. Los
    // guardados antes de recordar la ficha usan la más cercana.
    const attached = (useGame.getState().game?.reminders ?? [])
      .filter(
        (r) =>
          r.placed &&
          (r.seatId !== undefined
            ? r.seatId === seat.id
            : attachedSeatAt(r.x, r.y) === seat.id),
      )
      .map((r) => ({ id: r.id, x: r.x, y: r.y }));
    pointerType.current = e.pointerType;
    // En táctil, mantener pulsada la ficha mata o revive al jugador.
    let longPressed = false;
    const timer =
      e.pointerType === "mouse"
        ? undefined
        : setTimeout(() => {
            longPressed = true;
            navigator.vibrate?.(30);
            toggleAlive(seat.id);
          }, LONG_PRESS_MS);
    // Si otro dedo toca la pantalla, es un pellizco para navegar: ni mata
    // (el dedo quieto sobre la ficha), ni la arrastra, ni abre su menú.
    let multi = false;
    const onOtherDown = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) return;
      multi = true;
      clearTimeout(timer);
    };
    window.addEventListener("pointerdown", onOtherDown, true);
    if (e.pointerType !== "mouse")
      tokenPointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    let dragging = false;
    startDrag(e, {
      onStart: () => {
        clearTimeout(timer);
        if (multi) return;
        dragging = true;
        checkpoint();
        setMenu(null);
      },
      onMove: (dx, dy, ev) => {
        if (tokenPointer.current?.id === ev.pointerId)
          tokenPointer.current = {
            id: ev.pointerId,
            x: ev.clientX,
            y: ev.clientY,
          };
        if (multi || !dragging) return;
        const ox = dx / scale;
        const oy = dy / scale;
        updateSilently((g) => ({
          ...g,
          seats: g.seats.map((s) =>
            s.id === seat.id ? { ...s, x: start.x + ox, y: start.y + oy } : s,
          ),
          reminders: g.reminders.map((r) => {
            const a = attached.find((x) => x.id === r.id);
            return a ? { ...r, x: a.x + ox, y: a.y + oy } : r;
          }),
        }));
      },
      onEnd: (moved) => {
        clearTimeout(timer);
        window.removeEventListener("pointerdown", onOtherDown, true);
        if (tokenPointer.current?.id === e.pointerId)
          tokenPointer.current = null;
        if (!moved && !longPressed && !multi)
          setMenu({ kind: "seat", id: seat.id, anchor });
      },
    });
  };

  const startReminderDrag = (e: React.PointerEvent, id: string) => {
    if (useUi.getState().spyView) return;
    if (joinsPinch(e)) return;
    const anchor = e.currentTarget as HTMLElement;
    if (useGame.getState().locked)
      return tapOnly(e, () => setMenu({ kind: "reminder", id, anchor }));
    e.stopPropagation();
    const rect = anchor.getBoundingClientRect();
    dragReminder(e, id, {
      offsetX: e.clientX - (rect.left + rect.width / 2),
      offsetY: e.clientY - (rect.top + rect.height / 2),
      onStart: () => setMenu(null),
      onTap: () => setMenu({ kind: "reminder", id, anchor }),
    });
  };

  return (
    <>
      <div
        ref={ref}
        className="grimoire-canvas absolute inset-0 overflow-hidden select-none"
        onPointerDown={onBackgroundDown}
        onPointerMove={onBackgroundMove}
        onPointerUp={onBackgroundUp}
        onPointerCancel={onBackgroundUp}
      >
        {game && (
          <div
            className="absolute top-1/2 left-1/2 h-0 w-0"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            }}
          >
            {game.reminders
              .filter((r) => r.placed && !covered)
              .map((r) => (
                <div
                  key={r.id}
                  className={cn(
                    "absolute touch-none",
                    locked
                      ? "cursor-pointer"
                      : "cursor-grab active:cursor-grabbing",
                    r.id === draggingId && "invisible",
                    menu?.kind === "reminder" &&
                      menu.id === r.id &&
                      "rounded-full outline-3 outline-offset-2 outline-neutral-900",
                  )}
                  style={{
                    left: r.x - REMINDER_SIZE / 2,
                    top: r.y - REMINDER_SIZE / 2,
                    zIndex: 2,
                  }}
                  data-token
                  onPointerDown={(e) => startReminderDrag(e, r.id)}
                >
                  <ReminderToken reminder={r} />
                </div>
              ))}
            {game.seats.map((seat) => (
              <div
                key={seat.id}
                className={cn(
                  "absolute touch-none",
                  locked
                    ? "cursor-pointer"
                    : "cursor-grab active:cursor-grabbing",
                )}
                style={{
                  left: seat.x - TOKEN_SIZE / 2,
                  top: seat.y - TOKEN_SIZE / 2,
                  zIndex: 1,
                }}
                data-token
                onPointerDown={(e) => dragSeat(e, seat)}
                onContextMenu={(e) => {
                  // Clic derecho (ratón) = mantener pulsado (táctil).
                  e.preventDefault();
                  if (
                    pointerType.current === "mouse" &&
                    !locked &&
                    !spy &&
                    !covered
                  )
                    toggleAlive(seat.id);
                }}
              >
                <SeatToken
                  seat={seat}
                  covered={covered}
                  highlight={attachSeatId === seat.id}
                />
              </div>
            ))}
            {/* Insignias por encima de los recordatorios: nunca quedan tapadas. */}
            {game.seats.map((seat) => (
              <div
                key={`badges-${seat.id}`}
                className="pointer-events-none absolute"
                style={{
                  left: seat.x - TOKEN_SIZE / 2,
                  top: seat.y - TOKEN_SIZE / 2,
                  zIndex: 3,
                }}
              >
                <SeatBadges
                  seat={seat}
                  // Los jugadores sin nombre llevan «Jugador N», como en su
                  // menú; legendarios y lóricos, ninguno.
                  label={isPlayer(seat) ? seatLabel(game.seats, seat) : undefined}
                  execution={game.executions?.[seat.id]}
                  executionLeader={leader === seat.id}
                  nightNumber={
                    seat.alive && !spy && !covered
                      ? nightIndex.get(seat.characterId ?? "")
                      : undefined
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Fuera del lienzo: los eventos de un portal suben por el árbol de React
        y, dentro, moverían el grimorio al tocar el menú. */}
      {menu?.kind === "seat" && (
        <SeatMenu
          // Uno por ficha: al pasar de una a otra no se arrastra el nombre
          // que se estaba editando (se guardaba en la ficha nueva).
          key={menu.id}
          seatId={menu.id}
          anchor={menu.anchor}
          onClose={() => setMenu(null)}
        />
      )}
      {menu?.kind === "reminder" && !covered && (
        <ReminderDelete
          key={menu.id}
          reminderId={menu.id}
          anchor={menu.anchor}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
