import rolesData from "@/data/roles.json";
import jinxData from "@/data/jinxes.json";
import nightData from "@/data/nightsheet.json";
import es from "@/data/i18n/es.json";
import ca from "@/data/i18n/ca.json";
import en from "@/data/i18n/en.json";
import fr from "@/data/i18n/fr.json";
import de from "@/data/i18n/de.json";
import { getLocale, type Locale } from "@/i18n";

export type Team =
  | "townsfolk"
  | "outsider"
  | "minion"
  | "demon"
  | "traveller"
  | "fabled"
  | "loric";

export type Alignment = "good" | "evil";

export type Character = {
  id: string;
  /** Nombre en el idioma activo. */
  name: string;
  /**
   * Nombre oficial en inglés: lo que se guarda en la partida como etiqueta de
   * su ficha usada como recordatorio, para que no dependa del idioma.
   */
  key: string;
  team: Team;
  edition: string;
  /** Habilidad en el idioma activo. */
  ability: string;
  /**
   * Recordatorios propios (pueden repetirse, p. ej. 2× «Correcto»), en inglés:
   * así se guardan en la partida. Se traducen al mostrarlos (`reminderText`).
   */
  reminders: string[];
  /** Recordatorios que se pueden poner sobre otros personajes. */
  remindersGlobal: string[];
  /** Modifica la preparación de la partida (Barón, Borracho…). */
  setup: boolean;
  /** Posición en el orden nocturno (0 = no despierta). */
  firstNight: number;
  otherNight: number;
};

export type Jinx = { a: string; b: string; reason: string };

type RawRole = {
  id: string;
  name: string;
  team: string;
  edition: string;
  ability: string;
  reminders?: string[];
  remindersGlobal?: string[];
  setup?: boolean;
};

/** Traducciones oficiales (`scripts/translations.py`). */
type Catalog = {
  roles: Record<string, string[]>;
  reminders: Record<string, string>;
  jinxes: Record<string, string>;
};
const CATALOGS: Record<Locale, Catalog> = { es, ca, en, fr, de };
const catalog = () => CATALOGS[getLocale()];

/** Clave de un recordatorio en las traducciones oficiales: «Is The Drunk» → «isthedrunk». */
export const reminderKey = (label: string) =>
  label.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Texto de un recordatorio (guardado en inglés) en el idioma activo. */
export function translateReminder(label: string) {
  return catalog().reminders[reminderKey(label)] ?? label;
}

const firstNightOrder = nightData.firstNight as string[];
const otherNightOrder = nightData.otherNight as string[];

export const CHARACTERS: Character[] = (rolesData as RawRole[]).map((r) => {
  const first = firstNightOrder.indexOf(r.id);
  const other = otherNightOrder.indexOf(r.id);
  // Nombre y habilidad se leen al usarlos, en el idioma activo.
  return {
    id: r.id,
    get name() {
      return catalog().roles[r.id]?.[0] ?? r.name;
    },
    key: r.name,
    team: r.team as Team,
    edition: r.edition,
    get ability() {
      return catalog().roles[r.id]?.[1] ?? r.ability;
    },
    reminders: r.reminders ?? [],
    remindersGlobal: r.remindersGlobal ?? [],
    setup: Boolean(r.setup),
    firstNight: first < 0 ? 0 : first + 1,
    otherNight: other < 0 ? 0 : other + 1,
  };
});

export const CHARACTER_BY_ID: Record<string, Character> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c]),
);

/**
 * Recordatorios que dicen quién es de verdad el jugador cuya ficha es otra:
 * «Es el Borracho» (su ficha es la del Aldeano que cree ser), «Es el
 * Filósofo», «Es el Aprendiz»… Personaje → etiqueta (en inglés).
 */
export const IDENTITY_REMINDERS = new Map(
  (rolesData as RawRole[]).flatMap((r) =>
    [...(r.reminders ?? []), ...(r.remindersGlobal ?? [])]
      .filter((l) => l.toLowerCase() === `is the ${r.name.toLowerCase()}`)
      .map((l) => [r.id, l] as const),
  ),
);

/** Es la ficha de un personaje usada como recordatorio (quién dice ser quién). */
export function isCharacterReminder(r: { characterId: string; label: string }) {
  return r.label === CHARACTER_BY_ID[r.characterId]?.key;
}

