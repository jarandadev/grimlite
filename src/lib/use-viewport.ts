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

/**
 * Por debajo de este ancho y en vertical (tablets), la bandeja va encima de
 * la barra de accesos, como en móvil: en una fila solo le quedaba sitio para
 * dos o tres recordatorios, y en vertical sobra alto. En horizontal (móvil
 * apaisado) sigue en una fila: apiladas, las barras se comían medio
 * grimorio. Coincide con `lg:` y `portrait:` de Tailwind.
 */
export const STACKED_MAX_WIDTH = 1024;

/**
 * Alto que ocupa la zona inferior con su margen: en móvil, dos barras de
 * 64px; en tablet en vertical, dos de 80px; si no, una fila de 80px.
 */
export function bottomSpace() {
  const { innerWidth: w, innerHeight: h } = window;
  if (w < MOBILE_MAX_WIDTH) return 156;
  return w < STACKED_MAX_WIDTH && h >= w ? 192 : 104;
}

/** Ancho que ocupa el panel lateral de escritorio con su margen (26rem + 12px a cada lado). */
export const SIDE_PANEL_SPACE = 416 + 24;
