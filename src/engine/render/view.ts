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
  /** Lado de una casilla. Es entero para que no queden rendijas entre ellas. */
  readonly cell: number;
  /** Esquina superior izquierda del mapa. */
  readonly originX: number;
  readonly originY: number;
  /** Las columnas del mapa bajan por la pantalla y las filas van a lo ancho. */
  readonly transposed: boolean;
}

/** Encaja el mapa centrado, y lo traspone solo si así las casillas son más grandes. */
export function fitView({ width, height, cols, rows, density = 1, headroom = 0 }: Viewport): View {
  const scale = Math.min(density, MAX_DENSITY);
  const canvasWidth = Math.floor(width * scale);
  const canvasHeight = Math.floor(height * scale);
  const cellFor = (across: number, down: number) =>
    Math.max(1, Math.floor(Math.min(canvasWidth / across, canvasHeight / (down + headroom))));

  const straight = cellFor(cols, rows);
  const swapped = cellFor(rows, cols);
  const transposed = swapped > straight;
  const cell = transposed ? swapped : straight;
  const [across, down] = transposed ? [rows, cols] : [cols, rows];
  return {
    cols,
    rows,
    width: canvasWidth,
    height: canvasHeight,
    density: scale,
    cell,
    originX: Math.floor((canvasWidth - cell * across) / 2),
    originY: Math.max(Math.floor((canvasHeight - cell * down) / 2), Math.ceil(headroom * cell)),
    transposed,
  };
}

/** De coordenadas del nivel, en casillas, a píxeles del lienzo. */
export function toScreen(view: View, x: number, y: number): { x: number; y: number } {
  const [across, down] = view.transposed ? [y, x] : [x, y];
  return { x: view.originX + across * view.cell, y: view.originY + down * view.cell };
}

/** Una dirección del nivel, vista en pantalla. */
export function screenDirection(view: View, dirX: number, dirY: number): { x: number; y: number } {
  return view.transposed ? { x: dirY, y: dirX } : { x: dirX, y: dirY };
}

/** Casilla que hay en un punto del lienzo, o `null` si cae fuera del mapa. */
export function cellAt(view: View, px: number, py: number): Cell | null {
  const across = Math.floor((px - view.originX) / view.cell);
  const down = Math.floor((py - view.originY) / view.cell);
  const [col, row] = view.transposed ? [down, across] : [across, down];
  return col >= 0 && row >= 0 && col < view.cols && row < view.rows ? [col, row] : null;
}