/** Texto de un recordatorio de la partida en el idioma activo. */
export function reminderText(r: { characterId: string; label: string }) {
  return isCharacterReminder(r)
    ? CHARACTER_BY_ID[r.characterId].name
    : translateReminder(r.label);
}

export function getCharacter(id: string | null | undefined) {
  return id ? CHARACTER_BY_ID[id] : undefined;
}

export const JINXES: Jinx[] = (
  jinxData as { id: string; jinx: { id: string; reason: string }[] }[]
).flatMap((j) =>
  j.jinx.map((x) => ({
    a: j.id,
    b: x.id,
    // Las traducciones oficiales los guardan como «a-b» o «b-a».
    get reason() {
      const { jinxes } = catalog();
      return jinxes[`${j.id}-${x.id}`] ?? jinxes[`${x.id}-${j.id}`] ?? x.reason;
    },
  })),
);

export const NIGHT_ORDER = { first: firstNightOrder, other: otherNightOrder };

export const TEAM_ORDER: Team[] = [
  "townsfolk",
  "outsider",
  "minion",
  "demon",
  "traveller",
  "fabled",
  "loric",
];

export function defaultAlignment(team: Team): Alignment | null {
  if (team === "townsfolk" || team === "outsider") return "good";
  if (team === "minion" || team === "demon") return "evil";
  return null;
}

/** Ruta del icono. Los iconos oficiales tienen variante buena (_g) y malvada (_e). */
export function iconPath(character: Character, alignment?: Alignment | null) {
  if (character.team === "fabled" || character.team === "loric") {
    return `/characters/${character.id}.webp`;
  }
  const align = alignment ?? defaultAlignment(character.team);
  if (!align) return `/characters/${character.id}.webp`;
  return `/characters/${character.id}_${align === "good" ? "g" : "e"}.webp`;
}

export const SCRIPT_EDITIONS = ["tb", "bmr", "snv"] as const;

export function charactersOfEdition(edition: string) {
  return CHARACTERS.filter(
    (c) => c.edition === edition && c.team !== "traveller",
  ).map((c) => c.id);
}

const EXTRA_TEAMS: Team[] = ["traveller", "fabled", "loric"];

/**
 * Viajeros, legendarios y lóricos de un guion, como en el editor oficial: en
 * los oficiales, los viajeros de su edición; en los personalizados, los que
 * lista (y todos los viajeros si no lista ninguno).
 */
export function scriptExtras(script: { id: string; characterIds: string[] }) {
  if ((SCRIPT_EDITIONS as readonly string[]).includes(script.id))
    return CHARACTERS.filter(
      (c) => c.team === "traveller" && c.edition === script.id,
    );
  const listed = script.characterIds
    .map(getCharacter)
    .filter((c): c is Character => !!c && EXTRA_TEAMS.includes(c.team));
  return listed.some((c) => c.team === "traveller")
    ? listed
    : [...CHARACTERS.filter((c) => c.team === "traveller"), ...listed];
}

/**
 * Lee un guion exportado con el editor oficial (script.bloodontheclocktower.com).
 * Acepta tanto `["id", ...]` como `[{ id }, ...]` y una entrada `_meta`.
 */
export function parseScriptJson(text: string): {
  name: string;
  ids: string[];
  /** Entradas que no son ningún personaje conocido (caseros, nuevos…). */
  unknown: string[];
} {
  const raw = JSON.parse(text) as unknown;
  if (!Array.isArray(raw)) throw new Error("not-array");
  let name = "";
  const ids: string[] = [];
  const unknown: string[] = [];
  for (const entry of raw) {
    const id =
      typeof entry === "string" ? entry : (entry as { id?: string })?.id;
    if (!id) continue;
    if (id === "_meta") {
      name = (entry as { name?: string }).name ?? "";
      continue;
    }
    const normalized = id.toLowerCase().replace(/[^a-z]/g, "");
    if (CHARACTER_BY_ID[normalized]) ids.push(normalized);
    else unknown.push((entry as { name?: string })?.name || id);
  }
  if (ids.length === 0) throw new Error("empty");
  return { name, ids, unknown };
}
