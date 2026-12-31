import { describe, expect, it } from 'vitest';
import { autoMap, type AutoMapDef } from '../../src/engine/core/autoMap';
import { Game } from '../../src/engine/core/game';
import { readGame } from '../../src/engine/core/levels';
import { GameMap } from '../../src/engine/core/map';
import type { Cell, GameDefinition, MapDef } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const make = (auto: AutoMapDef = {}, cols = 12, rows = 8) => autoMap({ cols, rows, auto });
const seeds = Array.from({ length: 30 }, (_, seed) => seed);
const SIZES = [[12, 8], [16, 9], [9, 12], [7, 5], [30, 20]] as const;

/** Todas las casillas del camino, en orden. */
function cellsOf(map: MapDef): Cell[] {
  const [first, ...corners] = map.paths.camino!;
  const cells: Cell[] = [first!];
  for (const [col, row] of corners) {
    for (let [c, r] = cells.at(-1)!; c !== col || r !== row; ) {
      c += Math.sign(col - c);
      r += Math.sign(row - r);
      cells.push([c, r]);
    }
  }
  return cells;
}
const definition = (map: unknown): GameDefinition =>
  ({
    id: 'g',
    name: 'G',
    rules: { startingMoney: 1, startingLives: 1 },
    towers: { t: { name: 'T', cost: 1, range: 1, cooldown: 1, attack: { damage: 1 } } },
    enemies: { e: { name: 'E', health: 1, speed: 1, reward: 1 } },
    levels: [{ id: 'n', name: 'N', map, waves: { count: 2, budget: 5 } }],
  }) as unknown as GameDefinition;
const problems = (map: unknown) => validateGame(definition(map)).map(({ level, where, message }) => `${level} ${where}: ${message}`);

describe('autoMap', () => {
  it('los mismos números dan el mismo mapa; otra semilla, otro', () => {
    expect(make({ seed: 4 })).toEqual(make({ seed: 4 }));
    expect(new Set(seeds.map((seed) => JSON.stringify(make({ seed }).paths))).size).toBeGreaterThan(20);
  });

  it.each(SIZES)('en %d×%d el mapa es válido y el camino ni se cruza ni se toca', (cols, rows) => {
    for (const seed of seeds) {
      const map = make({ seed, props: ['pino'], goalMargin: 1 }, cols, rows);
      expect(problems(map)).toEqual([]);
      const cells = cellsOf(map);
      expect(cells[0]![0]).toBe(-1);
      // Por el borde solo pasa al entrar.
      const onEdge = cells.slice(2).filter(([col, row]) => col < 1 || row < 1 || col > cols - 2 || row > rows - 2);
      expect(onEdge, `semilla ${seed}`).toEqual([]);
      const touching = cells.filter(([col, row], i) => cells.slice(i + 3).some(([c, r]) => Math.max(Math.abs(c - col), Math.abs(r - row)) <= 1));
      expect(touching, `semilla ${seed}`).toEqual([]);
    }
  });

  it('la longitud se acerca a la pedida', () => {
    for (const length of [16, 22, 30]) {
      for (const seed of seeds) expect(Math.abs(cellsOf(make({ seed, length })).length - 1 - length), `semilla ${seed}`).toBeLessThanOrEqual(3);
    }
  });

  it('los adornos son los pedidos, fuera del camino y del margen de la meta, donde no se construye', () => {
    for (const seed of seeds) {
      const def = make({ seed, props: ['pino', 'roca'], propCount: 9, goalMargin: 1 });
      const map = new GameMap(def);
      const [goalCol, goalRow] = def.paths.camino!.at(-1)!;
      let props = 0;
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 12; col++) {
          const cell = map.cell(col, row)!;
          const near = Math.max(Math.abs(col - goalCol), Math.abs(row - goalRow)) <= 1;
          if (cell.prop) props++;
          if (cell.prop) expect(cell.path || near).toBe(false);
          if (near) expect(cell.buildable && !cell.path).toBe(false);
        }
      }
      expect(props).toBe(9);
    }
  });
});

describe('en un juego', () => {
  it('al leerlo ya es un mapa normal, y el fichero no se toca', async () => {
    const auto = { cols: 12, rows: 8, auto: {} };
    const data = definition(auto);
    const { game, problems } = await readGame(async () => data, 'g');
    expect(problems).toEqual([]);
    expect(game.levels[0]!.map).toEqual(autoMap(auto));
    expect(game.levels[0]!.waves).toHaveLength(2);
    expect(data.levels[0]!.map).toEqual(auto);
    expect(new Game(data, 'n').level).toEqual(game.levels[0]);
  });

  it('dice qué está mal, sin lanzar', () => {
    const map = (auto: unknown, more = {}) => ({ cols: 12, rows: 8, auto, ...more });
    expect(problems(map(true))).toEqual(['error levels[0].map.auto: debe ser un objeto.']);
    expect(problems(map({ length: 0, props: [3], propCount: -1, goalMargin: 1.5, seed: 'a' }))).toEqual([
      'error levels[0].map.auto.length: debe ser un número entero mayor que 0.',
      'error levels[0].map.auto.propCount: debe ser un número entero mayor o igual que 0.',
      'error levels[0].map.auto.goalMargin: debe ser un número entero mayor o igual que 0.',
      'error levels[0].map.auto.seed: debe ser un número entero.',
      'error levels[0].map.auto.props[0]: debe ser el id de un adorno.',
    ]);
    expect(problems(map({}, { paths: {}, layout: [], legend: {}, view: 'isometrica' }))).toEqual([
      'error levels[0].map.paths: sobra: con «auto» lo genera el motor.',
      'error levels[0].map.layout: sobra: con «auto» lo genera el motor.',
      'error levels[0].map.legend: sobra: con «auto» lo genera el motor.',
      'error levels[0].map.view: los mapas automáticos son solo rectangulares.',
    ]);
    expect(problems(map({ length: 49, propCount: 49 }))).toEqual([
      'error levels[0].map.auto.length: es demasiado: como mucho, 48, la mitad del mapa.',
      'error levels[0].map.auto.propCount: es demasiado: como mucho, 48, la mitad del mapa.',
    ]);
  });

  it('el mapa tiene que tener sitio y un tamaño razonable', () => {
    expect(problems({ cols: 4, rows: 4, auto: {} })).toEqual([
      'error levels[0].map.cols: con «auto», debe estar entre 7 y 40.',
      'error levels[0].map.rows: con «auto», debe estar entre 5 y 40.',
    ]);
    expect(problems({ cols: 1e9, rows: 8, auto: { goalMargin: 1e9 } })).toEqual([
      'error levels[0].map.auto.goalMargin: es demasiado: como mucho, 3.',
    ]);
    expect(problems({ cols: 1e9, rows: 8, auto: {} })).toHaveLength(1);
  });
});
