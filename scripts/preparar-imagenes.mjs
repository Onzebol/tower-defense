import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { crop, findDrawings, joinAngles, joinCells, joinFrames, removeBackground } from './recortar.mjs';

const USAGE = `Uso: node scripts/preparar-imagenes.mjs <hoja> --salida <carpeta> --nombres a,b,c

  --nombres     Nombre de cada dibujo, en orden de lectura. Con «-» se salta uno.
                Un nombre repetido une esos dibujos en una tira de fotogramas.
  --angulos     La hoja lleva tantos ángulos, uno por columna, y un fotograma por fila: los une en
                una tabla con una fila por ángulo, alineada por la peana.
  --rejilla     Columnas y filas de la hoja, como 4x3. Cada fotograma conserva su sitio en la celda,
                en vez de apoyarse abajo: para lo que vuela.
  --hoja        No recorta: guarda la hoja entera sin fondo y da el \`frame\` de cada dibujo.
  --interior    Quita el color del fondo también de dentro: huecos cerrados y resplandores.
  --margen      Píxeles transparentes alrededor de cada recorte (4).
  --tolerancia  Cuánto puede variar el color del fondo (60).
  --union       Distancia máxima entre las piezas de un mismo dibujo (3 % de la hoja).`;

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      salida: { type: 'string' },
      nombres: { type: 'string' },
      angulos: { type: 'string' },
      rejilla: { type: 'string' },
      hoja: { type: 'boolean', default: false },
      interior: { type: 'boolean', default: false },
      margen: { type: 'string' },
      tolerancia: { type: 'string' },
      union: { type: 'string' },
    },
  });
  const [source] = positionals;
  if (!source || !values.salida || !values.nombres) throw new Error(USAGE);
  const grid = values.rejilla === undefined ? undefined : /^([1-9]\d*)x([1-9]\d*)$/.exec(values.rejilla)?.slice(1).map(Number);
  if (values.rejilla !== undefined && !grid) throw new Error('--rejilla debe ser columnas y filas, como 4x3.');
  if (grid && values.angulos) throw new Error('--rejilla y --angulos no se pueden usar juntos.');
  const names = values.nombres.split(',').map((name) => name.trim());

  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const clean = removeBackground(
    { width: info.width, height: info.height, data },
    { tolerance: number(values.tolerancia, 'tolerancia'), interior: values.interior },
  );
  const boxes = findDrawings(clean, { join: number(values.union, 'union') });
  if (boxes.length !== names.length) {
    const found = boxes.map(({ x, y, width, height }) => `  · en ${x}, ${y}, de ${width}×${height}`);
    throw new Error(
      [`Hay ${boxes.length} dibujos y ${names.length} nombres. Encontrados:`, ...found, 'Si sobran trozos sueltos, sube --union; si se han juntado dos, bájalo.'].join('\n'),
    );
  }

  await mkdir(values.salida, { recursive: true });
  const save = ({ data: pixels, width, height }, name) =>
    sharp(pixels, { raw: { width, height, channels: 4 } }).png().toFile(path.join(values.salida, `${name}.png`));

  if (values.hoja) {
    const name = path.parse(source).name;
    await save(clean, name);
    const frames = names.flatMap((id, i) => {
      const { x, y, width, height } = boxes[i];
      return id === '-' ? [] : [[id, { image: `${name}.png`, frame: [x, y, width, height] }]];
    });
    console.log(JSON.stringify(Object.fromEntries(frames), null, 2));
    return;
  }
  const angles = number(values.angulos, 'angulos');
  const margin = number(values.margen, 'margen') ?? 4;
  for (const name of new Set(names)) {
    if (name === '-') continue;
    const own = boxes.filter((_, i) => names[i] === name);
    const cuts = own.map((box) => crop(clean, box, margin));
    const image = cuts.length === 1 ? cuts[0] : grid ? joinCells(clean, own, grid, margin) : angles ? joinAngles(cuts, angles) : joinFrames(cuts);
    await save(image, name);
    console.log(`${name}.png  ${image.width}×${image.height}${cuts.length > 1 ? `, ${cuts.length} dibujos` : ''}`);
  }
}

function number(text, name) {
  if (text === undefined) return undefined;
  const value = Number(text);
  if (text.trim() === '' || !Number.isInteger(value) || value < 0) throw new Error(`--${name} debe ser un número entero, 0 o mayor.`);
  return value;
}
