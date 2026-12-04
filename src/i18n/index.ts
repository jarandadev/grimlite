import { es, type Messages } from "./es";
import { ca } from "./ca";
import { en } from "./en";
import { fr } from "./fr";
import { de } from "./de";

export const LOCALES = ["es", "ca", "en", "fr", "de"] as const;
export type Locale = (typeof LOCALES)[number];

/** Nombre de cada idioma en ese mismo idioma (para el selector). */
export const LOCALE_NAMES: Record<Locale, string> = {
  es: "Castellano",
  ca: "Català",
  en: "English",
  fr: "Français",
  de: "Deutsch",
};

const catalogs: Record<Locale, Messages> = { es, ca, en, fr, de };

let current: Locale = "es";

export function setLocale(locale: Locale) {
  current = locale;
  if (typeof document !== "undefined") document.documentElement.lang = locale;
}

export function getLocale(): Locale {
  return current;
}

/**
 * Idioma por defecto según el navegador: el primero de sus idiomas que
 * tengamos; si ninguno, inglés.
 */
export function browserLocale(): Locale {
  if (typeof navigator === "undefined") return "es";
  for (const language of navigator.languages ?? [navigator.language]) {
    const base = language.toLowerCase().split("-")[0];
    if ((LOCALES as readonly string[]).includes(base)) return base as Locale;
  }
  return "en";
}

/** Diccionario del idioma activo. */
export function messages(): Messages {
  return catalogs[current];
}

/** Sustituye `{clave}` en un texto por los valores dados. */
export function format(text: string, values: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (_, key) =>
    String(values[key] ?? `{${key}}`),
  );
}

export const t = messages;
