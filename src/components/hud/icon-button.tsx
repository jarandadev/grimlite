"use client";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** Botón de icono con etiqueta accesible y tooltip; base de todas las barras. */
export function IconButton({
  label,
  onClick,
  active = false,
  disabled = false,
  side = "bottom",
  children,
  className,
}: {
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  side?: "top" | "bottom" | "left" | "right";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            onClick={onClick}
            className={cn(
              "size-10",
              // También «dark:hover»: si no, gana el del botón fantasma y deja
              // el icono oscuro sobre fondo oscuro.
              active &&
                "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground dark:hover:bg-primary/90",
              className,
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Iconos de los botones de las barras (☰, temporizador, accesos): 20px en
 * todas, en móvil y en escritorio. «!» porque el botón base fija 16px con un
 * selector más específico.
 */
export const BAR_ICONS = "[&_button_svg]:size-5!";

/** Contenedor flotante con el mismo estilo para todas las barras. */
export function FloatingBar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card pointer-events-auto flex items-center gap-1 rounded-3xl p-1 shadow-sm ring-1 ring-neutral-200",
        className,
      )}
    >
      {children}
    </div>
  );
}
