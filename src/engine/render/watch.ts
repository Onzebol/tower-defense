import type { PathData } from '../core/map';

/** A quién mira una torre mientras no tiene a nadie a tiro. */

interface Walker {
  readonly path: PathData;
  /** Casillas recorridas desde la entrada. */
  readonly traveled: number;
}

interface Reach {
  x: number;
  y: number;
  range: number;
}

/** Casillas que le faltan por andar a un enemigo para entrar en un alcance: 0 si ya está dentro, infinito si no va a entrar. */
export function distanceToRange({ path: { points, cumulative }, traveled }: Walker, { x, y, range }: Reach): number {
  for (let i = 0; i < points.length - 1; i++) {
    const end = cumulative[i + 1]!;
    if (end < traveled) continue;
    const from = points[i]!;
    const to = points[i + 1]!;
    const start = cumulative[i]!;
    const dirX = (to.x - from.x) / (end - start);
    const dirY = (to.y - from.y) / (end - start);
    // El punto del tramo más cercano a la torre, y lo que hay de él al borde del alcance.
    const middle = start + (x - from.x) * dirX + (y - from.y) * dirY;
    const aside = Math.abs((x - from.x) * dirY - (y - from.y) * dirX);
    if (aside > range) continue;
    const half = Math.sqrt(range * range - aside * aside);
    const enters = Math.max(middle - half, start, traveled);
    if (enters <= Math.min(middle + half, end)) return enters - traveled;
  }
  return Infinity;
}

/** El enemigo que antes entra en el alcance siguiendo su camino, o `null` si no va a entrar ninguno. */
export function nextToArrive<T extends Walker>(enemies: readonly T[], reach: Reach): T | null {
  let next: T | null = null;
  let least = Infinity;
  for (const enemy of enemies) {
    const distance = distanceToRange(enemy, reach);
    if (distance < least) [next, least] = [enemy, distance];
  }
  return next;
}
