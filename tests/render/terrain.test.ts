import { describe, expect, it } from 'vitest';
import { GameMap } from '../../src/engine/core/map';
import type { Cell, MapDef } from '../../src/engine/core/types';
import { contour, outline, terrainLayers, wavy } from '../../src/engine/render/terrain';

describe('outline', () => {
  const area = (loop: { x: number; y: number }[]) =>
    loop.reduce((sum, a, i) => {
      const b = loop[(i + 1) % loop.length]!;
      return sum + (a.x * b.y - b.x * a.y) / 2;
    }, 0);

  it('une las casillas vecinas en un solo contorno, sin lados por dentro', () => {
    const [loop, ...rest] = outline([[0, 0], [1, 0], [1, 1]]);
    expect(rest).toEqual([]);
    expect(loop).toHaveLength(8);
    expect(area(loop!)).toBe(3);
  });

  it('dos que solo se tocan en una esquina van por separado, y un hueco es otro contorno al revés', () => {
    expect(outline([[0, 0], [1, 1]]).map(area)).toEqual([1, 1]);
    const ring: Cell[] = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
    expect(outline(ring).map(area).sort((a, b) => a - b)).toEqual([-1, 9]);
  });
});

describe('terrainLayers', () => {
  const legend = { A: { terrain: 'agua' }, E: { terrain: 'empedrado' } };
  const paths = { p: [[0, 0], [1, 0]] as Cell[] };
  const layersOf = (def: Partial<MapDef>) => terrainLayers(new GameMap({ cols: 4, rows: 3, legend, paths, ...def }));

  it('el terreno que más hay va debajo, entero; los demás son capas encima', () => {
    const { base, layers } = layersOf({ layout: ['....', '.AA.', '...E'] });
    expect(base).toBe('ground');
    expect(layers.map(({ terrain }) => terrain)).toEqual(['agua', 'empedrado']);
    expect(layers[0]!.cells).toEqual([[1, 1], [2, 1]]);
  });

  it('una capa que llega al borde sigue por fuera: ahí no hay orilla', () => {
    const { layers } = layersOf({ layout: ['....', '...A', '....'] });
    expect(layers[0]!.cells).toContainEqual([4, 1]);
    expect(layers[0]!.cells).not.toContainEqual([4, 0]);
  });

  it('en un mapa isométrico, las medias casillas del borde siguen a sus vecinas', () => {
    const { layers } = layersOf({ view: 'isometrica', cols: 3, rows: 5, layout: ['..A', '..', '..A', '..', '...'], paths: { p: [[0, 0], [0, 1]] } });
    // Entre las dos de agua del borde derecho hay media casilla: sus dos vecinas son agua.
    expect(layers[0]!.cells.length).toBeGreaterThan(2);
  });

  it('un mapa de un solo terreno no tiene capas', () => {
    expect(layersOf({})).toEqual({ base: 'ground', layers: [] });
  });
});

it('wavy ondula el contorno poco y siempre igual', () => {
  const [loop] = outline([[2, 3]]);
  const curve = wavy(loop!);
  expect(curve).toHaveLength(8);
  expect(wavy(loop!)).toEqual(curve);
  expect(curve[0]).not.toEqual(loop![0]);
  loop!.forEach((point, i) => expect(Math.hypot(curve[i * 2]!.x - point.x, curve[i * 2]!.y - point.y)).toBeLessThan(0.1));
});

describe('contour: cada estilo elige cómo son las esquinas', () => {
  const [loop] = outline([[0, 0], [1, 0]]);
  const ends = (corners: Parameters<typeof contour>[1]) => contour(loop!, corners).map(({ to }) => [to.x, to.y]);

  it('square sigue las casillas tal cual', () => {
    expect(contour(loop!, 'square').every(({ control }) => control === undefined)).toBe(true);
    expect(ends('square')).toEqual(loop!.map(({ x, y }) => [x, y]));
  });

  it('bevel corta las esquinas en recto y round en curva, sin tocar los lados rectos', () => {
    for (const corners of ['bevel', 'round'] as const) {
      const steps = contour(loop!, corners);
      // Cuatro esquinas con dos puntos cada una, y dos vértices en medio de un lado.
      expect(steps).toHaveLength(10);
      expect(ends(corners)).toContainEqual([1, 0]);
      expect(ends(corners)).not.toContainEqual([0, 0]);
      expect(steps.filter(({ control }) => control)).toHaveLength(corners === 'round' ? 4 : 0);
    }
  });

  it('wavy es todo curva', () => {
    expect(contour(loop!, 'wavy').every(({ control }) => control)).toBe(true);
  });
});
