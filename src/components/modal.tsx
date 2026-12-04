"use client";

import { createContext, useContext } from "react";
import { XIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/lib/use-viewport";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";

/**
 * Ventana modal única para toda la app: diálogo centrado en escritorio y cajón
 * inferior a pantalla casi completa en móvil, para leer con claridad.
 */
const MobileContext = createContext(false);

export function Modal({
  open,
  onOpenChange,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Clases del diálogo de escritorio (p. ej. el ancho). */
  className?: string;
  children: React.ReactNode;
}) {
  const mobile = useIsMobile();
  if (mobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent
          // Siempre a toda la altura: todos los cajones se comportan igual.
          className="[--drawer-content-height:calc(100dvh-1rem)] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-1rem)]"
        >
          <MobileContext.Provider value>{children}</MobileContext.Provider>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn("flex max-h-[88dvh] flex-col gap-0 p-0", className)}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Cabecera con título y botón de cerrar, igual en diálogo y cajón. */
export function ModalHeader({
  children,
  content,
  onClose,
}: {
  children: React.ReactNode;
  /** Ocupa el sitio del título, que queda solo para lectores de pantalla. */
  content?: React.ReactNode;
  onClose: () => void;
}) {
  const mobile = useContext(MobileContext);
  const Title = mobile ? DrawerTitle : DialogTitle;
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-3 pb-3 sm:px-6 sm:pt-5">
      <Title
        className={cn(
          "text-lg font-semibold tracking-tight",
          content && "sr-only",
        )}
      >
        {children}
      </Title>
      {content && <div className="min-w-0 flex-1">{content}</div>}
      {mobile ? (
        <DrawerClose
          render={
            <Button
              variant="ghost"
              size="icon"
              className="bg-secondary shrink-0"
              aria-label={t().common.close}
            />
          }
        >
          <XIcon />
        </DrawerClose>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="bg-secondary shrink-0"
          aria-label={t().common.close}
          onClick={onClose}
        >
          <XIcon />
        </Button>
      )}
    </div>
  );
}

/** Contenido desplazable. */
export function ModalBody({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6 sm:pb-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Acciones fijas abajo, separadas del contenido. */
export function ModalFooter({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-2 border-t border-neutral-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:py-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
