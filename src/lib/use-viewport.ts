import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

/** Tamaño de la ventana, actualizado al redimensionar. */
export function useViewport() {
  const width = useSyncExternalStore(
    subscribe,
    () => window.innerWidth,
    () => 1024,
  );
  const height = useSyncExternalStore(
    subscribe,
    () => window.innerHeight,
    () => 768,
  );
  return { width, height };
}

/**
 * Ancho por debajo del cual se usa la interfaz de móvil (cajones, barras
 * inferiores). Coincide con el prefijo `sm:` de Tailwind.
 */
export const MOBILE_MAX_WIDTH = 640;

/** Comprobación puntual (fuera de React). */
export function isMobileWidth() {
  return window.innerWidth < MOBILE_MAX_WIDTH;
}

/** Pantallas de móvil: los menús se abren como cajón inferior. */
export function useIsMobile() {
  return useViewport().width < MOBILE_MAX_WIDTH;
}

/** Ancho que ocupa el panel lateral de escritorio con su margen (26rem + 12px a cada lado). */
export const SIDE_PANEL_SPACE = 416 + 24;
