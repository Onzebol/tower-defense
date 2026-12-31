import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { borderBand } from './bordes.mjs';

const USAGE = `Uso: node scripts/preparar-bordes.mjs <hoja> --salida <carpeta> --marco nombre:x,y,lado,grosor [--marco …]

  Recorta cada marco de 3×3 casillas (con el hueco en la del centro, sobre
  magenta) y guarda solo su borde, de \`grosor\` píxeles, en <nombre>.webp.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { salida: { type: 'string' }, marco: { type: 'string', multiple: true } },
});
if (positionals.length !== 1 || !values.salida || !values.marco) {
  console.error(USAGE);
  process.exit(1);
}
for (const frame of values.marco) {
  const [name, numbers = ''] = frame.split(':');
  const [left, top, size, thickness] = numbers.split(',').map(Number);
  const { data } = await sharp(positionals[0])
    .extract({ left, top, width: size, height: size })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const file = path.join(values.salida, `${name}.webp`);
  await sharp(borderBand(data, size, size, thickness), { raw: { width: size, height: size, channels: 4 } }).webp({ quality: 90 }).toFile(file);
  console.log(file);
}
