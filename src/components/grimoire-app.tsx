"use client";

import { useEffect } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGame } from "@/store/game";
import { useWakeLock } from "@/lib/use-wake-lock";
import { GrimoireCanvas } from "./grimoire/grimoire-canvas";
import { EmptyState } from "./grimoire/empty-state";
import { TopBar } from "./hud/top-bar";
import { Dock } from "./hud/dock";
import { DragGhost, ReminderTray } from "./hud/reminder-tray";
import { SpyExit } from "./hud/spy-exit";
import { useUi } from "@/store/ui";
import { PanelDrawer, SidePanel } from "./panels/side-panel";
import { CharacterPicker } from "./characters/character-picker";
import { ShowDialog } from "./characters/show-dialog";
import { SetupDialog } from "./dialogs/setup-dialog";
import { DrawScreen } from "./dialogs/draw-screen";
import { AboutDialog } from "./dialogs/app-dialogs";
import { ShareScriptScreen } from "./dialogs/share-script";
import { useActiveLocale, useHydrated } from "@/lib/use-app-state";

/** Registra el service worker (solo en producción, para no cachear en dev). */
function useServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js");
  }, []);
}

/**
 * Pide al navegador que no borre la partida guardada aunque falte espacio
 * (en iOS, sobre todo con la app instalada en la pantalla de inicio). Si no
 * lo concede, todo sigue funcionando igual.
 */
function usePersistentStorage() {
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
  }, []);
}

export function GrimoireApp() {
  const hydrated = useHydrated();
  const playing = useGame((s) => s.game !== null);
  const spy = useUi((s) => s.spyView);
  const locale = useActiveLocale();
  useWakeLock(hydrated && playing);
  useServiceWorker();
  usePersistentStorage();
  if (!hydrated) return <div className="grimoire-canvas fixed inset-0" />;

  return (
    // Al cambiar de idioma se vuelve a montar todo para que nada se quede en
    // el anterior.
    <TooltipProvider key={locale}>
      <main className="fixed inset-0">
        {playing && <GrimoireCanvas />}
        {!playing ? (
          <EmptyState />
        ) : spy ? (
          <SpyExit />
        ) : (
          <>
            <TopBar />

            {/* Escritorio: panel lateral que deja ver el grimorio. Móvil: cajón. */}
            <div className="pointer-events-none absolute top-[72px] right-3 bottom-[104px] z-20 hidden sm:block">
              <SidePanel />
            </div>

            {/* Abajo. Móvil: la bandeja a todo el ancho y, debajo, la barra de
              accesos (paneles y controles del grimorio), también a todo el
              ancho. Escritorio, en una fila: accesos y bandeja. */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-stretch gap-2 sm:flex-row sm:items-end sm:justify-center">
              <div className="flex min-w-0 sm:max-w-3xl sm:flex-1">
                <ReminderTray />
              </div>
              <Dock className="sm:order-first" />
            </div>
          </>
        )}
        <DragGhost />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ccc-sleeve.webp"
          width={96}
          height={38}
          alt="Community Created Content"
          className="pointer-events-none absolute bottom-3 left-3 z-10 hidden w-16 opacity-70 xl:block"
        />
      </main>

      <PanelDrawer />
      <SetupDialog />
      <AboutDialog />
      <ShareScriptScreen />
      <CharacterPicker />
      <ShowDialog />
      <DrawScreen />
    </TooltipProvider>
  );
}
