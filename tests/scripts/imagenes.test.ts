import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { listImages } from '../../scripts/imagenes.mjs';

it('lista las imágenes de los juegos y las hojas originales, con su peso, y nada más', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'imagenes-'));
  try {
    for (const file of ['public/games/uno/art/p/peon.png', 'public/games/uno/art/p/art.json', 'public/otra.png', 'arte-original/uno/torres.webp']) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), 'abc');
    }
    expect(await listImages(root)).toEqual([
      { path: 'arte-original/uno/torres.webp', bytes: 3 },
      { path: 'public/games/uno/art/p/peon.png', bytes: 3 },
    ]);
  } finally {
    rmSync(root, { recursive: true });
  }
});

it('una carpeta que no existe no es un error', async () => {
  expect(await listImages(fileURLToPath(new URL('./no-existe/', import.meta.url)))).toEqual([]);
});
