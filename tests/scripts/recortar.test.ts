import { describe, expect, it } from 'vitest';
import { crop, findDrawings, joinAngles, joinCells, joinFrames, removeBackground, type Picture } from '../../scripts/recortar.mjs';

type Color = readonly [number, number, number];
const GREEN: Color = [0, 255, 0];
const MAGENTA: Color = [255, 0, 255];
const RED: Color = [200, 30, 30];
const BLACK: Color = [0, 0, 0];

function sheet(width: number, height: number, background: Color): Picture {
  const picture = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  paint(picture, 0, 0, width, height, background);
  return picture;
}

function paint({ width, data }: Picture, x: number, y: number, w: number, h: number, color: Color): void {
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) data.set([...color, 255], (row * width + col) * 4);
  }
}

const pixel = ({ width, data }: Picture, x: number, y: number) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];

const mix = (a: Color, b: Color, part: number) => a.map((value, i) => Math.round(value * part + b[i]! * (1 - part))) as unknown as Color;

describe('preparar imágenes', () => {
  it('una hoja de 2×2 da cuatro cajas, en orden de lectura aunque no estén alineadas', () => {
    const picture = sheet(100, 100, GREEN);
    paint(picture, 10, 14, 20, 20, RED);
    paint(picture, 60, 10, 25, 30, BLACK);
    paint(picture, 12, 60, 22, 25, BLACK);
    paint(picture, 62, 65, 20, 15, RED);
    expect(findDrawings(removeBackground(picture))).toEqual([
      { x: 10, y: 14, width: 20, height: 20 },
      { x: 60, y: 10, width: 25, height: 30 },
      { x: 12, y: 60, width: 22, height: 25 },
      { x: 62, y: 65, width: 20, height: 15 },
    ]);
  });

  it('conserva el verde de dentro de un dibujo, que no toca el borde', () => {
    const picture = sheet(40, 40, GREEN);
    paint(picture, 8, 8, 24, 24, BLACK);
    paint(picture, 16, 16, 8, 8, GREEN);
    const clean = removeBackground(picture);
    expect(pixel(clean, 20, 20)).toEqual([0, 255, 0, 255]);
    expect(pixel(clean, 2, 2)[3]).toBe(0);
  });

  it('con `interior` limpia también los huecos cerrados y los resplandores', () => {
    const picture = sheet(60, 60, GREEN);
    paint(picture, 8, 8, 44, 44, BLACK);
    paint(picture, 16, 16, 10, 10, GREEN);
    paint(picture, 30, 30, 10, 10, mix([160, 60, 220], GREEN, 0.5));
    const clean = removeBackground(picture, { interior: true });
    expect(pixel(clean, 20, 20)[3]).toBe(0);
    const [r, g, b, alpha] = pixel(clean, 35, 35) as [number, number, number, number];
    expect(alpha).toBeLessThan(230);
    expect(g).toBeLessThanOrEqual(Math.max(r, b));
    expect(pixel(clean, 12, 12)).toEqual([0, 0, 0, 255]);
  });

  it('quita entero un fondo con ligeras variaciones', () => {
    const picture = sheet(40, 40, GREEN);
    for (let i = 0; i < 1600; i++) paint(picture, i % 40, Math.floor(i / 40), 1, 1, [(i * 7) % 22, 255 - ((i * 5) % 28), (i * 3) % 22]);
    paint(picture, 10, 10, 20, 20, RED);
    const clean = removeBackground(picture);
    let left = 0;
    for (let i = 3; i < clean.data.length; i += 4) if (clean.data[i]! > 0) left++;
    expect(left).toBe(400);
  });

  it.each([
    ['verde', GREEN, RED],
    ['verde', GREEN, BLACK],
    ['magenta', MAGENTA, [40, 120, 50] as const],
  ])('el contorno mezclado con el %s queda semitransparente y sin su tinte', (_, background, color) => {
    const picture = sheet(40, 40, background);
    paint(picture, 9, 9, 22, 22, mix(color, background, 0.5));
    paint(picture, 10, 10, 20, 20, color);
    const clean = removeBackground(picture);
    const [r, g, b, alpha] = pixel(clean, 9, 20) as [number, number, number, number];
    expect(alpha).toBeGreaterThan(90);
    expect(alpha).toBeLessThan(165);
    [r, g, b].forEach((value, i) => expect(Math.abs(value - color[i]!)).toBeLessThan(45));
    expect(pixel(clean, 20, 20)).toEqual([...color, 255]);
  });

  it('una pieza suelta y cercana va en el mismo recorte, y las motas se descartan', () => {
    const picture = sheet(200, 100, GREEN);
    paint(picture, 20, 30, 30, 50, BLACK);
    paint(picture, 30, 18, 10, 8, RED);
    paint(picture, 120, 30, 30, 50, BLACK);
    paint(picture, 180, 90, 1, 1, BLACK);
    const clean = removeBackground(picture);
    expect(findDrawings(clean)).toEqual([
      { x: 20, y: 18, width: 30, height: 62 },
      { x: 120, y: 30, width: 30, height: 50 },
    ]);
    expect(findDrawings(clean, { join: 1 })).toHaveLength(3);
  });

  it('una hoja sin fondo liso, o de un color apagado, da un error que lo explica', () => {
    const stripes = sheet(40, 40, GREEN);
    for (let x = 0; x < 40; x += 2) paint(stripes, x, 0, 1, 40, RED);
    expect(() => removeBackground(stripes)).toThrow(/no es de un color liso/);
    expect(() => removeBackground(sheet(40, 40, [230, 230, 230]))).toThrow(/verde o magenta/);
  });

  it('une fotogramas en columnas iguales, con los pies a la misma altura y el cuerpo centrado', () => {
    // Dos dibujos de distinto tamaño, sin nada de fondo.
    const strip = joinFrames([sheet(10, 20, RED), sheet(14, 16, BLACK)]);
    expect([strip.width, strip.height]).toEqual([28, 20]);
    expect(pixel(strip, 6, 19)).toEqual([...RED, 255]);
    expect(pixel(strip, 1, 19)[3]).toBe(0);
    expect(pixel(strip, 2, 19)[3]).toBe(255);
    expect(pixel(strip, 21, 19)).toEqual([...BLACK, 255]);
    expect(pixel(strip, 21, 3)[3]).toBe(0);
    expect(pixel(strip, 21, 4)[3]).toBe(255);
  });

  it('con rejilla, cada fotograma conserva su sitio en la celda aunque cambie de tamaño', () => {
    // Celdas de 20×20. Un cuerpo de 4×4 en (8, 8) de cada una, con el ala arriba en la primera y abajo en la segunda.
    const picture = { width: 40, height: 20, data: new Uint8ClampedArray(40 * 20 * 4) };
    for (const x of [8, 28]) paint(picture, x, 8, 4, 4, BLACK);
    paint(picture, 8, 4, 2, 4, RED);
    paint(picture, 26, 12, 2, 6, RED);
    const strip = joinCells(picture, [{ x: 8, y: 4, width: 4, height: 8 }, { x: 26, y: 8, width: 6, height: 10 }], [2, 1], 1);
    // Entre los dos ocupan de 6 a 12 a lo ancho y de 4 a 18 a lo alto, más el margen.
    expect([strip.width, strip.height]).toEqual([16, 16]);
    for (const left of [0, 8]) {
      expect(pixel(strip, left + 3, 5)).toEqual([...BLACK, 255]);
      expect(pixel(strip, left + 6, 8)).toEqual([...BLACK, 255]);
      expect(pixel(strip, left + 2, 5)[3]).toBe(0);
    }
    expect(pixel(strip, 3, 1)).toEqual([...RED, 255]);
    expect(pixel(strip, 9, 14)).toEqual([...RED, 255]);
  });

  it('con rejilla, un dibujo que se sale de su celda es un error', () => {
    const picture = { width: 40, height: 20, data: new Uint8ClampedArray(40 * 20 * 4) };
    expect(() => joinCells(picture, [{ x: 15, y: 0, width: 10, height: 5 }], [2, 1])).toThrow('se sale de su celda');
  });

  it('una hoja con un ángulo por columna da una fila por ángulo, con la peana siempre en el mismo sitio', () => {
    /** Una peana de 4 píxeles, a `base` del borde izquierdo, con un arma de 2 de alto encima. */
    const drawing = (width: number, height: number, base: number, color: Color): Picture => {
      const picture = { width, height, data: new Uint8ClampedArray(width * height * 4) };
      paint(picture, 0, 0, width, 2, color);
      paint(picture, base, height - 2, 4, 2, BLACK);
      return picture;
    };
    // Dos ángulos y dos fotogramas, en orden de lectura.
    const table = joinAngles([drawing(12, 20, 0, RED), drawing(10, 16, 6, GREEN), drawing(8, 20, 0, RED), drawing(10, 16, 6, GREEN)], 2);
    // De la peana al borde hay como mucho 10 píxeles: cada casilla mide el doble.
    expect([table.width, table.height]).toEqual([40, 40]);
    for (const [col, row] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const at = (x: number, y: number) => pixel(table, col * 20 + x, row * 20 + y);
      expect([7, 8, 11, 12].map((x) => at(x, 19)[3])).toEqual([0, 255, 255, 0]);
    }
    expect(pixel(table, 19, 0)).toEqual([...RED, 255]);
    expect(pixel(table, 2, 24)).toEqual([...GREEN, 255]);
    expect(pixel(table, 2, 23)[3]).toBe(0);
    expect(() => joinAngles([drawing(12, 20, 0, RED)], 2)).toThrow(/múltiplo de 2/);
  });

  it('un bastón que casi llega al suelo no cuenta como pie', () => {
    /** Dos pies de 6 píxeles, y si toca, un bastón de 2 más a la derecha. */
    const figure = (staff: boolean): Picture => {
      const picture = { width: 40, height: 50, data: new Uint8ClampedArray(40 * 50 * 4) };
      paint(picture, 10, 0, 16, 44, RED);
      paint(picture, 10, 44, 6, 6, BLACK);
      paint(picture, 20, 44, 6, 6, BLACK);
      if (staff) paint(picture, 36, 5, 2, 43, BLACK);
      return picture;
    };
    const table = joinAngles([figure(true), figure(false)], 1);
    const cell = table.width / 2;
    const foot = (col: number) => Array.from({ length: cell }, (_, x) => pixel(table, col * cell + x, 49)[3]).indexOf(255);
    expect(foot(0)).toBe(foot(1));
    expect(foot(0)).toBe(cell / 2 - 8);
  });

  it('el recorte lleva el margen pedido, también junto al borde de la hoja', () => {
    const picture = sheet(30, 30, GREEN);
    paint(picture, 1, 5, 6, 4, RED);
    const clean = removeBackground(picture);
    const cut = crop(clean, findDrawings(clean)[0]!, 3);
    expect([cut.width, cut.height]).toEqual([12, 10]);
    expect(pixel(cut, 3, 3)).toEqual([...RED, 255]);
    expect(pixel(cut, 0, 0)[3]).toBe(0);
  });
});
