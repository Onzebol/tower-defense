import type { Cell } from './types';

/**
 * Los mapas isométricos: un rectángulo lleno de casillas en rombo. Las filas
 * impares van desplazadas media casilla y tienen una menos; las medias casillas
 * que quedan en los bordes son decorado.
 *
 *     ◇ ◇ ◇ ◇   fila 0
 *      ◇ ◇ ◇    fila 1
 *     ◇ ◇ ◇ ◇   fila 2
 *
 * En los datos se nombran como se ven: `[columna, fila]`. Por dentro la partida
 * usa la cuadrícula de siempre, girada: sus columnas bajan hacia la derecha y
 * sus filas hacia la izquierda. Así el núcleo no distingue un tipo del otro.
 */
export interface Frame {
  /** Casillas de una fila par. */
  across: number;
  /** Filas. Cada una baja media casilla respecto a la anterior. */
  down: number;
}

const isOdd = (row: number): boolean => Math.abs(row % 2) === 1;

export const rowLength = (across: number, row: number): number => (isOdd(row) ? across - 1 : across);

/** De como se ve en los datos a la cuadrícula. */
export function toGrid(across: number, [col, row]: Cell): Cell {
  const half = Math.floor(row / 2);
  return isOdd(row) ? [col + half + 1, half - col + across - 1] : [col + half, half - col + across - 1];
}

/** Al revés: qué casilla de los datos es una de la cuadrícula. */
export function fromGrid(across: number, [col, row]: Cell): Cell {
  return [Math.floor((col - row + across - 1) / 2), col + row + 1 - across];
}

/** Si una casilla de la cuadrícula está entera dentro del rectángulo. */
export function isInside({ across, down }: Frame, cell: Cell): boolean {
  const [col, row] = fromGrid(across, cell);
  return row >= 0 && row < down && col >= 0 && col < rowLength(across, row);
}

/** Lado de la cuadrícula en la que cabe el rectángulo. */
export const gridSize = ({ across, down }: Frame): number => across + Math.floor((down - 1) / 2);
