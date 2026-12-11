"use client";

import { Popover, PopoverContent } from "@/components/ui/popover";
import { Modal, ModalBody, ModalHeader } from "@/components/modal";
import { bottomSpace, SIDE_PANEL_SPACE, useIsMobile } from "@/lib/use-viewport";
import { cn } from "@/lib/utils";
import { useGame } from "@/store/game";

/**
 * Menú de una ficha: flotante junto a ella en escritorio y cajón inferior en
 * móvil, donde un menú flotante queda cortado o tapa la ficha.
 */
export function TokenMenu({
  anchor,
  title,
  header,
  onClose,
  className,
  children,
}: {
  anchor: HTMLElement;
  /** Título del cajón en móvil. */
  title: React.ReactNode;
  /** En móvil, contenido que sustituye al título visible del cajón. */
  header?: React.ReactNode;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const mobile = useIsMobile();
  // Con un panel lateral abierto, el menú no se pone encima: se queda a su
  // izquierda o pasa al otro lado de la ficha.
  const panelOpen = useGame((s) => s.panel !== null);
  if (mobile) {
    return (
      <Modal open onOpenChange={(open) => !open && onClose()}>
        <ModalHeader content={header} onClose={onClose}>
          {title}
        </ModalHeader>
        <ModalBody className={cn("flex flex-col", className)}>
          {children}
        </ModalBody>
      </Modal>
    );
  }
  return (
    <Popover
      open
      onOpenChange={(open, details) => {
        // Tocar otra ficha la gestiona el grimorio (abre su menú o la
        // arrastra): si este menú también se cerrara con ese toque, cerraría
        // el de la ficha nueva, que llega antes.
        const target = details.event?.target;
        if (
          details.reason === "outside-press" &&
          target instanceof Element &&
          target.closest("[data-token]")
        )
          return;
        if (!open) onClose();
      }}
    >
      <PopoverContent
        anchor={anchor}
        side="right"
        sideOffset={10}
        collisionPadding={{
          top: 72,
          bottom: bottomSpace(),
          left: 12,
          right: panelOpen ? SIDE_PANEL_SPACE : 12,
        }}
        // En pantallas bajas (portátil pequeño, móvil apaisado) no cabe
        // entero: se desplaza dentro del hueco libre.
        className={cn("max-h-(--available-height) overflow-y-auto", className)}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
