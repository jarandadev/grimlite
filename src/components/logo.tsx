/**
 * Logo de la app: una ficha de pergamino, como las del grimorio, con el libro
 * del Predicador en morado, con la tapa lisa (sin la cruz).
 * El libro se genera con scripts/logo-book.py; los iconos, con `npm run icons`.
 */
export function Logo({ size = 96 }: { size?: number }) {
  return (
    <div
      className="token-parchment relative shrink-0 rounded-full"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-book.webp"
        alt=""
        draggable={false}
        className="pointer-events-none absolute top-[17%] left-[17%] w-[66%] select-none"
      />
    </div>
  );
}
