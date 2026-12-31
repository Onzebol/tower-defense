/** Genera los iconos de la aplicación, en `public/iconos/`, con el castillo de «Almenas». */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const castle = fileURLToPath(new URL('../public/games/almenas/art/dibujos/castillo.png', import.meta.url));
const folder = fileURLToPath(new URL('../public/iconos/', import.meta.url));

/** `fill`: parte del ancho que ocupa el castillo. */
async function icon(name, size, fill, rounded) {
  const corner = rounded ? size * 0.2 : 0;
  const background = `<svg width="${size}" height="${size}"><defs><radialGradient id="g" cy="0.4"><stop offset="0" stop-color="#9ad06f"/><stop offset="1" stop-color="#4f8a3a"/></radialGradient></defs><rect width="100%" height="100%" rx="${corner}" fill="url(#g)"/></svg>`;
  const drawing = await sharp(castle).resize(Math.round(size * fill)).toBuffer();
  await sharp(Buffer.from(background)).composite([{ input: drawing }]).png().toFile(`${folder}${name}.png`);
}

await mkdir(folder, { recursive: true });
await Promise.all([
  icon('icono-192', 192, 0.84, true),
  icon('icono-512', 512, 0.84, true),
  // Android lo recorta con su forma, y iOS redondea las esquinas: fondo hasta el borde.
  icon('icono-recortable-512', 512, 0.62, false),
  icon('icono-apple-180', 180, 0.8, false),
]);
