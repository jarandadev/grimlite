"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { getCharacter } from "@/lib/characters";
import { cn } from "@/lib/utils";
import { useViewport } from "@/lib/use-viewport";
import { t } from "@/i18n";
import { CharacterArt } from "@/components/grimoire/token-art";
import { useUi } from "@/store/ui";
import { CardTitle, Fullscreen } from "./fullscreen";

/** Tarjeta de información a pantalla completa (con fichas opcionales). */
export function ShowDialog() {
  const show = useUi((s) => s.show);
  const close = useUi((s) => s.closeShow);
  const { width, height } = useViewport();
  if (!show) return null;
  if (show.pick)
    return (
      <Fullscreen onClose={close} closeLabel={t().show.close}>
        <PickGrid title={show.title} ids={show.ids} width={width} />
      </Fullscreen>
    );

  const characters = show.ids.map(getCharacter).filter((c) => c !== undefined);
  const count = characters.length;
  const landscape = width > height;
  // Varias fichas en vertical: una por fila con su habilidad al lado, para
  // que quepan sin desplazar.
  const rows = count > 1 && !landscape;
  const titleSpace = show.title ? 140 : 64;
  const size =
    count <= 1
      ? Math.min(width * 0.75, height * 0.5, 440)
      : landscape
        ? Math.min((width - 96) / count - 32, height * 0.45, 320)
        : Math.max(
            72,
            Math.min(width * 0.36, (height - titleSpace) / count - 24, 200),
          );

  return (
    <Fullscreen onClose={close} closeLabel={t().show.close}>
      {/* m-auto centra sin cortar el principio si el contenido no cabe. */}
      <div className="m-auto flex w-full flex-col items-center gap-6 px-5 py-14 sm:gap-8">
        {show.title && <CardTitle>{show.title}</CardTitle>}
        {count > 0 && (
          <div
            className={`flex items-start justify-center gap-5 sm:gap-8 ${landscape ? "flex-row" : "flex-col"}`}
          >
            {characters.map((c) => (
              <div
                key={c.id}
                className={
                  rows
                    ? "flex items-center gap-4 text-left"
                    : "flex flex-col items-center gap-3 text-center"
                }
                style={rows ? undefined : { maxWidth: Math.max(size, 260) }}
              >
                <CharacterArt character={c} size={size} />
                <p className="text-sm leading-snug text-white/70 sm:text-base">
                  {c.ability}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Fullscreen>
  );
}

/**
 * El guion entero para que el jugador señale un personaje (por si no tiene la
 * hoja a mano). Tocar uno lo marca para que el narrador lo vea; los demás se
 * atenúan, como al elegir en el resto de la app.
 */
function PickGrid({
  title,
  ids,
  width,
}: {
  title: string;
  ids: string[];
  width: number;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const characters = ids.map(getCharacter).filter((c) => c !== undefined);
  // Cuatro por fila en móvil, más en pantallas anchas; nunca más de 112px.
  const columns = Math.max(4, Math.floor(Math.min(width, 900) / 120));
  const size = Math.min(112, (Math.min(width, 900) - 40) / columns - 8);
  return (
    <div className="m-auto flex w-full flex-col items-center gap-6 px-5 py-14">
      <CardTitle>{title}</CardTitle>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${columns}, ${size}px)` }}
      >
        {characters.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={picked === c.id}
            aria-label={c.name}
            onClick={() => setPicked(picked === c.id ? null : c.id)}
            // Igual que CharacterChoice (en la paleta clara de las pantallas
            // completas, con sus colores en oscuro escritos a mano).
            className={cn(
              "relative grid place-items-center rounded-2xl p-1.5 transition",
              picked === c.id && "bg-white/10 ring-2 ring-white",
              picked && picked !== c.id && "opacity-50",
            )}
          >
            <CharacterArt character={c} size={size - 12} />
            {picked === c.id && (
              <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-white text-neutral-950">
                <Check className="size-3.5" />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
