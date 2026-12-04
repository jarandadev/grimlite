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
export const SEVEN_PLUS_CARDS: NightCard[] = ["minions", "lunaticBluffs"];

const youAreSelf: FixedCard = { card: "youAre", who: "self" };
const selectedYouSelf: FixedCard = { card: "selectedYou", who: "self" };

/**
 * Atajos de cada personaje en el orden nocturno: lo que se le enseña o se le
 * pide al despertarlo (según el texto oficial del narrador). Los que solo
 * reciben un número con los dedos o un sí/no con la cabeza no llevan.
 */
const CHARACTER_CARDS: Partial<Record<string, StepCards>> = {
  // Trouble Brewing
  washerwoman: ["character"],
  librarian: ["character"],
  investigator: ["character"],
  fortuneteller: ["chooseTwoPlayers"],
  undertaker: ["character"],
  monk: ["choosePlayer"],
  ravenkeeper: ["choosePlayer", "character"],
  butler: ["choosePlayer"],
  poisoner: ["choosePlayer"],
  spy: ["showGrimoire"],
  // Se convierte en el Demonio que ha muerto.
  scarletwoman: [{ card: "youAre", who: "demon" }],
  // Si se mata a sí mismo, el Esbirro que lo sustituye es el Diablillo.
  imp: ["choosePlayer", youAreSelf],
  // Bad Moon Rising
  // Solo la primera noche: las demás solo despierta si muere su nieto.
  grandmother: { first: ["thisPlayerIs"], other: [] },
  sailor: ["choosePlayer"],
  chambermaid: ["chooseTwoPlayers"],
  exorcist: ["choosePlayer", selectedYouSelf],
  innkeeper: ["chooseTwoPlayers"],
  gambler: ["choosePlayerAndCharacter"],
  courtier: ["chooseCharacter"],
  professor: ["choosePlayer"],
  // La primera noche, como el Demonio: Esbirros y faroles. Después, el
  // Demonio de verdad descubre quién es el Lunático.
  lunatic: {
    first: [
      "minions",
      "lunaticBluffs",
      "choosePlayer",
      { card: "thisPlayerIs", who: "self" },
    ],
    other: ["choosePlayer"],
  },
  // La primera noche descubre qué Forasteros hay en juego.
  godfather: { first: ["outsiders"], other: ["choosePlayer"] },
  devilsadvocate: ["choosePlayer"],
  assassin: ["choosePlayer"],
  zombuul: ["choosePlayer"],
  pukka: ["choosePlayer"],
  shabaloth: ["chooseTwoPlayers"],
  po: ["choosePlayer"],
  // Sects & Violets
  dreamer: ["choosePlayer", "twoCharacters"],
  // Si elige al Demonio: él pasa a ser el Demonio (malvado) y el antiguo
  // Demonio, el Encantador (bueno).
  snakecharmer: [
    "choosePlayer",
    { card: "youAre", who: "demon", alignment: "evil" },
    { card: "youAre", who: "self", alignment: "good" },
  ],
  seamstress: ["chooseTwoPlayers"],
  philosopher: ["chooseCharacter"],
  // Despierta al Demonio, que puede cambiar a dos jugadores de personaje.
  barber: [selectedYouSelf, "chooseTwoPlayers", "youAre"],
  eviltwin: ["thisPlayerIs"],
  witch: ["choosePlayer"],
  // Al elegido: quién le ha elegido y de qué personaje debe estar «loco».
  cerenovus: ["choosePlayerAndCharacter", selectedYouSelf, "character"],
  pithag: ["choosePlayerAndCharacter", "youAre"],
  // El Forastero que salta pasa a ser el Fang Gu, malvado.
  fanggu: ["choosePlayer", { card: "youAre", who: "self", alignment: "evil" }],
  vigormortis: ["choosePlayer"],
  nodashii: ["choosePlayer"],
  vortox: ["choosePlayer"],
  // Viajeros
  thief: ["choosePlayer"],
  bureaucrat: ["choosePlayer"],
  harlot: ["choosePlayer", "character"],
  bonecollector: ["choosePlayer"],
  apprentice: ["youAre"],
};

/** Atajos de un personaje en la noche dada. */
export function characterCards(id: string, tab: "first" | "other") {
  const cards = CHARACTER_CARDS[id];
  if (!cards) return undefined;
  return Array.isArray(cards) ? cards : cards[tab];
}
