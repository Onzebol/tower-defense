import { Game, STEP, type Phase } from './game';
import type { GameMap } from './map';
import type { Cell, GameDefinition, TowerDef } from './types';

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
 * Se gasta el dinero en cuanto puede: compra la torre que más daño por segundo
 * da por lo que cuesta, la pone donde cubre más camino y, cuando ya no puede
 * comprar, lanza la oleada.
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
  const affordable = Object.entries(game.def.towers)
    .filter(([, def]) => def.cost <= game.money)
    .sort(([, a], [, b]) => value(b) - value(a));
  for (const [id] of affordable) {
    const cell = bestCell(game, id);
    if (cell && game.build(id, ...cell)) return true;
  }
  return false;
}

const value = ({ attack, cooldown, cost }: TowerDef): number => attack.damage / cooldown / Math.max(cost, 1);

/**
 * La casilla donde esa torre cubre más camino, entre las que se puede construir
 * ahora. `null` si no hay ninguna desde la que lo alcance.
 */
export function bestCell(game: Game, towerId: string): Cell | null {
  const { map, def } = game;
  const range = def.towers[towerId]?.range ?? 0;
  let best: Cell | null = null;
  let most = 0;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (!game.canBuild(towerId, col, row).ok) continue;
      const covered = coverage(map, col + 0.5, row + 0.5, range);
      // El margen evita que el redondeo decida los empates: gana la primera.
      if (covered <= most + 1e-9) continue;
      most = covered;
      best = [col, row];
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
