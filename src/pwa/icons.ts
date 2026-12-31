import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { AppConfig } from './identity';

/** Los iconos de la aplicación. Solo se usa al compilar y en el servidor de desarrollo. */

/** El dibujo de quien no ha puesto el suyo: una torre. */
const TOWER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M22 14h12v10h10V14h12v10h10V14h12v28l-8 8v40H30V50l-8-8z" fill="#f4f6fa" stroke="#1b2130" stroke-width="5" stroke-linejoin="round"/><path d="M43 90V72a7 7 0 0 1 14 0v18z" fill="#1b2130"/></svg>`;

/** Los iconos, por su ruta. */
export async function drawIcons({ icon = {}, color }: AppConfig, publicFolder: string): Promise<Map<string, Buffer>> {
  const { image, background: [center, edge] = ['#7f93b2', color], size: fill = 0.84 } = icon;
  const file = image === undefined ? Buffer.from(TOWER) : path.join(publicFolder, image);
  if (typeof file === 'string' && !existsSync(file)) throw new Error(`app.json · icon.image: no existe «public/${image}».`);

  const draw = async (size: number, part: number, rounded: boolean): Promise<Buffer> => {
    const corner = rounded ? size * 0.2 : 0;
    const back = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g" cy="0.4"><stop offset="0" stop-color="${center}"/><stop offset="1" stop-color="${edge}"/></radialGradient></defs><rect width="100%" height="100%" rx="${corner}" fill="url(#g)"/></svg>`;
    const side = Math.max(1, Math.round(size * fill * part));
    const input = await sharp(file).resize(side, side, { fit: 'inside' }).png().toBuffer();
    return sharp(Buffer.from(back)).composite([{ input }]).png().toBuffer();
  };
  const files = await Promise.all([
    draw(192, 1, true),
    draw(512, 1, true),
    // Android lo recorta con su forma, y iOS redondea las esquinas: fondo hasta el borde.
    draw(512, 0.74, false),
    draw(180, 0.95, false),
  ]);
  const names = ['icono-192', 'icono-512', 'icono-recortable-512', 'icono-apple-180'];
  return new Map(names.map((name, i) => [`iconos/${name}.png`, files[i]!]));
}
