"use client";

import { useEffect } from "react";

/**
 * Mantiene la pantalla encendida mientras `active` sea cierto. El navegador
 * suelta el bloqueo al cambiar de pestaña, así que se vuelve a pedir al volver.
 * Requiere contexto seguro (HTTPS o localhost); si no hay soporte, no hace nada.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== "visible" || lock) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) return void next.release();
        lock = next;
        lock.addEventListener("release", () => (lock = null));
      } catch {
        // Denegado (p. ej. modo ahorro de batería): se reintenta al volver.
      }
    };

    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      lock?.release();
    };
  }, [active]);
}
