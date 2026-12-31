import { randomFrom, shuffle } from './random';
import type { Cell, MapDef, TerrainDef } from './types';
import type { Checker, JsonObject } from './validate';

/**
 * Mapas automáticos: en `map`, `auto` en vez de los caminos. Se convierten en
 * mapas normales al cargar. Los mismos números dan siempre el mismo mapa.
 */
export interface AutoMapDef {
  /** Casillas de camino, aproximadas. Por defecto, la cuarta parte del mapa. */
  length?: number;
  /** Ids de los adornos que se reparten. Por defecto, ninguno. */
  props?: string[];
  /** Cuántos adornos. Nunca ocupan más de la mitad de lo que deja libre el camino. Por defecto, uno por cada veinte casillas. */
  propCount?: number;
  /** Casillas en las que no se construye alrededor de la meta, para una meta grande. Por defecto, 0. */
  goalMargin?: number;
  /** Con otro número sale otro mapa. Por defecto, 1. */
  seed?: number;
}

export interface AutoMap extends Pick<MapDef, 'cols' | 'rows'> {
  auto: AutoMapDef;
}

/** El nombre del camino generado, para las oleadas escritas a mano. */
export const AUTO_PATH = 'camino';

const DEFAULT_LENGTH = 0.25;
const DEFAULT_PROPS = 0.05;
const MAX_SIDE = 40;
const MAX_MARGIN = 3;
/** Caminos que se prueban antes de quedarse con el que más se acerca a la longitud. */
const ATTEMPTS = 300;
/** Desvíos que se prueban para alargar el elegido, y cuántas veces se empieza de nuevo si no basta. */
const DETOURS = 1500;
const RETRIES = 5;
/** Lo que puede fallar la longitud sin avisar: 3 casillas o la décima parte. */
const tolerance = (length: number): number => Math.max(3, length * 0.1);
/** Casillas entre dos curvas, como poco: así entre dos tramos siempre cabe una torre. */
const MIN_RUN = 2;
const BLOCKED = '#';
const RIGHT: Cell = [1, 0];

type Random = () => number;

export function autoMap({ cols, rows, auto }: AutoMap): MapDef {
  const { props = [], goalMargin = 0, seed = 1 } = auto;
  const random = randomFrom(seed);
  const cells = findPath({ cols, rows, auto }, random);
  const goal = cells.at(-1)!;

  const grid = Array.from({ length: rows }, () => Array<string>(cols).fill('.'));
  const legend: Record<string, TerrainDef> = {};
  const onPath = new Set(cells.map(String));
  const free: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (distance([col, row], goal) <= goalMargin) {
        grid[row]![col] = goalMargin > 0 ? BLOCKED : '.';
      } else if (!onPath.has(String([col, row]))) free.push([col, row]);
    }
  }
  if (goalMargin > 0) legend[BLOCKED] = { terrain: 'ground', buildable: false };

  const count = props.length === 0 ? 0 : (auto.propCount ?? Math.round(cols * rows * DEFAULT_PROPS));
  shuffle(free, random)
    .slice(0, Math.min(count, Math.floor(free.length / 2)))
    .forEach(([col, row], i) => {
      const prop = i % props.length;
      const char = String.fromCodePoint('A'.codePointAt(0)! + prop);
      legend[char] = { terrain: 'ground', prop: props[prop]! };
      grid[row]![col] = char;
    });
  return { cols, rows, layout: grid.map((row) => row.join('')), legend, paths: { [AUTO_PATH]: corners(cells) } };
}

/**
 * Da paseos al azar desde la izquierda y, en cada curva, mira si desde ahí se
 * llega a la meta. De todos los caminos que llegan, el de longitud más parecida.
 */
