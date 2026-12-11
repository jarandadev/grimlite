"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getCharacter } from "@/lib/characters";
import { cn } from "@/lib/utils";
import { dragReminder, startDrag } from "@/lib/drag";
import { useTrayScroll } from "@/lib/use-tray-scroll";
import { useIsMobile } from "@/lib/use-viewport";
import { t } from "@/i18n";
import {
  REMINDER_SIZE,
  scriptCharacters,
  uid,
  useGame,
  type Reminder,
} from "@/store/game";
import { useUi } from "@/store/ui";
import { ReminderArt } from "@/components/grimoire/token-art";
import { ReminderDelete } from "@/components/grimoire/reminder-delete";
import { IconButton } from "./icon-button";

/** Tamaño de referencia de las fichas de la bandeja (y del fantasma). */
const SLOT = 52;
/**
 * Límites del tamaño real: se ajusta para llenar el ancho con fichas enteras.
 * En escritorio, más grandes (la barra mide 80px en lugar de 64px).
 */
const SLOTS = { mobile: [44, 52], desktop: [60, 68] } as const;
/** Separación mínima entre fichas. */
const GAP = 6;
/** Margen a cada lado; la flecha de «hay más» se dibuja encima. */
const EDGE = 12;
/**
 * Escritorio: a cada lado, un botón de 40px para desplazar (sin dedo para
 * arrastrar, la rueda sola no bastaba).
 */
const DESKTOP_EDGE = 48;

/**
 * Tamaño y separación de las fichas para que el visor quede lleno con un
 * número entero de ellas: nada cortado y sin huecos vacíos a los lados.
 */
function traySizing(width: number, mobile: boolean) {
  const [MIN_SLOT, MAX_SLOT] = SLOTS[mobile ? "mobile" : "desktop"];
  if (width <= 0) return { slot: MAX_SLOT, gap: GAP, visible: 1 };
  const visible = Math.max(1, Math.floor((width + GAP) / (MIN_SLOT + GAP)));
  const slot = Math.min(MAX_SLOT, (width - (visible - 1) * GAP) / visible);
  const gap = visible > 1 ? (width - visible * slot) / (visible - 1) : GAP;
  return { slot, gap, visible };
}

