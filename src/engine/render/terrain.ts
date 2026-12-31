import type { GameMap, Point } from '../core/map';
import type { Cell } from '../core/types';
import type { Corners } from './art';

/**
 * Las superficies del suelo. El terreno más común va debajo de todo y los demás
 * son manchas encima, con el contorno que pida el estilo: así dos terrenos
 * cualesquiera se juntan sin dibujar piezas de unión para cada pareja.
 */
export interface TerrainLayer {
  terrain: string;
  /** Sus casillas, más las de fuera del mapa por las que sigue. */
  cells: Cell[];
}

/** Casillas de más alrededor del mapa, para que el contorno acabe fuera de la vista. */
const MARGIN = 2;
/** Dónde empieza a cortarse una esquina, en casillas. */
const CUT = 0.28;
/** Lo que se aparta el contorno de la línea recta, en casillas. */
const WOBBLE = 0.07;

export function terrainLayers(map: GameMap): { base: string; layers: TerrainLayer[] } {
  const terrains = new Map<string, string>();
  const totals = new Map<string, number>();
  const visit = (margin: number, see: (col: number, row: number, key: string) => void): void => {
    for (let row = -margin; row < map.rows + margin; row++) {
      for (let col = -margin; col < map.cols + margin; col++) see(col, row, `${col},${row}`);
    }
  };
  visit(0, (col, row, key) => {
    const cell = map.cell(col, row);
    if (!cell) return;
    terrains.set(key, cell.terrain);
    totals.set(cell.terrain, (totals.get(cell.terrain) ?? 0) + 1);
  });
  const [base] = [...totals].reduce((most, entry) => (entry[1] > most[1] ? entry : most));

  // Hacia fuera, cada casilla sigue a las que toca, si coinciden.
  for (let ring = 0; ring < MARGIN; ring++) {
    const next: [string, string][] = [];
    visit(MARGIN, (col, row, key) => {
      if (terrains.has(key)) return;
      const around = [[col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]].flatMap(([c, r]) => terrains.get(`${c},${r}`) ?? []);
      if (around.length > 0) next.push([key, around.every((terrain) => terrain === around[0]) ? around[0]! : base]);
    });
    for (const [key, terrain] of next) terrains.set(key, terrain);
  }

  const layers = [...totals.keys()].filter((terrain) => terrain !== base).map((terrain): TerrainLayer => ({ terrain, cells: [] }));
  visit(MARGIN, (col, row, key) => layers.find(({ terrain }) => terrain === terrains.get(key))?.cells.push([col, row]));
  return { base, layers };
}

/**
 * El contorno de un grupo de casillas, vértice a vértice: uno por cada trozo
 * suelto, y otro en sentido contrario por cada hueco.
 */
export function outline(cells: readonly Cell[]): Point[][] {
  const filled = new Set(cells.map(String));
  // Los lados sin vecina, en el sentido de las agujas del reloj: [desde, avance].
  const sides = new Map<string, { from: Point; dx: number; dy: number }[]>();
  const add = (x: number, y: number, dx: number, dy: number): void => {
    const key = `${x},${y}`;
    sides.set(key, [...(sides.get(key) ?? []), { from: { x, y }, dx, dy }]);
  };
  for (const [col, row] of cells) {
    if (!filled.has(`${col},${row - 1}`)) add(col, row, 1, 0);
    if (!filled.has(`${col + 1},${row}`)) add(col + 1, row, 0, 1);
    if (!filled.has(`${col},${row + 1}`)) add(col + 1, row + 1, -1, 0);
    if (!filled.has(`${col - 1},${row}`)) add(col, row + 1, 0, -1);
  }

  const loops: Point[][] = [];
  for (const start of sides.values()) {
    while (start.length > 0) {
      const loop: Point[] = [];
      let side = start.pop();
      while (side) {
        const { from, dx, dy } = side;
        loop.push(from);
        const next: { from: Point; dx: number; dy: number }[] = sides.get(`${from.x + dx},${from.y + dy}`) ?? [];
        // Donde dos casillas se tocan solo en la esquina, se sigue por la misma.
        const same = next.findIndex((other) => other.dx === -dy && other.dy === dx);
        side = next.splice(Math.max(same, 0), 1)[0];
      }
      loops.push(loop);
    }
  }
  return loops;
}

/** Un paso del contorno: hasta dónde llega y, si es curvo, hacia dónde se curva. Empieza donde acaba el último. */
export interface Step {
  to: Point;
  control?: Point;
}

export function contour(loop: readonly Point[], corners: Corners): Step[] {
  if (corners === 'square') return loop.map((to) => ({ to }));
  if (corners === 'wavy') {
    const points = wavy(loop);
    return points.map((control, i) => ({ to: between(control, points[(i + 1) % points.length]!, 0.5), control }));
  }
  return loop.flatMap((point, i): Step[] => {
    const [before, after] = [loop.at(i - 1)!, loop[(i + 1) % loop.length]!];
    if (before.x === after.x || before.y === after.y) return [{ to: point }];
    const end = between(point, after, CUT);
    return [{ to: between(point, before, CUT) }, corners === 'round' ? { to: end, control: point } : { to: end }];
  });
}

const between = (a: Point, b: Point, part: number): Point => ({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part });

/** Puntos de control de la curva de un contorno: vértices y mitades de lado, algo movidos. Siempre los mismos. */
export function wavy(loop: readonly Point[]): Point[] {
  return loop.flatMap((point, i) => {
    const next = loop[(i + 1) % loop.length]!;
    return [point, { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 }].map(({ x, y }) => ({
      x: x + shift(x, y),
      y: y + shift(y + 57, x),
    }));
  });
}

/** Un desvío fijo para cada sitio, de -WOBBLE a WOBBLE. */
function shift(a: number, b: number): number {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return (value - Math.floor(value) - 0.5) * 2 * WOBBLE;
}
