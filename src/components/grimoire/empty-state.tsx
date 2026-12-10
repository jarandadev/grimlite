"use client";

import { Info, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { t } from "@/i18n";
import { useUi } from "@/store/ui";
import { LanguageButton } from "@/components/language-menu";

/**
 * Sin partida (p. ej. la primera visita): portada con el nombre y lo único
 * que se puede hacer, sin la interfaz de juego.
 */
export function EmptyState() {
  const ui = useUi();
  const m = t();
  return (
    <div className="grimoire-canvas scrollable fixed inset-0 flex flex-col items-center justify-center gap-10 overflow-y-auto p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo size={112} />
        <h1 className="token-label text-5xl text-neutral-900">{m.app.title}</h1>
        <p className="max-w-64 text-base text-balance text-neutral-500">
          {m.app.slogan}
        </p>
      </div>
      <div className="flex w-full max-w-64 flex-col items-stretch gap-2">
        <Button size="lg" onClick={ui.openSetup}>
          <Plus /> {m.menu.newGame}
        </Button>
        {/* Debajo, en una fila: el idioma a la izquierda y «Acerca de» a la
          derecha, los dos secundarios. */}
        <div className="flex items-center justify-between">
          <LanguageButton />
          <Button
            variant="ghost"
            size="lg"
            className="text-neutral-500"
            onClick={() => ui.set({ aboutOpen: true })}
          >
            <Info /> {m.menu.about}
          </Button>
        </div>
      </div>
    </div>
  );
}
