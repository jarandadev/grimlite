import type { Team } from "@/lib/characters";

// Un color por tipo de personaje, el mismo en toda la app (definidos en
// globals.css): azul oscuro aldeanos, cian claro forasteros, ámbar esbirros y
// rojo oscuro demonios. Las clases se escriben enteras para que Tailwind las
// encuentre.

const INK: Record<Team, string> = {
  townsfolk: "text-townsfolk-ink",
  outsider: "text-outsider-ink",
  minion: "text-minion-ink",
  demon: "text-demon-ink",
  traveller: "text-traveller-ink",
  fabled: "text-fabled-ink",
  loric: "text-fabled-ink",
};

const RING: Record<Team, string> = {
  townsfolk: "[--ring:var(--team-townsfolk)]",
  outsider: "[--ring:var(--team-outsider)]",
  minion: "[--ring:var(--team-minion)]",
  demon: "[--ring:var(--team-demon)]",
  traveller: "[--ring:var(--team-traveller)]",
  fabled: "[--ring:var(--team-fabled)]",
  loric: "[--ring:var(--team-fabled)]",
};

/** Color de texto por equipo. */
export function teamColor(team: Team) {
  return INK[team];
}

/** Color de fondo por equipo (puntos de color). */
/**
 * Borde de color de las fichas (jugadores y fichas de personaje como
 * recordatorio): en el mismo sitio en todas, con un filo de papel por fuera y
 * una línea fina oscura que lo separa del pergamino (ver `.team-ring`).
 */
export function teamRing(team: Team) {
  return `team-ring ${RING[team]}`;
}
