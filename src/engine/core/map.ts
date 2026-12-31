import { gridSize, isInside, toGrid, type Frame } from './isometric';
import type { Cell, MapDef, TerrainDef } from './types';

/** Punto del mapa, en casillas. El centro de la casilla (0, 0) es (0.5, 0.5). */
export interface Point {
  x: number;
  y: number;
}

export interface CellInfo {
  terrain: string;
  /** El terreno lo permite y no pasa ningún camino. No tiene en cuenta las torres. */
  buildable: boolean;
  prop?: string;
  /** La pisa algún camino. */
  path: boolean;
}

export interface PathData {
  id: string;
  /** Centros de las casillas donde empieza, gira y acaba. */
  points: Point[];
  /** Distancia desde la entrada hasta cada punto. */
  cumulative: number[];
  length: number;
}

export interface PathPosition extends Point {
  /** Dirección de avance (vector unitario). */
  dirX: number;
  dirY: number;
  /** Tramo en el que está: es la pista para la siguiente llamada. */
  segment: number;
}

const GROUND: TerrainDef = { terrain: 'ground' };

/** El mapa de un nivel ya interpretado. Espera datos validados con `validateGame`. */
export class GameMap {
  readonly cols: number;
  readonly rows: number;
  /** El rectángulo de un mapa isométrico. Sus casillas son solo una parte de la cuadrícula. */
  readonly frame: Frame | null;
  readonly paths: ReadonlyMap<string, PathData>;
  /** El primero de los datos: por donde entran los grupos que no dicen cuál. */
  readonly defaultPath: PathData;
  private readonly cells: (CellInfo | undefined)[];

  constructor(def: MapDef) {
    const frame = def.view === 'isometrica' ? { across: def.cols, down: def.rows } : null;
    const place = (cell: Cell): Cell => (frame ? toGrid(frame.across, cell) : cell);
    this.frame = frame;
    this.cols = frame ? gridSize(frame) : def.cols;
    this.rows = frame ? this.cols : def.rows;
    this.cells = Array<undefined>(this.cols * this.rows).fill(undefined);
    for (let row = 0; row < def.rows; row++) {
      for (let col = 0; col < def.cols; col++) {
        const [x, y] = place([col, row]);
        if (frame && !isInside(frame, [x, y])) continue;
        const { terrain, prop, buildable = prop === undefined } = def.legend?.[def.layout?.[row]?.[col] ?? '.'] ?? GROUND;
        this.cells[y * this.cols + x] = { terrain, buildable, path: false, ...(prop !== undefined && { prop }) };
      }
    }

    const paths = Object.entries(def.paths).map(([id, written]) => {
      const corners = written.map(place);
      this.markPath(corners);
      return buildPath(id, corners);
    });
    const [first] = paths;
    if (!first) throw new Error('El mapa debe tener al menos un camino.');
    this.defaultPath = first;
    this.paths = new Map(paths.map((path) => [path.id, path]));
  }

  /** La casilla, o `undefined` si está fuera del mapa. */
  cell(col: number, row: number): CellInfo | undefined {
    const inside = col >= 0 && row >= 0 && col < this.cols && row < this.rows;
    return inside ? this.cells[row * this.cols + col] : undefined;
  }

  private markPath(corners: Cell[]): void {
    let [col, row] = corners[0]!;
    this.markCell(col, row);
    for (const [endCol, endRow] of corners) {
      while (col !== endCol || row !== endRow) {
        col += Math.sign(endCol - col);
        row += Math.sign(endRow - row);
        this.markCell(col, row);
      }
    }
  }

  /** Un camino puede entrar desde fuera: esas casillas no existen y se ignoran. */
  private markCell(col: number, row: number): void {
    const cell = this.cell(col, row);
    if (!cell) return;
    cell.path = true;
    cell.buildable = false;
  }
}

function buildPath(id: string, corners: Cell[]): PathData {
  const points = corners.map(([col, row]) => ({ x: col + 0.5, y: row + 0.5 }));
  let length = 0;
  const cumulative = points.map((point, i) => {
    const previous = points[i - 1] ?? point;
    // Los tramos son rectos: uno de los dos sumandos siempre es 0.
    length += Math.abs(point.x - previous.x) + Math.abs(point.y - previous.y);
    return length;
  });
  return { id, points, cumulative, length };
}

/**
 * Posición a `distance` casillas de la entrada. Antes de la entrada o más allá
 * de la meta se queda en el extremo.
 *
 * `hint` es el `segment` de la llamada anterior: la búsqueda empieza ahí, así
 * que seguir a un enemigo no recorre el camino entero en cada paso.
 */
export function positionOn(path: PathData, distance: number, hint = 0): PathPosition {
  const { points, cumulative } = path;
  const last = points.length - 2;
  let segment = Math.min(Math.max(hint, 0), last);
  while (segment < last && cumulative[segment + 1]! <= distance) segment++;
  while (segment > 0 && cumulative[segment]! > distance) segment--;

  const from = points[segment]!;
  const to = points[segment + 1]!;
  const start = cumulative[segment]!;
  const length = cumulative[segment + 1]! - start;
  const along = Math.min(Math.max(distance - start, 0), length);
  const dirX = (to.x - from.x) / length;
  const dirY = (to.y - from.y) / length;
  return { x: from.x + dirX * along, y: from.y + dirY * along, dirX, dirY, segment };
}
