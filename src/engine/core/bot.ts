import { Game, STEP, type Phase } from './game';
import type { GameMap } from './map';
import type { Cell, GameDefinition } from './types';

/** Juega una partida: se llama antes de cada paso y da las órdenes que quiera. */
export type Strategy = (game: Game) => void;

export interface PlayResult {
  phase: Phase;
  lives: number;
  /** Oleadas lanzadas. */
  wave: number;
  /** Segundos simulados. */
  time: number;
  /** Se ha llegado al tope sin que la partida acabara. */
  timedOut: boolean;
}

/** Juega un nivel entero sin pantalla. `maxTime` son segundos simulados. */
export function playLevel(
  def: GameDefinition,
  levelId: string,
  strategy: Strategy,
  { maxTime = 3600 }: { maxTime?: number } = {},
): PlayResult {
  const game = new Game(def, levelId);
  while (!game.finished && game.time < maxTime) {
    strategy(game);
    game.step(STEP);
  }
  const { phase, lives, wave, time } = game;
  return { phase, lives, wave, time, timedOut: !game.finished };
}

/** No construye nada: solo lanza las oleadas. */
export const passive: Strategy = (game) => {
  game.startNextWave();
};

/**
 * Compra la torre que más daño haría a quien recorra el camino por lo que
 * cuesta y la pone donde cubre más. Si aún no puede pagarla, ahorra; mientras
 * tanto lanza las oleadas. En la primera gasta todo lo que tiene.
 */
export function greedy(): Strategy {
  // Si no pudo comprar, no vuelve a buscar casilla hasta que tenga más dinero.
  let triedWith = -1;
  return (game) => {
    if (game.money > triedWith) {
      while (buyOne(game));
      triedWith = game.money;
    }
    game.startNextWave();
  };
}

function buyOne(game: Game): boolean {
  let best: { id: string; cell: Cell; cost: number; value: number } | null = null;
  for (const [id, { cost, cooldown, attack }] of Object.entries(game.def.towers)) {
    // Antes de la primera oleada no entra dinero: ahorrar no sirve de nada.
    if (cost > game.money && game.wave === 0) continue;
    const spot = bestSpot(game, id);
    if (!spot) continue;
    const value = ((attack.damage / cooldown) * spot.covered) / Math.max(cost, 1);
    if (!best || value > best.value) best = { id, cell: spot.cell, cost, value };
  }
  return best !== null && best.cost <= game.money && game.build(best.id, ...best.cell) !== null;
}

/**
 * La casilla donde esa torre cubre más camino, entre las que se puede construir,
 * alcance o no el dinero. `null` si no hay ninguna desde la que lo alcance.
 */
export function bestCell(game: Game, towerId: string): Cell | null {
  return bestSpot(game, towerId)?.cell ?? null;
}

function bestSpot(game: Game, towerId: string): { cell: Cell; covered: number } | null {
  const { map, def } = game;
  const range = def.towers[towerId]?.range ?? 0;
  let best: { cell: Cell; covered: number } | null = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const check = game.canBuild(towerId, col, row);
      if (!check.ok && check.reason !== 'money') continue;
      const covered = coverage(map, col + 0.5, row + 0.5, range);
      // El margen evita que el redondeo decida los empates: gana la primera.
      if (covered > (best?.covered ?? 0) + 1e-9) best = { cell: [col, row], covered };
    }
  }
  return best;
}

/** Casillas de camino que quedan a `range` o menos de un punto, sumando todos los caminos. */
export function coverage(map: GameMap, x: number, y: number, range: number): number {
  let total = 0;
  for (const { points, cumulative } of map.paths.values()) {
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1]!;
      const to = points[i]!;
      const length = cumulative[i]! - cumulative[i - 1]!;
      const dirX = (to.x - from.x) / length;
      const dirY = (to.y - from.y) / length;
      // El tramo corta el círculo en una cuerda, centrada donde pasa más cerca.
      const middle = (x - from.x) * dirX + (y - from.y) * dirY;
      const apart = (x - from.x) * dirY - (y - from.y) * dirX;
      const half = Math.sqrt(Math.max(0, range * range - apart * apart));
      total += Math.max(0, Math.min(length, middle + half) - Math.max(0, middle - half));
    }
  }
  return total;
}
