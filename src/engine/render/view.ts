import { isInside, type Frame } from '../core/isometric';
import type { Point } from '../core/map';
import type { Cell } from '../core/types';

/** Más densidad apenas se nota en un móvil y multiplica los píxeles que pintar. */
const MAX_DENSITY = 2;

/** El hueco disponible, en píxeles CSS, y el mapa que tiene que caber en él. */
export interface Viewport {
  width: number;
  height: number;
  cols: number;
  rows: number;
  /** `devicePixelRatio`: píxeles del lienzo por cada píxel CSS. Por defecto, 1. */
  density?: number;
  /** Sitio que se deja libre encima del mapa, en casillas, para lo que sobresale de la primera fila. */
  headroom?: number;
  /** El rectángulo de un mapa isométrico, que tiene las casillas en rombo. */
  frame?: Frame | null;
}

/**
 * Cómo se coloca el mapa en el lienzo. Todo va en píxeles del lienzo: para
 * pasar una posición del puntero, que viene en píxeles CSS, se multiplica por
 * `density`.
 */
export interface View {
  readonly cols: number;
  readonly rows: number;
  /** Tamaño del lienzo. */
  readonly width: number;
  readonly height: number;
  readonly density: number;
  /**
   * A cuántos píxeles se pinta una casilla de ancho de lo que está de pie. En
   * rectangular es también el lado de las casillas, y entero para que no queden
   * rendijas entre ellas.
   */
  readonly cell: number;
  /** Dónde queda la esquina (0, 0) de la cuadrícula. En isométrica suele caer fuera del mapa. */
  readonly originX: number;
  readonly originY: number;
  /** Las columnas del mapa bajan por la pantalla y las filas van a lo ancho. */
  readonly transposed: boolean;
  /** El rectángulo de un mapa isométrico, o `null`. */
  readonly frame: Frame | null;
  /** Lo que ocupa el mapa en el lienzo. */
  readonly area: { x: number; y: number; width: number; height: number };
  /** Lo que se avanza en pantalla por cada columna y por cada fila. */
  readonly colAxis: Point;
  readonly rowAxis: Point;
}

/**
 * Encaja el mapa centrado. El rectangular se traspone solo si así las casillas
 * son más grandes; el isométrico no se puede, porque sus dibujos están de pie.
 */
export function fitView(viewport: Viewport): View {
  return viewport.frame ? fitIsometric(viewport, viewport.frame) : fitFlat(viewport);
}

function canvasOf({ width, height, density = 1 }: Viewport): { width: number; height: number; density: number } {
  const scale = Math.min(density, MAX_DENSITY);
  return { width: Math.floor(width * scale), height: Math.floor(height * scale), density: scale };
}

function fitFlat(viewport: Viewport): View {
  const { cols, rows, headroom = 0 } = viewport;
  const canvas = canvasOf(viewport);
  const cellFor = (across: number, down: number) =>
    Math.max(1, Math.floor(Math.min(canvas.width / across, canvas.height / (down + headroom))));

  const straight = cellFor(cols, rows);
  const swapped = cellFor(rows, cols);
  const transposed = swapped > straight;
  const cell = transposed ? swapped : straight;
  const [across, down] = transposed ? [rows, cols] : [cols, rows];
  const originX = Math.floor((canvas.width - cell * across) / 2);
  const originY = Math.max(Math.floor((canvas.height - cell * down) / 2), Math.ceil(headroom * cell));
  return {
    cols,
    rows,
    ...canvas,
    cell,
    originX,
    originY,
    area: { x: originX, y: originY, width: cell * across, height: cell * down },
    frame: null,
    transposed,
    ...flatAxes(cell, transposed),
  };
}

const flatAxes = (cell: number, transposed: boolean): Pick<View, 'colAxis' | 'rowAxis'> => {
  const [across, down] = [{ x: cell, y: 0 }, { x: 0, y: cell }];
  return transposed ? { colAxis: down, rowAxis: across } : { colAxis: across, rowAxis: down };
};

function fitIsometric(viewport: Viewport, frame: Frame): View {
  const { cols, rows, headroom = 0 } = viewport;
  const canvas = canvasOf(viewport);
  // Medidas en casillas de dibujo (`cell`): un círculo del suelo mide de ancho
  // lo mismo que en rectangular, y la mitad de alto.
  const halfWidth = Math.SQRT1_2;
  const halfHeight = halfWidth / 2;
  const across = frame.across * 2 * halfWidth;
  const down = (frame.down + 1) * halfHeight;
  // El centro de una casilla queda más cerca de su punta que de su lado en rectangular.
  const above = headroom > 0 ? headroom + 0.5 - halfHeight : 0;
  const cell = Math.max(1, Math.min(canvas.width / across, canvas.height / (down + above)));
  const area = {
    x: (canvas.width - across * cell) / 2,
    y: Math.max((canvas.height - down * cell) / 2, above * cell),
    width: across * cell,
    height: down * cell,
  };
  return {
    cols,
    rows,
    ...canvas,
    cell,
    originX: area.x + area.width / 2,
    originY: area.y + (1 - frame.across) * halfHeight * cell,
    area,
    frame,
    transposed: false,
    colAxis: { x: halfWidth * cell, y: halfHeight * cell },
    rowAxis: { x: -halfWidth * cell, y: halfHeight * cell },
  };
}

/** De coordenadas del nivel, en casillas, a píxeles del lienzo. */
export function toScreen({ originX, originY, colAxis, rowAxis }: View, x: number, y: number): Point {
  return { x: originX + x * colAxis.x + y * rowAxis.x, y: originY + x * colAxis.y + y * rowAxis.y };
}

/** Una dirección del nivel, vista en pantalla. */
export function screenDirection({ colAxis, rowAxis, cell }: View, dirX: number, dirY: number): Point {
  return { x: (dirX * colAxis.x + dirY * rowAxis.x) / cell, y: (dirX * colAxis.y + dirY * rowAxis.y) / cell };
}

/** Punto del mapa, en casillas, que hay en uno del lienzo. Puede caer fuera. */
export function fromScreen({ originX, originY, colAxis, rowAxis }: View, px: number, py: number): Point {
  const [dx, dy] = [px - originX, py - originY];
  const area = colAxis.x * rowAxis.y - colAxis.y * rowAxis.x;
  return { x: (dx * rowAxis.y - dy * rowAxis.x) / area, y: (dy * colAxis.x - dx * colAxis.y) / area };
}

/** Casilla que hay en un punto del lienzo, o `null` si cae fuera del mapa. */
export function cellAt(view: View, px: number, py: number): Cell | null {
  const { cols, rows, frame } = view;
  const at = fromScreen(view, px, py);
  const [col, row] = [Math.floor(at.x), Math.floor(at.y)];
  const inside = frame ? isInside(frame, [col, row]) : col >= 0 && row >= 0 && col < cols && row < rows;
  return inside ? [col, row] : null;
}

/** El suelo de una vista isométrica: se pinta con `view`, que es rectangular, bajo la transformación `slant`. */
export function slantedFloor({ cols, rows, width, height, density, cell, originX, originY, colAxis, rowAxis, area }: View): {
  view: View;
  slant: [a: number, b: number, c: number, d: number, e: number, f: number];
} {
  const flat = { cols, rows, width, height, density, cell, originX: 0, originY: 0, area, frame: null, transposed: false };
  return {
    view: { ...flat, ...flatAxes(cell, false) },
    slant: [colAxis.x / cell, colAxis.y / cell, rowAxis.x / cell, rowAxis.y / cell, originX, originY],
  };
}
