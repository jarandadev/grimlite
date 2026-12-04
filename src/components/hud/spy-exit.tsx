"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { t } from "@/i18n";
import { hideGrimoire } from "@/lib/spy";
import { FloatingBar, IconButton } from "./icon-button";

/** Única salida mientras se enseña el grimorio: ✕ arriba a la derecha. */
export function SpyExit() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hideGrimoire();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <FloatingBar className="absolute top-3 right-3 z-20 rounded-full">
      <IconButton label={t().cards.hideGrimoire} onClick={hideGrimoire}>
        <X />
      </IconButton>
    </FloatingBar>
  );
}
