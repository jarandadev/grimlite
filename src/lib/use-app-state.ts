"use client";

import { useSyncExternalStore } from "react";
import { browserLocale, setLocale } from "@/i18n";
import { useGame } from "@/store/game";

/** Espera a que el estado guardado se cargue para no mostrar un grimorio vacío. */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useGame.persist.onFinishHydration(cb),
    () => useGame.persist.hasHydrated(),
    () => false,
  );
}

/**
 * Idioma activo: el elegido o, si no hay, el del navegador. Los textos se leen
 * de él al pintar, así que se fija aquí, antes que nada de lo que cuelga.
 */
export function useActiveLocale() {
  const locale = useGame((s) => s.settings.locale) ?? browserLocale();
  setLocale(locale);
  return locale;
}
