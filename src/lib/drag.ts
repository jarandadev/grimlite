import { ATTACH_RADIUS, useGame } from "@/store/game";
import { useUi, type ReminderDrag } from "@/store/ui";

const DRAG_THRESHOLD = 5;

type DragHandlers = {
  /** Se llama una vez, cuando el movimiento supera el umbral. */
  onStart?: () => void;
  onMove?: (dx: number, dy: number, e: PointerEvent) => void;
  /** `moved` es `false` si ha sido un simple toque. */
  onEnd?: (moved: boolean, e: PointerEvent) => void;
};

/** Distingue toque de arrastre y sigue el puntero hasta soltarlo. */
export function startDrag(e: React.PointerEvent, handlers: DragHandlers) {
  if (e.button !== 0) return;
  const sx = e.clientX;
  const sy = e.clientY;
  const pointerId = e.pointerId;
  let moved = false;

  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    const dx = ev.clientX - sx;
    const dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      moved = true;
      handlers.onStart?.();
    }
    if (moved) handlers.onMove?.(dx, dy, ev);
  };
  const end = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    handlers.onEnd?.(moved, ev);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}

/** Convierte coordenadas de pantalla en coordenadas del grimorio. */
export function screenToWorld(clientX: number, clientY: number) {
  const { view } = useGame.getState();
  return {
    x: (clientX - window.innerWidth / 2 - view.x) / view.scale,
    y: (clientY - window.innerHeight / 2 - view.y) / view.scale,
  };
}

/** Zona de soltado bajo el puntero: la bandeja o el grimorio. */
export function dropTargetAt(clientX: number, clientY: number) {
  const els = document.elementsFromPoint(clientX, clientY);
  if (
    els.some((el) => el instanceof HTMLElement && el.dataset.tray !== undefined)
  )
    return "tray" as const;
  return null;
}

/** Ficha más cercana a la que se pegaría un recordatorio en (x, y) del mundo. */
export function attachedSeatAt(x: number, y: number) {
  const seats = useGame.getState().game?.seats ?? [];
  let best: { id: string; d: number } | null = null;
  for (const s of seats) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < ATTACH_RADIUS && (!best || d < best.d)) best = { id: s.id, d };
  }
  return best?.id ?? null;
}

/**
 * Posición de inserción en la bandeja según la X del puntero: cuenta los
 * recordatorios de la bandeja cuyo centro queda a la izquierda.
 */
export function trayIndexAt(clientX: number) {
  const items = document.querySelectorAll<HTMLElement>("[data-tray-item]");
  let index = 0;
  for (const el of items) {
    const r = el.getBoundingClientRect();
    if (clientX > r.left + r.width / 2) index++;
  }
  return index;
}

/** Estado de un recordatorio arrastrado con el puntero en (clientX, clientY). */
export function reminderDragState(
  id: string,
  clientX: number,
  clientY: number,
  offsetX = 0,
  offsetY = 0,
): ReminderDrag {
  const over = dropTargetAt(clientX, clientY);
  const world = screenToWorld(clientX - offsetX, clientY - offsetY);
  return {
    id,
    over,
    seatId: over ? null : attachedSeatAt(world.x, world.y),
    trayIndex: over === "tray" ? trayIndexAt(clientX) : -1,
    x: clientX,
    y: clientY,
    offsetX,
    offsetY,
  };
}

/**
 * Sigue el arrastre de un recordatorio y lo suelta en la bandeja o el
 * grimorio. `offset` es la distancia del centro de la ficha al puntero.
 */
export function dragReminder(
  e: React.PointerEvent,
  id: string,
  {
    offsetX = 0,
    offsetY = 0,
    onStart,
    onTap,
    onMove,
    onRelease,
  }: {
    offsetX?: number;
    offsetY?: number;
    onStart?: () => void;
    onTap?: () => void;
    /** Si devuelve `false`, el gesto no es un arrastre (p. ej. desplazar). */
    onMove?: (dx: number, dy: number) => boolean;
    /** Al soltar, sea cual sea el gesto. */
    onRelease?: () => void;
  } = {},
) {
  const ui = () => useUi.getState();
  let dragging = false;
  startDrag(e, {
    onMove: (dx, dy, ev) => {
      if (!dragging) {
        if (onMove && !onMove(dx, dy)) return;
        dragging = true;
        onStart?.();
      }
      ui().set({
        reminderDrag: reminderDragState(
          id,
          ev.clientX,
          ev.clientY,
          offsetX,
          offsetY,
        ),
      });
    },
    onEnd: (moved, ev) => {
      onRelease?.();
      const state = ui().reminderDrag;
      ui().set({ reminderDrag: null });
      if (!moved) return onTap?.();
      if (!dragging || !state) return;
      const reminders = useGame.getState().game?.reminders ?? [];
      const current = reminders.find((r) => r.id === id);
      if (state.over === "tray") {
        const from = reminders
          .filter((r) => !r.placed)
          .findIndex((r) => r.id === id);
        if (current?.placed || from !== state.trayIndex)
          returnToTray(id, state.trayIndex);
        return;
      }
      const p = screenToWorld(ev.clientX - offsetX, ev.clientY - offsetY);
      useGame.getState().update((g) => ({
        ...g,
        reminders: g.reminders.map((r) =>
          r.id === id
            ? { ...r, placed: true, x: p.x, y: p.y, seatId: state.seatId }
            : r,
        ),
      }));
    },
  });
}

/**
 * Devuelve un recordatorio a la bandeja en la posición `index` (contada entre
 * los recordatorios sin colocar).
 */
export function returnToTray(id: string, index: number) {
  useGame.getState().update((g) => {
    const moving = g.reminders.find((r) => r.id === id);
    if (!moving) return g;
    const rest = g.reminders.filter((r) => r.id !== id);
    const pending = rest.filter((r) => !r.placed);
    const before = pending[index];
    const at = before ? rest.indexOf(before) : rest.length;
    rest.splice(at, 0, { ...moving, placed: false });
    return { ...g, reminders: rest };
  });
}
