import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { listImages } from '../../scripts/imagenes.mjs';

it('lista las imágenes de los juegos y las hojas originales, con su peso, y nada más', async () => {
  const images = await listImages(fileURLToPath(new URL('../../', import.meta.url)));
  const paths = images.map(({ path }) => path);
  expect(paths).toContain('public/games/almenas/art/dibujos/peon.png');
  expect(paths).toContain('arte-original/almenas/torres.png');
  expect(paths.filter((path) => !/^(public\/games|arte-original)\/.+\.(png|jpe?g|webp|svg)$/.test(path))).toEqual([]);
  expect(paths).toEqual([...paths].sort());
  expect(images.every(({ bytes }) => bytes > 0)).toBe(true);
});

it('una carpeta que no existe no es un error', async () => {
  expect(await listImages(fileURLToPath(new URL('./no-existe/', import.meta.url)))).toEqual([]);
});
