import { describe, expect, it } from 'vitest';
import { GameMap } from '../../src/engine/core/map';
import type { Cell } from '../../src/engine/core/types';
import { borderPieces, inset, pathCells } from '../../src/engine/render/border';
import { outline } from '../../src/engine/render/terrain';

/** `a,b` de la mitad de casilla del mapa → la de la pieza de la que sale. */
const pieces = (cells: Cell[]) => new Map(borderPieces(cells).map(({ to, from }) => [String(to), String(from)]));

describe('borderPieces', () => {
  it('una casilla suelta son las cuatro esquinas del marco', () => {
    expect([...pieces([[2, 1]])]).toEqual([['4,2', '0,0'], ['5,2', '5,0'], ['4,3', '0,5'], ['5,3', '5,5']]);
  });

  it('en un pasillo, los lados siguen a la esquina y luego se repite el tramo central', () => {
    const found = pieces([[0, 0], [1, 0], [2, 0]]);
    expect([0, 1, 2, 3, 4, 5].map((x) => found.get(`${x},0`))).toEqual(['0,0', '1,0', '2,0', '3,0', '4,0', '5,0']);
    const long = pieces([[0, 0], [1, 0], [2, 0], [3, 0]]);
    expect([2, 3, 4, 5].map((x) => long.get(`${x},1`))).toEqual(['2,5', '3,5', '2,5', '3,5']);
  });

  it('una esquina hacia dentro sale del hueco del marco, y ocupa también un poco de la casilla vacía', () => {
    const found = pieces([[0, 0], [1, 0], [0, 1]]);
    expect(found.get('1,1')).toBe('1,1');
    expect(found.get('2,2')).toBe('2,2');
    // A sus lados, el borde ya se está curvando.
    expect(found.get('2,1')).toBe('2,1');
    expect(found.get('1,2')).toBe('1,2');
  });

  it('por dentro no hay borde, y dos casillas en diagonal no se unen', () => {
    const square: Cell[] = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col): Cell => [col, row]));
    const inner = pieces(square);
    expect(['2,2', '3,2', '2,3', '3,3'].some((key) => inner.has(key))).toBe(false);
    expect(pieces([[0, 0], [1, 1]]).size).toBe(8);
  });
});

it('inset mete el contorno hacia dentro, también en las esquinas interiores', () => {
  const [loop] = outline([[0, 0], [1, 0], [0, 1]]);
  const moved = inset(loop!, 0.1).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`);
  expect(moved).toEqual(expect.arrayContaining(['0.1,0.1', '1.9,0.1', '1.9,0.9', '0.9,0.9', '0.9,1.9', '0.1,1.9']));
});

it('pathCells recorre el camino entero, también lo de fuera del mapa', () => {
  const map = new GameMap({ cols: 4, rows: 3, paths: { p: [[-1, 1], [1, 1], [1, 2]], q: [[1, 0], [1, 2]] } });
  expect(pathCells(map).map(String).sort()).toEqual(['-1,1', '0,1', '1,0', '1,1', '1,2']);
});
