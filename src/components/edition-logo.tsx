import { cn } from "@/lib/utils";

/**
 * Tamaño real de cada logo: con él el navegador reserva su hueco antes de
 * descargarlo y lo de debajo (el QR) no salta al aparecer.
 */
const SIZES: Record<string, [number, number]> = {
  tb: [360, 389],
  bmr: [360, 330],
  snv: [360, 326],
};

/**
 * Logo oficial de una edición (`public/editions/`, webp pequeños sacados de
 * release.botc.app). Ya lleva el nombre escrito, así que sustituye al título.
 */
export function EditionLogo({
  edition,
  name,
  className,
}: {
  edition: string;
  name: string;
  className?: string;
}) {
  const [width, height] = SIZES[edition] ?? [360, 360];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/editions/${edition}.webp`}
      alt={name}
      width={width}
      height={height}
      fetchPriority="high"
      draggable={false}
      className={cn("h-auto select-none", className)}
    />
  );
}
