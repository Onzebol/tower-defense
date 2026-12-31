import { describe, expect, it } from 'vitest';
import { fromGrid, gridSize, isInside, rowLength, toGrid } from '../../src/engine/core/isometric';
import { Game } from '../../src/engine/core/game';
import { GameMap } from '../../src/engine/core/map';
import type { Cell, GameDefinition, MapDef } from '../../src/engine/core/types';

const frame = { across: 4, down: 5 };
const all: Cell[] = [];
for (let row = 0; row < frame.down; row++) for (let col = 0; col < rowLength(4, row); col++) all.push([col, row]);

describe('casillas isométricas', () => {
  it('cada una tiene su sitio en la cuadrícula, y se puede volver', () => {
    expect(all).toHaveLength(4 + 3 + 4 + 3 + 4);
    const grid = all.map((cell) => toGrid(4, cell));
    expect(new Set(grid.map(String)).size).toBe(all.length);
    expect(grid.map((cell) => fromGrid(4, cell))).toEqual(all);
    for (const value of grid.flat()) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(gridSize(frame));
    }
  });

  it('la de abajo a la derecha es la siguiente columna, y la de abajo a la izquierda la siguiente fila', () => {
    const [col, row] = toGrid(4, [1, 2]);
    expect(toGrid(4, [1, 3])).toEqual([col + 1, row]);
    expect(toGrid(4, [0, 3])).toEqual([col, row + 1]);
    expect(toGrid(4, [2, 4])).toEqual([col + 2, row]);
  });

  it('dentro están exactamente las del rectángulo', () => {
    let inside = 0;
    for (let col = -2; col < 10; col++) for (let row = -2; row < 10; row++) if (isInside(frame, [col, row])) inside++;
    expect(inside).toBe(all.length);
    expect(all.every((cell) => isInside(frame, toGrid(4, cell)))).toBe(true);
  });
});

describe('un mapa isométrico', () => {
  const def: MapDef = {
    view: 'isometrica',
    cols: 4,
    rows: 5,
    layout: ['T...', '...', '....', '...', '...x'],
    legend: { T: { terrain: 'ground', prop: 'arbol' }, x: { terrain: 'agua', buildable: false } },
    paths: { camino: [[0, 0], [1, 2]] },
  };
  const at = (map: GameMap, cell: Cell) => map.cell(...toGrid(4, cell));

  it('lee el dibujo tal como se ve, y las medias casillas no existen', () => {
    const map = new GameMap({ ...def, paths: { camino: [[0, 1], [1, 3]] } });
    expect(at(map, [0, 0])).toMatchObject({ prop: 'arbol', buildable: false });
    expect(at(map, [3, 4])).toMatchObject({ terrain: 'agua', buildable: false });
    expect(at(map, [2, 1])).toMatchObject({ terrain: 'ground', buildable: true });
    let cells = 0;
    for (let col = 0; col < map.cols; col++) for (let row = 0; row < map.rows; row++) if (map.cell(col, row)) cells++;
    expect(cells).toBe(all.length);
    expect(map.frame).toEqual({ across: 4, down: 5 });
  });

  it('el camino sigue las diagonales y mide una por casilla', () => {
    const map = new GameMap({ ...def, paths: { camino: [[0, 0], [1, 2], [0, 4]] } });
    expect(map.defaultPath.length).toBe(4);
    for (const cell of [[0, 0], [0, 1], [1, 2], [0, 3], [0, 4]] as Cell[]) expect(at(map, cell)?.path, String(cell)).toBe(true);
    expect(at(map, [1, 1])?.path).toBe(false);
  });

  it('en la partida no se construye fuera del rectángulo', () => {
    const game = new Game(
      {
        id: 'p',
        name: 'P',
        rules: { startingMoney: 100, startingLives: 1 },
        towers: { arco: { name: 'Arco', cost: 1, range: 2, cooldown: 1, attack: { damage: 1 } } },
        enemies: { peon: { name: 'Peón', health: 1, speed: 1, reward: 1 } },
        levels: [{ id: 'uno', name: 'Uno', map: { ...def, paths: { camino: [[0, 0], [1, 2]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] }],
      } satisfies GameDefinition,
      'uno',
    );
    expect(game.canBuild('arco', 0, 0)).toEqual({ ok: false, reason: 'outside' });
    expect(game.canBuild('arco', ...toGrid(4, [2, 1]))).toEqual({ ok: true });
  });
});