function findPath({ cols, rows, auto }: AutoMap, random: Random): Cell[] {
  const { length = Math.round(cols * rows * DEFAULT_LENGTH), goalMargin: margin = 0 } = auto;
  const edge = Math.max(1, margin);
  const goalCol = cols - 1 - edge;
  const between = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
  const missBy = (cells: Cell[]) => Math.abs(cells.length - 1 - length);

  // Uno recto siempre se puede.
  const straight = new Walk(between(edge, rows - 1 - edge), cols);
  straight.go(RIGHT, goalCol + 1, () => true);
  let best = straight.cells;

  for (let attempt = 0; attempt < ATTEMPTS && missBy(best) > 0; attempt++) {
    const goal: Cell = [goalCol, between(edge, rows - 1 - edge)];
    const walk = new Walk(between(1, rows - 2), cols);
    // Por el borde solo pasa al entrar: si no, dejaría un lado del camino sin sitio para torres.
    const inside = ([col, row]: Cell) => (col >= 1 || walk.cells.length === 1) && col < cols - 1 && row >= 1 && row < rows - 1;
    const allowed = (cell: Cell) => inside(cell) && distance(cell, goal) > margin + 1;
    let step = RIGHT;
    while (walk.cells.length <= length + cols) {
      const longest = step[0] === 0 ? rows - 3 : Math.ceil(cols * 0.6);
      if (walk.go(step, between(MIN_RUN, Math.max(MIN_RUN, longest)), allowed) < MIN_RUN) break;
      if (step[0] !== 0) {
        const whole = finish(walk, goal, margin, allowed);
        if (whole && missBy(whole) < missBy(best)) best = whole;
      }
      const side = random() < 0.5 ? 1 : -1;
      const turns: Cell[] = step[0] === 0 ? [[side, 0], [-side, 0]] : [[0, side], [0, -side]];
      const turn = turns.find((way) => {
        const steps = walk.go(way, MIN_RUN, allowed);
        walk.undo(steps);
        return steps === MIN_RUN;
      });
      if (!turn) break;
      step = turn;
    }
  }
  const walked = best;
  for (let retry = 0; retry < RETRIES && missBy(best) > MIN_RUN; retry++) {
    const longer = lengthen(walked, { cols, rows, margin, length }, random);
    if (missBy(longer) < missBy(best)) best = longer;
  }
  return best;
}

/** Alarga un camino abriendo desvíos: un trozo recto se aparta unas casillas y vuelve. */
function lengthen(path: Cell[], { cols, rows, margin, length }: { cols: number; rows: number; margin: number; length: number }, random: Random): Cell[] {
  const below = (limit: number) => Math.floor(random() * limit);
  const goal = path.at(-1)!;
  const allowed = (cell: Cell) => cell[0] >= 1 && cell[0] < cols - 1 && cell[1] >= 1 && cell[1] < rows - 1 && distance(cell, goal) > margin + 1;
  let cells = path;
  for (let attempt = 0; attempt < DETOURS; attempt++) {
    const deepest = Math.min(Math.floor((length + 1 - (cells.length - 1)) / 2), Math.max(cols, rows));
    if (deepest < MIN_RUN) break;
    const from = 2 + below(cells.length - 2);
    const to = from + MIN_RUN + below(Math.max(cols, rows) / 2);
    const [start, end] = [cells[from], cells[to]];
    if (!start || !end || (start[0] !== end[0] && start[1] !== end[1])) continue;
    const depth = MIN_RUN + below(Math.min(deepest, 6) - MIN_RUN + 1);
    const side = random() < 0.5 ? 1 : -1;
    const way: Cell = start[0] === end[0] ? [side, 0] : [0, side];
    const moved = ([col, row]: Cell, by: number): Cell => [col + way[0] * by, row + way[1] * by];
    const steps = Array.from({ length: depth }, (_, i) => i + 1);
    const detour = [
      ...steps.map((by) => moved(start, by)),
      ...cells.slice(from + 1, to).map((cell) => moved(cell, depth)),
      ...steps.map((by) => moved(end, by)).reverse(),
    ];
    if (!detour.every(allowed)) continue;
    const longer = [...cells.slice(0, from + 1), ...detour, ...cells.slice(to)];
    if (isClear(longer)) cells = longer;
  }
  return cells;
}

/** Si el camino no se toca a sí mismo y no tiene dos curvas seguidas. */
function isClear(cells: Cell[]): boolean {
  const order = new Map(cells.map(([col, row], i) => [col * 1000 + row, i]));
  if (order.size < cells.length) return false;
  const turns = (i: number): boolean => {
    const [before, after] = [cells[i - 1], cells[i + 1]];
    return before !== undefined && after !== undefined && before[0] !== after[0] && before[1] !== after[1];
  };
  return cells.every(([col, row], i) => {
    if (turns(i) && turns(i + 1)) return false;
    for (let c = col - 1; c <= col + 1; c++) {
      for (let r = row - 1; r <= row + 1; r++) if ((order.get(c * 1000 + r) ?? i) > i + 2) return false;
    }
    return true;
  });
}

/** Desde el final de un tramo horizontal: sube o baja hasta la fila de la meta y entra recto. */
function finish(walk: Walk, goal: Cell, margin: number, allowed: (cell: Cell) => boolean): Cell[] | null {
  const [col, row] = walk.cells.at(-1)!;
  const rise = Math.abs(goal[1] - row);
  const left = goal[0] - col;
  if (rise < MIN_RUN || left < Math.max(MIN_RUN, margin + 1)) return null;
  const before = walk.cells.length;
  const arrives = walk.go([0, Math.sign(goal[1] - row)], rise, allowed) === rise && walk.go(RIGHT, left, () => true) === left;
  const cells = arrives ? [...walk.cells] : null;
  walk.undo(walk.cells.length - before);
  return cells;
}

