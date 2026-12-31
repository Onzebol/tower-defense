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

/** Los mapas grandes tardan: con el equipo cargado, los 5 segundos de siempre se quedan cortos. */
const PATIENCE = 30_000;

describe('autoMap', { timeout: PATIENCE }, () => {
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

  it.each([...SIZES, [40, 40]] as const)('en %d×%d la longitud se acerca a la pedida', (cols, rows) => {
    const missBy = (length: number, auto: AutoMapDef) => Math.abs(cellsOf(make(auto, cols, rows)).length - 1 - length);
    const usual = Math.round(cols * rows * 0.25);
    const short = Math.round(cols * rows * 0.2);
    for (const seed of seeds) {
      expect(missBy(usual, { seed, goalMargin: 1 }), `semilla ${seed}`).toBeLessThanOrEqual(Math.max(3, usual * 0.1));
      expect(missBy(short, { seed, length: short }), `semilla ${seed}`).toBeLessThanOrEqual(Math.max(3, short * 0.1));
    }
  });

  it('aunque se pida un camino muy largo, no se toca ni tiene dos curvas pegadas', () => {
    for (const [cols, rows] of [[12, 8], [16, 9], [20, 12]] as const) {
      for (const seed of seeds) {
        const map = make({ seed, length: Math.round(cols * rows * 0.4) }, cols, rows);
        const cells = cellsOf(map);
        expect(cells.filter(([col, row], i) => cells.slice(i + 3).some(([c, r]) => Math.max(Math.abs(c - col), Math.abs(r - row)) <= 1)), `semilla ${seed}`).toEqual([]);
        const corners = map.paths.camino!;
        const runs = corners.slice(1).map(([c, r], i) => Math.abs(c - corners[i]![0]) + Math.abs(r - corners[i]![1]));
        expect(Math.min(...runs), `semilla ${seed}`).toBeGreaterThanOrEqual(2);
      }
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

it('por mucho que se pida, siempre queda sitio para torres', { timeout: PATIENCE }, () => {
  for (const [cols, rows, goalMargin] of [[7, 5, 0], [7, 5, 1], [9, 7, 2], [11, 9, 3], [12, 8, 0], [40, 40, 3]] as const) {
    for (const seed of seeds.slice(0, 10)) {
      const def = make({ seed, goalMargin, length: 1600, props: ['pino'], propCount: Math.floor((cols * rows) / 2) }, cols, rows);
      expect(problems(def)).toEqual([]);
      const map = new GameMap(def);
      let free = 0;
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) if (map.cell(col, row)!.buildable && !map.cell(col, row)!.path) free++;
      expect(free / (cols * rows), `${cols}×${rows}, semilla ${seed}`).toBeGreaterThan(0.1);
    }
  }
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
    expect(problems(map({ propCount: 49 }))).toEqual(['error levels[0].map.auto.propCount: es demasiado: como mucho, 48, la mitad del mapa.']);
  });

  it('si no cabe un camino tan largo o tan corto, dice cuánto mide el que cabe, y con ese vale', () => {
    for (const length of [2, 90, 1e9]) {
      const [problem, ...rest] = problems({ cols: 12, rows: 8, auto: { length } });
      expect(rest).toEqual([]);
      const [, fits] = /^error levels\[0\]\.map\.auto\.length: no se consigue: con este tamaño y esta semilla sale de (\d+) casillas\.$/.exec(problem!)!;
      expect(problems({ cols: 12, rows: 8, auto: { length: Number(fits) } })).toEqual([]);
    }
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
