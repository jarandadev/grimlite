import { cn } from "@/lib/utils";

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
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/editions/${edition}.webp`}
      alt={name}
      draggable={false}
      className={cn("h-auto select-none", className)}
    />
  );
}