/** Un camino que crece casilla a casilla sin tocarse. */
class Walk {
  readonly cells: Cell[];
  /** Las ocupadas, para no recorrer el camino entero a cada paso. */
  private readonly used = new Set<number>();

  constructor(row: number, private readonly cols: number) {
    this.cells = [[-1, row]];
    this.used.add(this.key(-1, row));
  }

  /** Avanza hasta `steps` casillas y dice cuántas ha podido. */
  go([dirCol, dirRow]: Cell, steps: number, allowed: (cell: Cell) => boolean): number {
    for (let done = 0; done < steps; done++) {
      const [col, row] = this.cells.at(-1)!;
      const cell: Cell = [col + dirCol, row + dirRow];
      if (!allowed(cell) || this.touches(cell)) return done;
      this.cells.push(cell);
      this.used.add(this.key(...cell));
    }
    return steps;
  }

  undo(steps: number): void {
    for (const cell of this.cells.splice(this.cells.length - steps, steps)) this.used.delete(this.key(...cell));
  }

  /** Si toca al camino, sin contar las dos últimas casillas, que son por donde viene. */
  private touches(cell: Cell): boolean {
    let near = 0;
    for (let col = cell[0] - 1; col <= cell[0] + 1; col++) {
      for (let row = cell[1] - 1; row <= cell[1] + 1; row++) if (this.used.has(this.key(col, row))) near++;
    }
    return near > this.cells.slice(-2).filter((last) => distance(cell, last) <= 1).length;
  }

  /** Con una columna de más por cada lado: el camino empieza fuera del mapa. */
  private key(col: number, row: number): number {
    return (row + 1) * (this.cols + 4) + col + 2;
  }
}

/** Solo las casillas donde cambia de dirección, con la primera y la última. */
function corners(cells: Cell[]): Cell[] {
  return cells.filter((_, i) => {
    const [before, after] = [cells[i - 1], cells[i + 1]];
    return !before || !after || (before[0] !== after[0] && before[1] !== after[1]);
  });
}

/** Casillas de separación, contando las diagonales como una. */
const distance = (a: Cell, b: Cell): number => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export function checkAutoMap(map: JsonObject, cols: number | undefined, rows: number | undefined, where: string, check: Checker): void {
  for (const key of ['paths', 'layout', 'legend']) {
    if (map[key] !== undefined) check.error(`${where}.${key}`, 'sobra: con «auto» lo genera el motor.');
  }
  if (map.view !== undefined && map.view !== 'rectangular') check.error(`${where}.view`, 'los mapas automáticos son solo rectangulares.');
  const before = check.problems.length;
  const { auto } = map;
  const here = `${where}.auto`;
  if (!check.object(auto, here)) return;
  const atMost = (key: string, value: number | undefined, most: number, why = ''): boolean => {
    if (value === undefined || value <= most) return true;
    check.error(`${here}.${key}`, `es demasiado: como mucho, ${most}${why}.`);
    return false;
  };
  const length = check.number(auto, 'length', here, { above: 0, integer: true, optional: true });
  const propCount = check.number(auto, 'propCount', here, { min: 0, integer: true, optional: true });
  const margin = check.number(auto, 'goalMargin', here, { min: 0, integer: true, optional: true });
  check.number(auto, 'seed', here, { integer: true, optional: true });
  if (auto.props !== undefined) {
    check.list(auto.props, `${here}.props`, 'un adorno').forEach((prop, i) => {
      if (typeof prop !== 'string' || prop === '') check.expected(`${here}.props[${i}]`, prop, 'el id de un adorno');
    });
  }
  if (!atMost('goalMargin', margin, MAX_MARGIN) || cols === undefined || rows === undefined) return;

  const fits = (key: string, value: number, least: number): boolean => {
    if (value >= least && value <= MAX_SIDE) return true;
    check.error(`${where}.${key}`, `con «auto», debe estar entre ${least} y ${MAX_SIDE}.`);
    return false;
  };
  const edge = Math.max(1, margin ?? 0);
  const fit = [fits('cols', cols, 5 + 2 * edge), fits('rows', rows, 3 + 2 * edge)];
  if (fit.includes(false)) return;
  const half = Math.floor((cols * rows) / 2);
  atMost('propCount', propCount, half, ', la mitad del mapa');
  if (length === undefined || check.problems.length > before) return;
  // Lo que cabe depende de la forma del mapa y de la semilla: se sabe haciéndolo.
  const def = auto as AutoMapDef;
  const found = findPath({ cols, rows, auto: def }, randomFrom(def.seed ?? 1)).length - 1;
  if (Math.abs(found - length) > tolerance(length)) {
    check.error(`${here}.length`, `no se consigue: con este tamaño y esta semilla sale de ${found} casillas.`);
  }
}
