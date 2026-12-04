"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { useState } from "react";
import { useGame, type Panel } from "@/store/game";
import { useIsMobile } from "@/lib/use-viewport";
import { Modal, ModalHeader } from "@/components/modal";
import { CharactersPanel } from "./characters-panel";
import { NightPanel } from "./night-panel";
import { NotesPanel } from "./notes-panel";
import { CardsPanel } from "./cards-panel";
import { BluffsPanel } from "./bluffs-panel";

/** Contenido del panel abierto, compartido por el panel lateral y el cajón. */
function PanelContent({ panel }: { panel: Exclude<Panel, null> }) {
  return (
    <>
      {panel === "characters" && <CharactersPanel />}
      {panel === "night" && <NightPanel />}
      {panel === "bluffs" && <BluffsPanel />}
      {panel === "notes" && <NotesPanel />}
      {panel === "cards" && <CardsPanel />}
    </>
  );
}

/**
 * Panel lateral no modal (escritorio): deja el grimorio usable mientras se
 * consulta. Todos los paneles comparten cabecera y comportamiento.
 */
export function SidePanel() {
  const panel = useGame((s) => s.panel);
  const setPanel = useGame((s) => s.setPanel);
  const mobile = useIsMobile();
  if (!panel || mobile) return null;

  return (
    <aside className="bg-card pointer-events-auto flex h-full w-[26rem] flex-col overflow-hidden rounded-3xl shadow-lg ring-1 ring-neutral-200">
      {/* La misma cabecera que las ventanas (ModalHeader). */}
      <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2">
        <h2 className="text-lg font-semibold tracking-tight">
          {t().panel[panel]}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="bg-secondary shrink-0"
          aria-label={t().common.close}
          onClick={() => setPanel(null)}
        >
          <X />
        </Button>
      </header>
      <div className="min-h-0 flex-1">
        <PanelContent panel={panel} />
      </div>
    </aside>
  );
}

/** Móvil: el mismo panel en un cajón casi a pantalla completa. */
export function PanelDrawer() {
  const panel = useGame((s) => s.panel);
  const setPanel = useGame((s) => s.setPanel);
  const mobile = useIsMobile();
  // Conserva el último panel durante la animación de cierre.
  const [shown, setShown] = useState(panel);
  if (panel && panel !== shown) setShown(panel);
  if (!mobile) return null;

  return (
    <Modal open={panel !== null} onOpenChange={(o) => !o && setPanel(null)}>
      {shown && (
        <>
          <ModalHeader onClose={() => setPanel(null)}>
            {t().panel[shown]}
          </ModalHeader>
          <div className="min-h-0 flex-1">
            <PanelContent panel={shown} />
          </div>
        </>
      )}
    </Modal>
  );
}
