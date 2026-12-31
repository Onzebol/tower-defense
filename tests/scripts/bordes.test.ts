import { expect, it } from 'vitest';
import { borderBand } from '../../scripts/bordes.mjs';

it('borderBand deja solo una franja junto al fondo, y el fondo y lo de dentro transparentes', () => {
  const size = 21;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = x >= 2 && y >= 2 && x < size - 2 && y < size - 2;
      data.set(inside ? [90, 60, 30, 255] : [255, 0, 255, 255], (y * size + x) * 4);
    }
  }
  const out = borderBand(data, size, size, 4);
  const alpha = (x: number, y: number) => out[(y * size + x) * 4 + 3];
  expect([0, 1, 2, 3, 4].map((x) => alpha(x, 10))).toEqual([0, 0, 255, 255, 255]);
  expect(alpha(10, 10)).toBe(0);
  expect([...out.slice((10 * size + 3) * 4, (10 * size + 3) * 4 + 3)]).toEqual([90, 60, 30]);
});

it('borderBand quita el magenta de un píxel del canto mezclado con el fondo', () => {
  const data = new Uint8Array([255, 0, 255, 255, 173, 30, 143, 255, 90, 60, 30, 255]);
  const out = borderBand(data, 3, 1, 4);
  expect(out[7]).toBeGreaterThan(60);
  expect(out[7]).toBeLessThan(200);
  expect(Math.min(out[4]!, out[6]!) - out[5]!).toBeLessThan(20);
});

it('borderBand cuenta como fondo lo que queda fuera de la imagen: un marco recortado al ras tiene sus cuatro lados', () => {
  const size = 21;
  const out = borderBand(new Uint8Array(size * size * 4).fill(90), size, size, 4);
  const alpha = (x: number, y: number) => out[(y * size + x) * 4 + 3];
  expect([alpha(0, 10), alpha(20, 10), alpha(10, 0), alpha(10, 20)]).toEqual([255, 255, 255, 255]);
  expect(alpha(10, 10)).toBe(0);
});
