// Genera los iconos de la PWA a partir de un SVG. Uso: npm run icons
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

/**
 * Ficha de pergamino (sin el libro, que se pone encima) sobre fondo oscuro o,
 * en el favicon, sin fondo: redondo como las fichas.
 */
function disc({ padding, round = false }) {
  const r = 50 - padding;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <radialGradient id="p" cx="50%" cy="42%" r="60%">
      <stop offset="0" stop-color="#f6ecd4"/>
      <stop offset="0.7" stop-color="#ead9b1"/>
      <stop offset="1" stop-color="#c9ad78"/>
    </radialGradient>
    <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="4" seed="7"/>
      <feColorMatrix values="0 0 0 0 0.42 0 0 0 0 0.29 0 0 0 0 0.12 1.1 0 0 0 -0.45"/>
      <feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>
  ${round ? "" : '<rect width="100" height="100" fill="#110f0e"/>'}
  <circle cx="50" cy="50" r="${r}" fill="url(#p)"/>
  <circle cx="50" cy="50" r="${r}" fill="#000" filter="url(#n)"/>
  <circle cx="50" cy="50" r="${r - 0.6}" fill="none" stroke="#5f4119" stroke-opacity=".45" stroke-width="1.2"/>
</svg>`;
}

/** Libro del logo (scripts/logo-book.py), al 66 % de la ficha, como en la app. */
const BOOK = "public/logo-book.webp";

async function icon(size, padding, round = false) {
  const token = Math.round((size * (100 - 2 * padding)) / 100);
  const book = await sharp(BOOK)
    .resize(Math.round(token * 0.66))
    .png()
    .toBuffer();
  const offset = Math.round((size - token * 0.66) / 2);
  return sharp(Buffer.from(disc({ padding, round })))
    .resize(size, size)
    .composite([{ input: book, left: offset, top: offset }])
    .png()
    .toBuffer();
}

const out = "public/icons";
await mkdir(out, { recursive: true });
const icons = [
  ["icon-192.png", 192, 4],
  ["icon-512.png", 512, 4],
  // Maskable: el contenido dentro de la zona segura (80 % central).
  ["icon-maskable-512.png", 512, 14],
  ["apple-touch-icon.png", 180, 8],
];
for (const [name, size, padding] of icons) {
  await writeFile(`${out}/${name}`, await icon(size, padding));
}
// Favicon: redondo y sin fondo, el de 64px dentro de un SVG (los navegadores
// lo escalan bien).
const fav = (await icon(64, 1, true)).toString("base64");
await writeFile(
  `${out}/icon.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image href="data:image/png;base64,${fav}" width="64" height="64"/></svg>`,
);
console.log("Iconos generados en", out);
