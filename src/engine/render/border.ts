import type { GameMap, Point } from '../core/map';
import type { Cell } from '../core/types';

/**
 * Bordes dibujados. La imagen es un marco de 3×3 casillas con el hueco en la
 * del centro: de sus cuatro lados, sus esquinas y las del hueco salen todas las
 * uniones. Se cuenta en mitades de casilla, así que mide 6×6.
 */
export interface BorderPiece {
  /** Mitad de casilla del mapa en la que va. */
  to: Cell;
  /** Mitad de casilla del marco de la que sale. */
  from: Cell;
}

export function borderPieces(cells: readonly Cell[]): BorderPiece[] {
  const filled = new Set(cells.map(String));
  const has = (col: number, row: number): boolean => filled.has(`${col},${row}`);
  // Las vacías también cuentan: una esquina hacia dentro se redondea sobre ellas.
  const places = new Map<string, Cell>();
  for (const [col, row] of cells) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) places.set(`${col + dx},${row + dy}`, [col + dx, row + dy]);
  }

  const pieces: BorderPiece[] = [];
  for (const [col, row] of places.values()) {
    for (const qy of [0, 1]) {
      for (const qx of [0, 1]) {
        const [dx, dy] = [qx * 2 - 1, qy * 2 - 1];
        const beside = has(col + dx, row);
        const beyond = has(col, row + dy);
        const across = has(col + dx, row + dy);
        const add = (x: number, y: number): void => void pieces.push({ to: [col * 2 + qx, row * 2 + qy], from: [x, y] });
        if (!has(col, row)) {
          if (beside && beyond && across) add(2 + qx, 2 + qy);
        } else if (!beside && !beyond) add(qx * 5, qy * 5);
        // Junto a una esquina hacia dentro, el borde del hueco, que ya se curva.
        else if (!beyond && across && beside) add(2 + qx, 4 - qy * 3);
        else if (!beside && across && beyond) add(4 - qx * 3, 2 + qy);
        // Junto a una esquina sigue el trozo que tiene al lado en el marco; lejos, el central.
        else if (!beyond) add(has(col - dx, row) ? 2 + qx : 4 - qx * 3, qy * 5);
        else if (!beside) add(qx * 5, has(col, row - dy) ? 2 + qy : 4 - qy * 3);
        else if (!across) add(4 - qx * 3, 4 - qy * 3);
      }
    }
  }
  return pieces;
}

/** Mete un contorno hacia dentro, para que lo que lo rellena no asome por fuera de su borde. */
export function inset(loop: readonly Point[], distance: number): Point[] {
  return loop.map((point, i) => {
    const [before, after] = [loop.at(i - 1)!, loop[(i + 1) % loop.length]!];
    const [first, second] = [
      { x: before.y - point.y, y: point.x - before.x },
      { x: point.y - after.y, y: after.x - point.x },
    ];
    const straight = first.x === second.x && first.y === second.y;
    return {
      x: point.x + (straight ? first.x : first.x + second.x) * distance,
      y: point.y + (straight ? first.y : first.y + second.y) * distance,
    };
  });
}

/** Las casillas por las que pasan los caminos, con las de fuera del mapa. */
export function pathCells(map: GameMap): Cell[] {
  const cells = new Map<string, Cell>();
  for (const { points } of map.paths.values()) {
    points.forEach((point, i) => {
      const next = points[i + 1] ?? point;
      const steps = Math.round(Math.abs(next.x - point.x) + Math.abs(next.y - point.y));
      for (let step = 0; step <= steps; step++) {
        const part = steps === 0 ? 0 : step / steps;
        const cell: Cell = [Math.floor(point.x + (next.x - point.x) * part), Math.floor(point.y + (next.y - point.y) * part)];
        cells.set(String(cell), cell);
      }
    });
  }
  return [...cells.values()];
}
