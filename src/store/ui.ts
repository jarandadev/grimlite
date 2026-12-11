"use client";

import type { SharedScript } from "@/lib/script-link";
import { create } from "zustand";

/** Estado efímero de la interfaz (no se persiste). */
type PickerRequest = {
  title: string;
  /** Personajes a ofrecer de entrada. */
  ids: string[];
  /**
   * Viajeros: al final, en un desplegable cerrado (como en el panel de
   * personajes); se abre solo al buscar.
   */
  travellers?: string[];
  /** Personajes en juego: activa el filtro «Todos / En juego». */
  inPlay?: string[];
  /**
   * Quién lleva cada personaje en juego: se ve bajo su ficha, también con
   * «Todos», para saber qué está ocupado al elegir.
   */
  holders?: Record<string, string[]>;
  /** Personaje actual de quien se cambia: anillo y ✓, sin atenuar el resto. */
  current?: string | null;
  /** Jugadores con más de un personaje en juego (se marcan como aviso). */
  doubled?: string[];
  /** Personajes puestos como recordatorio: aparte, al final de «En juego». */
  claimed?: string[];
  /** Empieza filtrando los que están en juego. */
  startInPlay?: boolean;
  /** Ofrece los recordatorios de cada personaje; devuelve `id::etiqueta`. */
  reminders?: boolean;
  /** Selección simple: se cierra al elegir. */
  onPick?: (id: string) => void;
  /** Selección múltiple: el selector sigue abierto al elegir. */
  multi?: {
    selected: string[];
    max: number;
    onChange: (ids: string[]) => void;
  };
};

type ShowRequest = {
  title: string;
  ids: string[];
  /** Rejilla del guion para que el jugador señale (o toque) un personaje. */
  pick?: boolean;
};

/** Arrastre de un recordatorio en curso, para resaltar dónde caerá. */
export type ReminderDrag = {
  /** Recordatorio que se está arrastrando. */
  id: string;
  over: "tray" | null;
  /** Ficha a la que quedará pegado si se suelta aquí. */
  seatId: string | null;
  /** Posición de la bandeja donde se insertará si se suelta en ella. */
  trayIndex: number;
  /** Puntero en pantalla. */
  x: number;
  y: number;
  /** Del centro de la ficha al puntero, para que no salte al cogerla. */
  offsetX: number;
  offsetY: number;
};

type UiState = {
  picker: PickerRequest | null;
  show: ShowRequest | null;
  setupOpen: boolean;
  /** Filtro del panel de personajes. */
  charactersFilter: "all" | "inPlay";
  /** Filtro del orden nocturno: todo el guion (como consulta) o lo que hay. */
  nightFilter: "all" | "inPlay";
  aboutOpen: boolean;
  /** Guion que se está compartiendo (QR y enlace de la hoja). */
  share: SharedScript | null;
  reminderDrag: ReminderDrag | null;
  /** Enseñando el grimorio (al Espía o la Viuda): sin interfaz ni menús. */
  spyView: boolean;
  openPicker: (req: PickerRequest) => void;
  closePicker: () => void;
  openShow: (req: ShowRequest) => void;
  closeShow: () => void;
  openSetup: () => void;
  set: (s: Partial<UiState>) => void;
};

export const useUi = create<UiState>()((set) => ({
  picker: null,
  show: null,
  setupOpen: false,
  charactersFilter: "all",
  nightFilter: "inPlay",
  aboutOpen: false,
  share: null,
  reminderDrag: null,
  spyView: false,
  openPicker: (picker) => set({ picker }),
  closePicker: () => set({ picker: null }),
  openShow: (show) => set({ show }),
  closeShow: () => set({ show: null }),
  openSetup: () => set({ setupOpen: true }),
  set: (s) => set(s),
}));
