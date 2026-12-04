"use client";

import { teamColor } from "@/components/characters/team";
import type { Team } from "@/lib/characters";
import { cn } from "@/lib/utils";

/** Tamaño de ficha o icono al principio de una fila de lista. */
export const ROW_ART = 48;
/** Tamaño destacado (p. ej. los faroles). */
export const ROW_ART_LARGE = 64;

/**
 * Etiqueta de apartado, igual en todos los paneles y menús: pequeña, en
 * mayúsculas y gris, o del color de su tipo si agrupa personajes.
 */
export function SectionLabel({
  children,
  team,
  className,
  as: As = "h3",
}: {
  children: React.ReactNode;
  team?: Team;
  className?: string;
  as?: "h3" | "p" | "label" | "span";
}) {
  return (
    <As
      className={cn(
        "px-1 text-xs font-semibold tracking-wide uppercase",
        team ? teamColor(team) : "text-neutral-500",
        className,
      )}
    >
      {children}
    </As>
  );
}

/**
 * Fila de lista, igual en todos los paneles: ficha o icono a la izquierda,
 * título y texto, y opcionalmente algo a la derecha. Si se toca entera,
 * `onClick`.
 */
export function Row({
  art,
  title,
  titleClassName,
  children,
  trailing,
  onClick,
  className,
}: {
  art: React.ReactNode;
  title?: React.ReactNode;
  titleClassName?: string;
  /** Texto bajo el título (p. ej. la habilidad). */
  children?: React.ReactNode;
  trailing?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const body = (
    <>
      {art}
      <span className="min-w-0 flex-1">
        {title && (
          <span className={cn("block text-sm font-semibold", titleClassName)}>
            {title}
          </span>
        )}
        {children && (
          <span className="block text-sm leading-snug text-neutral-600">
            {children}
          </span>
        )}
      </span>
      {trailing}
    </>
  );
  const base = "flex w-full items-center gap-3 rounded-2xl p-2 text-left";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        base,
        "cursor-pointer transition-colors hover:bg-neutral-100",
        className,
      )}
    >
      {body}
    </button>
  ) : (
    <div className={cn(base, className)}>{body}</div>
  );
}

/** Icono en un círculo, del mismo tamaño que una ficha de fila. */
export function RowIcon({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-700 [&_svg:not([class*='size-'])]:size-5"
      style={{ width: ROW_ART, height: ROW_ART }}
    >
      {children}
    </span>
  );
}

/** Bloque gris para agrupar (acciones del menú, incompatibilidades, créditos). */
export function Block({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl bg-neutral-100", className)}>
      {children}
    </div>
  );
}
