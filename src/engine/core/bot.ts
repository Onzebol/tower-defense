import { baseStats, Game, STEP, type Enemy, type Phase, type Tower } from './game';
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
  for (const [id, def] of Object.entries(game.def.towers)) {
    const { cost, cooldown } = def;
    // Antes de la primera oleada no entra dinero: ahorrar no sirve de nada.
    if (cost > game.money && game.wave === 0) continue;
    const spot = bestSpot(game, id);
    if (!spot) continue;
    const value = ((expectedDamage(game, id, def) / cooldown) * spot.covered) / Math.max(cost, 1);
    if (!best || value > best.value) best = { id, cell: spot.cell, cost, value };
  }
  return best !== null && best.cost <= game.money && game.build(best.id, ...best.cell) !== null;
}

/** Lo que quita de media un disparo suyo en la oleada que viene, según la vida que trae cada enemigo. */
function expectedDamage(game: Game, defId: string, def: TowerDef): number {
  const { damage } = def.attack;
  let [health, dealt] = [0, 0];
  for (const { enemy: id, count } of game.nextWave?.groups ?? []) {
    const total = count * game.def.enemies[id]!.health;
    health += total;
    dealt += total * damageTo(game, defId, def, id);
  }
  return health > 0 ? dealt / health : damage;
}

/** Pasa por los filtros `canTarget` y `damage`: así cuentan las mecánicas sin que el bot las conozca. */
function damageTo(game: Game, defId: string, def: TowerDef, enemyId: string): number {
  const path = game.map.defaultPath;
  const place = { x: 0, y: 0 };
  const stats = baseStats(def);
  const tower: Tower = { ...place, id: 0, defId, def, col: 0, row: 0, level: 0, maxLevel: 0, invested: def.cost, stats, cooldownLeft: 0, target: null };
  const enemyDef = game.def.enemies[enemyId]!;
  const enemy: Enemy = { ...place, id: 0, defId: enemyId, def: enemyDef, path, dirX: 1, dirY: 0, health: enemyDef.health, traveled: 0, remaining: path.length, segment: 0, alive: true };
  if (!game.hooks.apply('canTarget', true, tower, enemy)) return 0;
  return Math.max(0, game.hooks.apply('damage', def.attack.damage, { ...place, tower, attack: stats.attack, target: enemy }, enemy));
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
