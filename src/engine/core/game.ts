import { Hooks } from './hooks';
import { GameMap, positionOn, type PathData } from './map';
import type { EnemyDef, GameDefinition, LevelDef } from './types';
import { assertValidGame } from './validate';

/** Paso fijo de la simulación, en segundos. */
export const STEP = 1 / 60;

/** `build`: entre oleadas. */
export type Phase = 'build' | 'wave' | 'won' | 'lost';

export interface Enemy {
  readonly id: number;
  readonly defId: string;
  readonly def: EnemyDef;
  readonly path: PathData;
  x: number;
  y: number;
  /** Dirección de avance (vector unitario). */
  dirX: number;
  dirY: number;
  health: number;
  /** Casillas recorridas desde la entrada. */
  traveled: number;
  /** Casillas que le faltan para la meta. */
  remaining: number;
  /** Tramo del camino en el que está: la pista de `positionOn`. */
  segment: number;
  /** Con `false` ya no juega, y se retira al final del paso. */
  alive: boolean;
}

export interface GameEvents {
  enemySpawned: [enemy: Enemy];
  /** En cada paso, antes de mover al enemigo. */
  enemyTick: [enemy: Enemy, dt: number];
  /** Ha llegado a la meta; las vidas ya están descontadas. */
  enemyLeaked: [enemy: Enemy];
  gameLost: [];
}

export interface GameFilters {
  /** Casillas por segundo a las que avanza un enemigo. */
  enemySpeed: [speed: number, enemy: Enemy];
}

/** Lo que puede faltar para la meta solo por el redondeo de sumar pasos. */
const ROUNDING = 1e-9;

/**
 * Una partida. Es determinista: con las mismas órdenes en los mismos pasos da
 * siempre el mismo resultado.
 */
export class Game {
  readonly hooks = new Hooks<GameEvents, GameFilters>();
  readonly level: LevelDef;
  readonly map: GameMap;
  readonly enemies: Enemy[] = [];

  money: number;
  lives: number;
  /** Segundos simulados. */
  time = 0;
  phase: Phase = 'build';

  private nextId = 1;

  constructor(
    readonly def: GameDefinition,
    levelId: string,
  ) {
    assertValidGame(def);
    const level = def.levels.find(({ id }) => id === levelId);
    if (!level) throw new Error(`El juego «${def.id}» no tiene el nivel «${levelId}».`);
    this.level = level;
    this.map = new GameMap(level.map);
    this.money = level.startingMoney ?? def.rules.startingMoney;
    this.lives = level.startingLives ?? def.rules.startingLives;
  }

  get finished(): boolean {
    return this.phase === 'won' || this.phase === 'lost';
  }

  /** Hace aparecer un enemigo al principio de un camino; por defecto, el primero del mapa. */
  spawn(enemyId: string, pathId: string = this.map.defaultPath.id): Enemy {
    const def = this.def.enemies[enemyId];
    if (!def) throw new Error(`No existe el enemigo «${enemyId}».`);
    const path = this.map.paths.get(pathId);
    if (!path) throw new Error(`El nivel «${this.level.id}» no tiene el camino «${pathId}».`);
    const enemy: Enemy = {
      id: this.nextId++,
      defId: enemyId,
      def,
      path,
      ...positionOn(path, 0),
      health: def.health,
      traveled: 0,
      remaining: path.length,
      alive: true,
    };
    this.enemies.push(enemy);
    this.hooks.emit('enemySpawned', enemy);
    return enemy;
  }

  /** Avanza la partida `dt` segundos. Quien la mueve llama siempre con `STEP`. */
  step(dt: number): void {
    if (this.finished) return;
    this.time += dt;
    for (const enemy of this.enemies) this.moveEnemy(enemy, dt);
    removeWhere(this.enemies, (enemy) => !enemy.alive);
    if (this.lives <= 0) {
      this.phase = 'lost';
      this.hooks.emit('gameLost');
    }
  }

  private moveEnemy(enemy: Enemy, dt: number): void {
    this.hooks.emit('enemyTick', enemy, dt);
    if (!enemy.alive) return;

    const speed = Math.max(0, this.hooks.apply('enemySpeed', enemy.def.speed, enemy));
    enemy.traveled += speed * dt;
    enemy.remaining = enemy.path.length - enemy.traveled;
    const arrived = enemy.remaining <= ROUNDING;
    if (arrived) enemy.remaining = 0;
    Object.assign(enemy, positionOn(enemy.path, enemy.path.length - enemy.remaining, enemy.segment));
    if (!arrived) return;

    enemy.alive = false;
    this.lives = Math.max(0, this.lives - (enemy.def.damage ?? 1));
    this.hooks.emit('enemyLeaked', enemy);
  }
}

/** Quita elementos sin crear otra lista: se llama en cada paso. */
function removeWhere<T>(list: T[], gone: (item: T) => boolean): void {
  let kept = 0;
  for (const item of list) if (!gone(item)) list[kept++] = item;
  list.length = kept;
}
