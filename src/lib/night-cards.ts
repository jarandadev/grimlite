import type { Card } from "@/components/panels/cards-panel";

/**
 * Tarjeta de un personaje concreto que se sabe de antemano: el propio
 * personaje del paso («self») o el Demonio en juego («demon»). Se enseña
 * directamente, sin elegirlo a mano. Con alineamiento, el título es «Eres
 * bueno» o «Eres malvado».
 */
export type FixedCard = {
  card: "youAre" | "selectedYou" | "thisPlayerIs";
  who: "self" | "demon";
  alignment?: "good" | "evil";
};

/**
 * Atajo del orden nocturno: una tarjeta de Tarjetas, una fija, la ficha de un
 * personaje elegido a mano («character»; «twoCharacters» para dos), los
 * faroles del Lunático o los Forasteros en juego (para el Padrino).
 */
export type NightCard =
  | Card
  | FixedCard
  | "character"
  | "twoCharacters"
  | "lunaticBluffs"
  | "outsiders";

/** Atajos de un personaje: los mismos cada noche o distintos la primera. */
type StepCards = NightCard[] | { first: NightCard[]; other: NightCard[] };

/**
 * Atajos que, como la información de Esbirros y Demonio, solo se dan con 7 o
 * más jugadores (el Lunático cree ser el Demonio).
 */
export const SEVEN_PLUS_CARDS: NightCard[] = ["lunaticBluffs"];

const youAreSelf: FixedCard = { card: "youAre", who: "self" };
const selectedYouSelf: FixedCard = { card: "selectedYou", who: "self" };

/**
 * Atajos de cada personaje en el orden nocturno: solo lo que no se puede
 * decir con un gesto (una ficha o personaje concreto, los faroles, el
 * grimorio). «Elige un jugador» y demás se señalan con la mano; si alguien lo
 * necesita, está en Tarjetas. Los que solo reciben un número con los dedos o
 * un sí/no con la cabeza tampoco llevan.
 */
const CHARACTER_CARDS: Partial<Record<string, StepCards>> = {
  // Trouble Brewing
  washerwoman: ["character"],
  librarian: ["character"],
  investigator: ["character"],
  undertaker: ["character"],
  ravenkeeper: ["character"],
  spy: ["showGrimoire"],
  // Se convierte en el Demonio que ha muerto.
  scarletwoman: [{ card: "youAre", who: "demon" }],
  // Si se mata a sí mismo, el Esbirro que lo sustituye es el Diablillo.
  imp: [youAreSelf],
  // Bad Moon Rising
  // Solo la primera noche: las demás solo despierta si muere su nieto.
  grandmother: { first: ["thisPlayerIs"], other: [] },
  exorcist: [selectedYouSelf],
  // Elegir un personaje no se puede señalar sin la hoja.
  gambler: ["choosePlayerAndCharacter"],
  courtier: ["chooseCharacter"],
  // La primera noche, como el Demonio: faroles. Al Demonio de verdad, quién
  // es el Lunático.
  lunatic: {
    first: ["lunaticBluffs", { card: "thisPlayerIs", who: "self" }],
    other: [],
  },
  // La primera noche descubre qué Forasteros hay en juego.
  godfather: { first: ["outsiders"], other: [] },
  // Sects & Violets
  dreamer: ["twoCharacters"],
  // Si elige al Demonio: él pasa a ser el Demonio (malvado) y el antiguo
  // Demonio, el Encantador (bueno).
  snakecharmer: [
    { card: "youAre", who: "demon", alignment: "evil" },
    { card: "youAre", who: "self", alignment: "good" },
  ],
  philosopher: ["chooseCharacter"],
  // Despierta al Demonio, que puede cambiar a dos jugadores de personaje.
  barber: [selectedYouSelf, "youAre"],
  eviltwin: ["thisPlayerIs"],
  // Al elegido: quién le ha elegido y de qué personaje debe estar «loco».
  cerenovus: ["choosePlayerAndCharacter", selectedYouSelf, "character"],
  pithag: ["choosePlayerAndCharacter", "youAre"],
  // El Forastero que salta pasa a ser el Fang Gu, malvado.
  fanggu: [{ card: "youAre", who: "self", alignment: "evil" }],
  // Viajeros
  harlot: ["character"],
  apprentice: ["youAre"],
};

/** Atajos de un personaje en la noche dada. */
export function characterCards(id: string, tab: "first" | "other") {
  const cards = CHARACTER_CARDS[id];
  if (!cards) return undefined;
  return Array.isArray(cards) ? cards : cards[tab];
}