/** Bandeja inferior: recordatorios listos para usar, a todo el ancho. */
export function ReminderTray() {
  const game = useGame((s) => s.game);
  const update = useGame((s) => s.update);
  const openPicker = useUi((s) => s.openPicker);
  const dragging = useUi((s) => s.reminderDrag);
  // Ancho útil de la pastilla de recordatorios, para enseñar fichas enteras.
  // Se mide en cuanto la pastilla aparece y cada vez que cambia de tamaño.
  const [pillWidth, setPillWidth] = useState(0);
  const pillRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(() => setPillWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const mobile = useIsMobile();
  const edge = mobile ? EDGE : DESKTOP_EDGE;
  const room = pillWidth > 0 ? pillWidth - 2 * edge : 0;
  const { slot, gap, visible } = traySizing(room, mobile);
  // El rebote de iOS, solo en móvil: con ratón quedaba raro.
  const { edges, viewportRef, contentRef, ...scroll } = useTrayScroll(
    slot + gap,
    { bounce: mobile },
  );
  // Recordatorio tocado: su ✕ para quitarlo, como en el grimorio.
  const [selected, setSelected] = useState<{
    id: string;
    anchor: HTMLElement;
  } | null>(null);
  // Un toque que acaba de desplazar no debe abrir «Añadir».
  const suppressClick = useRef(false);
  const locked = useGame((s) => s.locked);
  // Grimorio tapado: los recordatorios dirían qué hay en juego.
  const covered = useGame((s) => s.hidden);

  // Al cambiar el orden (o abrirse el hueco al arrastrar), cada ficha se
  // desliza desde donde estaba en vez de saltar.
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const next = new Map<string, number>();
    for (const el of content.querySelectorAll<HTMLElement>("[data-flip]")) {
      const id = el.dataset.flip!;
      const x = el.offsetLeft;
      next.set(id, x);
      const before = positions.current.get(id);
      if (before !== undefined && before !== x)
        el.animate(
          [{ transform: `translateX(${before - x}px)` }, { transform: "none" }],
          { duration: 200, easing: "ease-out" },
        );
    }
    positions.current = next;
  });

  if (!game) return null;
  const m = t().tray;
  const pending = game.reminders.filter(
    (r) => !r.placed && r.id !== dragging?.id,
  );
  const overTray = dragging?.over === "tray";

  const drag = (e: React.PointerEvent, reminder: Reminder) => {
    // Bloqueado: no se sacan fichas; el gesto solo desplaza la bandeja (y
    // tocar la ficha la elige, ver `pan`).
    if (locked) return;
    e.preventDefault();
    e.stopPropagation();
    const anchor = e.currentTarget as HTMLElement;
    const touch = e.pointerType === "touch";
    let mode: "drag" | "scroll" | null = null;
    dragReminder(e, reminder.id, {
      // En táctil, un gesto horizontal desplaza la bandeja en vez de arrastrar.
      onMove: (dx, dy) => {
        if (mode === null) {
          mode = touch && Math.abs(dx) > Math.abs(dy) ? "scroll" : "drag";
          if (mode === "scroll") scroll.begin();
        }
        if (mode === "scroll") scroll.move(dx);
        return mode === "drag";
      },
      onRelease: () => mode === "scroll" && scroll.end(),
      onTap: () => setSelected({ id: reminder.id, anchor }),
    });
  };

  // Arrastrar en un hueco o sobre «Añadir» también desplaza.
  const pan = (e: React.PointerEvent) => {
    suppressClick.current = false;
    // Con el grimorio bloqueado, tocar una ficha (sin desplazar) la elige.
    const item = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-tray-item]",
    );
    startDrag(e, {
      onStart: () => {
        suppressClick.current = true;
        scroll.begin();
      },
      onMove: (dx) => scroll.move(dx),
      onEnd: (moved) => {
        if (moved) return scroll.end();
        if (item?.dataset.flip)
          setSelected({ id: item.dataset.flip, anchor: item });
      },
    });
  };

  const addReminder = () => {
    openPicker({
      title: t().picker.reminderTitle,
      ...scriptCharacters(game),
      startInPlay: true,
      reminders: true,
      onPick: (key) => {
        const [characterId, label] = key.split("::");
        update((g) => ({
          ...g,
          reminders: [
            ...g.reminders,
            { id: uid(), characterId, label, placed: false, x: 0, y: 0 },
          ],
        }));
      },
    });
  };

  // Recordatorios de la bandeja con el hueco donde caerá el que se arrastra.
  const slots: (Reminder | "gap")[] = [...pending];
  if (overTray)
    slots.splice(Math.min(dragging.trayIndex, slots.length), 0, "gap");

  // Si no caben todas, flechas sobre los márgenes indican hacia dónde hay más.
  const overflow = !covered && room > 0 && slots.length + 1 > visible;

  return (
    // Con el grimorio tapado no se ve la bandeja (una barra vacía parecería un
    // error), pero conserva su sitio para que nada se mueva.
    <div
      className={cn("flex min-w-0 flex-1 items-center", covered && "invisible")}
    >
      <div
        ref={pillRef}
        data-tray
        className={cn(
          PILL,
          "relative min-w-0 flex-1 gap-0 px-0 transition-shadow",
          overTray && "ring-2 ring-neutral-900",
        )}
      >
        {mobile ? (
          overflow && edges.left && <MoreArrow side="left" />
        ) : (
          <PageButton
            side="left"
            hidden={!overflow}
            disabled={!edges.left}
            onClick={() => scroll.stepBy(-(visible - 1 || 1))}
          />
        )}
        <div
          ref={viewportRef}
          data-tray
          aria-label={m.title}
          onPointerDown={pan}
          onClickCapture={(e) => {
            if (!suppressClick.current) return;
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
          onWheel={(e) => {
            setSelected(null);
            const raw =
              Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            // Algunos navegadores cuentan en líneas, no en píxeles.
            const delta = e.deltaMode === 1 ? raw * 40 : raw;
            // Móvil, como siempre; escritorio, ficha a ficha y sin rebote.
            if (mobile) scroll.wheel(delta);
            else scroll.wheelStep(delta);
          }}
          className="h-full min-w-0 flex-1 touch-none overflow-hidden"
          style={{ marginInline: edge }}
        >
          <div
            ref={contentRef}
            className="flex h-full w-max items-center will-change-transform"
            style={{ gap }}
          >
            {slots.map((r) =>
              r === "gap" ? (
                <EmptySlot
                  key="gap"
                  size={slot}
                  className="animate-in zoom-in-50"
                />
              ) : (
                <div
                  key={r.id}
                  data-tray
                  data-tray-item
                  data-flip={r.id}
                  className={cn(
                    "shrink-0 touch-none rounded-full",
                    !locked && "cursor-grab active:cursor-grabbing",
                  )}
                  onPointerDown={(e) => drag(e, r)}
                >
                  <ReminderArt
                    character={getCharacter(r.characterId)}
                    label={r.label}
                    size={slot}
                    // Elegida: aro por dentro (la bandeja recorta lo que
                    // sobresale) y negro fijo, sobre el disco blanco.
                    className={
                      selected?.id === r.id
                        ? "outline-3 -outline-offset-3 outline-neutral-900"
                        : undefined
                    }
                  />
                </div>
              ),
            )}
            {/* Añadir: un hueco más al final. */}
            <button
              type="button"
              data-flip="add"
              aria-label={m.add}
              title={m.add}
              onClick={addReminder}
              className="shrink-0 cursor-pointer rounded-full"
            >
              <EmptySlot size={slot}>
                <Plus className="size-5" />
              </EmptySlot>
            </button>
          </div>
        </div>
        {mobile ? (
          overflow && edges.right && <MoreArrow side="right" />
        ) : (
          <PageButton
            side="right"
            hidden={!overflow}
            disabled={!edges.right}
            onClick={() => scroll.stepBy(visible - 1 || 1)}
          />
        )}
      </div>
      {selected && !covered && (
        <ReminderDelete
          key={selected.id}
          reminderId={selected.id}
          anchor={selected.anchor}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

/**
 * Escritorio: botón para desplazar la bandeja una página hacia ese lado.
 * Sin nada que desplazar no se ve, pero guarda su sitio (nada se mueve al
 * añadir recordatorios).
 */
function PageButton({
  side,
  hidden,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  hidden: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  const m = t().tray;
  return (
    <div
      className={cn(
        "absolute inset-y-0 z-10 grid place-items-center",
        side === "left" ? "left-1" : "right-1",
        hidden && "invisible",
      )}
    >
      <IconButton
        side="top"
        label={side === "left" ? m.previous : m.next}
        disabled={disabled}
        onClick={onClick}
        className="[&_svg]:size-5!"
      >
        <Icon />
      </IconButton>
    </div>
  );
}

/** Flecha que indica que hay más recordatorios hacia ese lado. */
function MoreArrow({ side }: { side: "left" | "right" }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <span
      aria-hidden
      className={cn(
        "animate-in fade-in pointer-events-none absolute inset-y-0 z-10 grid place-items-center text-neutral-500",
        side === "left" ? "left-0" : "right-0",
      )}
      style={{ width: EDGE + 2 }}
    >
      <Icon className="size-3.5" />
    </span>
  );
}

/** Aspecto de cada pastilla de la bandeja. */
const PILL =
  "bg-card pointer-events-auto flex h-16 sm:h-20 items-center gap-1.5 rounded-full p-1.5 shadow-sm ring-1 ring-neutral-200";

function EmptySlot({
  children,
  size,
  className,
}: {
  children?: React.ReactNode;
  size: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-2 border-dashed border-neutral-300 text-neutral-400",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}

/** Recordatorio que sigue al puntero, por encima de todo, mientras se arrastra. */
export function DragGhost() {
  const drag = useUi((s) => s.reminderDrag);
  const reminder = useGame((s) =>
    s.game?.reminders.find((r) => r.id === drag?.id),
  );
  const scale = useGame((s) => s.view.scale);
  if (!drag || !reminder) return null;
  // Sobre la bandeja encoge a su tamaño.
  const size = drag.over ? SLOT : REMINDER_SIZE * scale;
  const offset = drag.over ? 0 : 1;
  return createPortal(
    <div
      className="pointer-events-none fixed z-50"
      style={{
        left: drag.x - drag.offsetX * offset - size / 2,
        top: drag.y - drag.offsetY * offset - size / 2,
      }}
    >
      <ReminderArt
        character={getCharacter(reminder.characterId)}
        label={reminder.label}
        size={size}
        className="shadow-lg"
      />
    </div>,
    document.body,
  );
}
