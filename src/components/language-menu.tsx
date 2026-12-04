"use client";

import { Languages } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { getLocale, LOCALE_NAMES, LOCALES, t, type Locale } from "@/i18n";
import { useGame } from "@/store/game";

/** Idiomas, cada uno con su nombre en su idioma; el activo lleva ✓. */
function LanguageItems() {
  return (
    <DropdownMenuRadioGroup
      value={getLocale()}
      onValueChange={(locale: Locale) =>
        useGame.getState().setSettings({ locale })
      }
    >
      {LOCALES.map((locale) => (
        <DropdownMenuRadioItem key={locale} value={locale} lang={locale}>
          {LOCALE_NAMES[locale]}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

/** «Idioma» dentro del menú ☰. */
export function LanguageSubmenu() {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Languages /> {t().menu.language}
        <span className="ml-auto text-neutral-500">
          {LOCALE_NAMES[getLocale()]}
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <LanguageItems />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

/** Selector de idioma de la portada (sin partida no hay menú ☰). */
export function LanguageButton() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            aria-label={t().menu.language}
            className="text-neutral-500"
          />
        }
      >
        <Languages /> {LOCALE_NAMES[getLocale()]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-48">
        <LanguageItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
