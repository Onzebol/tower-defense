/** La valoración de una victoria. */
export interface StarResult {
  won: number;
  total: number;
  /** La siguiente que se puede conseguir, y con cuántas vidas. */
  next?: { stars: number; lives: number };
}

/** Para que un límite exacto no pida una vida de más por venir redondeado. */
const ROUNDING = 1e-9;

/** Ganar da una estrella, y cada límite alcanzado, otra. `limits` son partes de las vidas iniciales, de menor a mayor. */
export function starResult(limits: readonly number[], lives: number, startingLives: number): StarResult {
  const needed = limits.map((limit) => Math.ceil(limit * startingLives - ROUNDING));
  const reached = (count: number): number => 1 + needed.filter((least) => count >= least).length;
  const won = reached(lives);
  const next = needed.find((least) => lives < least);
  return { won, total: limits.length + 1, ...(next !== undefined && { next: { stars: reached(next), lives: next } }) };
}
