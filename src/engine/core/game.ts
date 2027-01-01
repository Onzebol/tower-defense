import { expandLevels } from './autoLevels';
import { scaled } from './difficulty';
import { formatNumber } from './format';
import { Hooks } from './hooks';
import { gameInLevel } from './levelRules';
import { GameMap, positionOn, type PathData } from './map';
import { activeMechanics, CATALOG, mechanicsCheck, type Mechanic, type MechanicSettings } from './mechanics';
import { createSay, type Say } from '../strings';
import type { AttackDef, EnemyDef, GameDefinition, LevelDef, TowerDef, WaveDef } from './types';
import { assertValidGame } from './validate';
import { scheduleWave, type Spawn } from './waves';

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

/** Las cifras con las que combate una torre: las de sus datos más lo que cambien los filtros. */
export type TowerStats = Pick<TowerDef, 'range' | 'cooldown' | 'attack'>;

export interface Tower {
  readonly id: number;
  readonly defId: string;
  readonly def: TowerDef;
  readonly col: number;
  readonly row: number;
  /** Centro de su casilla. */
  readonly x: number;
  readonly y: number;
  /** Mejoras compradas: 0 es sin ninguna. */
  level: number;
  /** Las que se le pueden comprar. */
  maxLevel: number;
  /** Dinero gastado en ella. */
  invested: number;
  stats: TowerStats;
  /** Segundos hasta que pueda volver a disparar. */
  cooldownLeft: number;
  /** A quién apunta ahora mismo. */
  target: Enemy | null;
}

/** Un ataque que llega a su destino. */
export interface Hit {
  /** Puede haberse quitado del mapa después de disparar. `null` si no lo ha lanzado una torre. */
  readonly tower: Tower | null;
  readonly attack: AttackDef;
  readonly x: number;
  readonly y: number;
  /** `null` si murió o llegó a la meta antes del impacto, o si el golpe es a una zona. */
  readonly target: Enemy | null;
  /** El radio de un golpe a una zona (`strike`), en casillas. */
  readonly radius?: number;
}

export interface Projectile {
  readonly id: number;
  readonly tower: Tower;
  /** El ataque de cuando se disparó: mejorar la torre no cambia lo que ya vuela. */
  readonly attack: AttackDef;
  x: number;
  y: number;
  target: Enemy | null;
  /** Dónde va a caer: la posición del objetivo, o la última que tuvo. */
  targetX: number;
  targetY: number;
  done: boolean;
}

export type BuildReason = 'finished' | 'unknown-tower' | 'outside' | 'path' | 'terrain' | 'occupied' | 'money';

/** El motivo puede ser otro si lo pone una mecánica con el filtro `canBuild`. */
export type BuildCheck = { ok: true } | { ok: false; reason: BuildReason | (string & {}) };

export interface GameEvents {
  /** Al empezar cada paso: para lo que se recarga o dura. */
  tick: [dt: number];
  enemySpawned: [enemy: Enemy];
  /** En cada paso, antes de mover al enemigo. */
  enemyTick: [enemy: Enemy, dt: number];
  /** Ha llegado a la meta; las vidas ya están descontadas. */
  enemyLeaked: [enemy: Enemy];
  /** `by` es `null` si no lo ha matado una torre. La recompensa ya está cobrada. */
  enemyKilled: [enemy: Enemy, by: Tower | null, reward: number];
  towerBuilt: [tower: Tower];
  /** Se han recalculado sus estadísticas. */
  towerChanged: [tower: Tower];
  towerRemoved: [tower: Tower];
  towerFired: [tower: Tower, target: Enemy];
  /** Un ataque llega a su destino, alcance a alguien o no. */
  impact: [hit: Hit];
  /** Un enemigo recibe un impacto. El daño ya está aplicado: puede haber muerto. */
  hit: [hit: Hit, victim: Enemy, amount: number];
  /** `wave` empieza en 1. */
  waveStarted: [wave: number];
  /** No quedan enemigos de la oleada, y su recompensa ya está cobrada. */
  waveCleared: [wave: number];
  gameWon: [];
  gameLost: [];
}

export interface GameFilters {
  /** Casillas por segundo a las que avanza un enemigo. */
  enemySpeed: [speed: number, enemy: Enemy];
  canBuild: [check: BuildCheck, towerId: string, col: number, row: number];
  towerStats: [stats: TowerStats, tower: Tower];
  /** Si una torre puede disparar a un enemigo que tiene a tiro. */
  canTarget: [allowed: boolean, tower: Tower, enemy: Enemy];
  /** A cuál dispara de los que tiene a tiro. Por defecto, al más adelantado. */
  pickTarget: [chosen: Enemy, tower: Tower, candidates: readonly Enemy[]];
  /** A quién alcanza un impacto. Por defecto, solo al objetivo. */
  hitVictims: [victims: readonly Enemy[], hit: Hit];
  damage: [amount: number, hit: Hit, victim: Enemy];
  /** Dinero por una baja. */
  reward: [amount: number, enemy: Enemy];
  /** Dinero extra por lanzar la oleada antes de que acabe la cuenta atrás. */
  earlyBonus: [bonus: number, secondsEarly: number];
  /** Líneas de la ficha de una torre con esas estadísticas. */
  statsInfo: [lines: readonly StatLine[], stats: TowerStats, def: TowerDef];
  /** Líneas de la ficha de un enemigo. */
  enemyInfo: [lines: readonly StatLine[], def: EnemyDef];
}

/** Una línea de la ficha: «Daño · 5». */
export interface StatLine {
  label: string;
  value: string;
}

/** Algo que el jugador puede hacer con una torre ya construida. La interfaz la pinta como un botón. */
export interface TowerAction {
  id: string;
  label: string;
  /** Qué va a cambiar. */
  detail?: string;
  /** Dinero que cuesta. */
  cost?: number;
  /** Dinero que da. */
  gain?: number;
  /** No compra nada: cambia un ajuste, que está en `detail`. */
  choice?: boolean;
  enabled: boolean;
  run(): void;
}

export interface GameOptions {
  /** Enciende, apaga o configura mecánicas por encima de lo que diga el juego. */
  mechanics?: MechanicSettings;
  /** Mecánicas disponibles. Por defecto, todas. */
  catalog?: readonly Mechanic[];
  /** Los textos de la ficha y de las acciones. */
  say?: Say;
}

/** Diferencia (en casillas o segundos) que solo se debe al redondeo de sumar pasos. */
const ROUNDING = 1e-9;

const DEFAULT_PROJECTILE_SPEED = 8;

/**
 * Una partida. Es determinista: con las mismas órdenes en los mismos pasos da
 * siempre el mismo resultado.
 */
export class Game {
  readonly hooks = new Hooks<GameEvents, GameFilters>();
  readonly say: Say;
  /** El juego tal como es en este nivel. */
  readonly def: GameDefinition;
  readonly level: LevelDef;
  readonly map: GameMap;
  readonly enemies: Enemy[] = [];
  readonly towers: Tower[] = [];
  readonly projectiles: Projectile[] = [];

  money: number;
  lives: number;
  /** Segundos simulados. */
  time = 0;
  phase: Phase = 'build';
  /** Oleadas lanzadas: 0 antes de la primera. */
  wave = 0;
  /** Segundos para que la siguiente oleada salga sola, o `null` si espera al jugador. */
  countdown: number | null = null;

  /** Segundos desde que salió la oleada en curso. */
  private waveTime = 0;
  /** Lo que falta por salir de ella, en orden. */
  private pending: Spawn[] = [];
  private nextId = 1;
  private readonly mechanics = new Set<string>();
  private readonly actions: ((tower: Tower) => TowerAction | null)[] = [];

  constructor(
    game: GameDefinition,
    levelId: string,
    { mechanics, catalog = CATALOG, say = createSay() }: GameOptions = {},
  ) {
    assertValidGame(game, [mechanicsCheck(catalog, mechanics)]);
    const def = gameInLevel(expandLevels(game), levelId);
    this.say = say;
    this.def = def;
    this.level = def.levels.find(({ id }) => id === levelId)!;
    this.map = new GameMap(this.level.map);
    this.money = def.rules.startingMoney;
    this.lives = def.rules.startingLives;
    const active = activeMechanics(catalog, def.mechanics, mechanics);
    for (const { mechanic } of active) this.mechanics.add(mechanic.id);
    for (const { mechanic, config } of active) mechanic.install(this, config);
  }

  /** Dice si una mecánica está encendida en esta partida. */
  has(mechanicId: string): boolean {
    return this.mechanics.has(mechanicId);
  }

  /** Ofrece una acción para las torres; con `null`, esa torre no la tiene. */
  addTowerAction(action: (tower: Tower) => TowerAction | null): void {
    this.actions.push(action);
  }

  towerActions(tower: Tower): TowerAction[] {
    return this.actions.flatMap((action) => action(tower) ?? []);
  }

  /** La ficha de una torre con esas estadísticas. Por defecto, las de recién construida. */
  describeStats(def: TowerDef, stats: TowerStats = def): readonly StatLine[] {
    const { say } = this;
    const lines = [
      { label: say('statDamage'), value: formatNumber(stats.attack.damage) },
      { label: say('statRange'), value: formatNumber(stats.range) },
      { label: say('statCooldown'), value: say('statSeconds', { seconds: formatNumber(stats.cooldown) }) },
    ];
    return this.hooks.apply('statsInfo', lines, stats, def);
  }

  /** La ficha de un enemigo, tal como sale en una oleada de esa fuerza. */
  describeEnemy(enemyId: string, strength = 1): readonly StatLine[] {
    const def = this.enemyDef(enemyId, strength);
    const { say } = this;
    const lives = def.damage ?? 1;
    const lines = [
      { label: say('statHealth'), value: formatNumber(def.health) },
      { label: say('statSpeed'), value: formatNumber(def.speed) },
      { label: say('statLeak'), value: lives === 1 ? say('oneLife') : say('manyLives', { lives: formatNumber(lives) }) },
    ];
    return this.hooks.apply('enemyInfo', lines, def);
  }

  get finished(): boolean {
    return this.phase === 'won' || this.phase === 'lost';
  }

  /** La oleada que se puede lanzar a continuación, si queda alguna. */
  get nextWave(): WaveDef | undefined {
    return this.level.waves[this.wave];
  }

  /** Dinero extra que daría lanzar ahora la siguiente oleada. */
  get earlyBonus(): number {
    return this.countdown !== null && this.countdown > ROUNDING
      ? this.hooks.apply('earlyBonus', 0, this.countdown)
      : 0;
  }

  /** Lanza la siguiente oleada. Devuelve `false` si no es el momento o no quedan. */
  startNextWave(): boolean {
    const wave = this.nextWave;
    if (this.phase !== 'build' || !wave) return false;
    this.money += this.earlyBonus;
    this.countdown = null;
    this.phase = 'wave';
    this.wave++;
    this.waveTime = 0;
    this.pending = scheduleWave(wave, this.map.defaultPath.id);
    this.hooks.emit('waveStarted', this.wave);
    return true;
  }

  /** Un enemigo con la vida multiplicada. */
  private enemyDef(enemyId: string, strength: number): EnemyDef {
    const def = this.def.enemies[enemyId];
    if (!def) throw new Error(`No existe el enemigo «${enemyId}».`);
    return strength === 1 ? def : { ...def, health: scaled(def.health, strength) };
  }

  /** Hace aparecer un enemigo al principio de un camino; por defecto, el primero del mapa. */
  spawn(enemyId: string, pathId: string = this.map.defaultPath.id, strength = 1): Enemy {
    const def = this.enemyDef(enemyId, strength);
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

  towerAt(col: number, row: number): Tower | undefined {
    return this.towers.find((tower) => tower.col === col && tower.row === row);
  }

  /** Dice si se puede construir y, si no, por qué. */
  canBuild(towerId: string, col: number, row: number): BuildCheck {
    if (!this.def.towers[towerId]) return { ok: false, reason: 'unknown-tower' };
    const reason = this.buildObstacle(this.def.towers[towerId], col, row);
    return this.hooks.apply('canBuild', reason ? { ok: false, reason } : { ok: true }, towerId, col, row);
  }

  /** Construye y cobra. Si no se puede, no hace nada y devuelve `null`. */
  build(towerId: string, col: number, row: number): Tower | null {
    const def = this.def.towers[towerId];
    if (!def || !this.canBuild(towerId, col, row).ok) return null;
    const tower: Tower = {
      id: this.nextId++,
      defId: towerId,
      def,
      col,
      row,
      x: col + 0.5,
      y: row + 0.5,
      level: 0,
      maxLevel: 0,
      invested: def.cost,
      stats: baseStats(def),
      cooldownLeft: 0,
      target: null,
    };
    tower.stats = this.hooks.apply('towerStats', tower.stats, tower);
    this.money -= def.cost;
    this.towers.push(tower);
    this.hooks.emit('towerBuilt', tower);
    return tower;
  }

  /** Recalcula las estadísticas de una torre cuando cambia algo de lo que dependen. */
  refreshTower(tower: Tower): void {
    tower.stats = this.hooks.apply('towerStats', baseStats(tower.def), tower);
    this.hooks.emit('towerChanged', tower);
  }

  /** Quita una torre. Los proyectiles que ya ha disparado siguen su curso. */
  removeTower(tower: Tower): void {
    const index = this.towers.indexOf(tower);
    if (index < 0) return;
    this.towers.splice(index, 1);
    this.hooks.emit('towerRemoved', tower);
  }

  /** Quita vida a un enemigo y, si muere, paga la recompensa. */
  damage(enemy: Enemy, amount: number, by: Tower | null): void {
    if (!enemy.alive || amount <= 0) return;
    enemy.health = Math.max(0, enemy.health - amount);
    if (enemy.health > 0) return;
    enemy.alive = false;
    const reward = this.hooks.apply('reward', enemy.def.reward, enemy);
    this.money += reward;
    this.hooks.emit('enemyKilled', enemy, by, reward);
  }

  /** Golpea una zona sin que dispare ninguna torre: alcanza por igual a todos los que hay dentro. */
  strike(attack: AttackDef, x: number, y: number, radius: number): void {
    if (this.finished) return;
    const reached = this.enemies.filter((enemy) => enemy.alive && Math.hypot(enemy.x - x, enemy.y - y) <= radius + ROUNDING);
    this.resolveHit({ tower: null, attack, x, y, target: null, radius }, reached);
  }

  /** Avanza la partida `dt` segundos. Quien la mueve llama siempre con `STEP`. */
  step(dt: number): void {
    if (this.finished) return;
    this.time += dt;
    this.hooks.emit('tick', dt);
    this.updateCountdown(dt);
    this.spawnPending(dt);
    for (const enemy of this.enemies) this.moveEnemy(enemy, dt);
    for (const tower of this.towers) this.updateTower(tower, dt);
    for (const projectile of this.projectiles) this.moveProjectile(projectile, dt);
    removeWhere(this.projectiles, (projectile) => projectile.done);
    removeWhere(this.enemies, (enemy) => !enemy.alive);
    this.checkEnd();
  }

  private updateCountdown(dt: number): void {
    if (this.countdown === null) return;
    this.countdown = Math.max(0, this.countdown - dt);
    if (this.countdown <= ROUNDING) this.startNextWave();
  }

  private spawnPending(dt: number): void {
    if (this.phase !== 'wave') return;
    this.waveTime += dt;
    while (this.pending[0] && this.pending[0].at <= this.waveTime + ROUNDING) {
      const { enemy, path } = this.pending.shift()!;
      this.spawn(enemy, path, this.level.waves[this.wave - 1]?.strength);
    }
  }

  /** La derrota se mira antes: perder la última vida en la última oleada no es ganar. */
  private checkEnd(): void {
    if (this.lives <= 0) {
      this.phase = 'lost';
      this.hooks.emit('gameLost');
      return;
    }
    if (this.phase !== 'wave' || this.pending.length > 0 || this.enemies.length > 0) return;

    this.money += this.level.waves[this.wave - 1]?.reward ?? 0;
    this.hooks.emit('waveCleared', this.wave);
    if (this.nextWave) {
      this.phase = 'build';
      this.countdown = this.def.rules.timeBetweenWaves ?? null;
    } else {
      this.phase = 'won';
      this.hooks.emit('gameWon');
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

  private buildObstacle(def: TowerDef, col: number, row: number): BuildReason | null {
    if (this.finished) return 'finished';
    const cell = this.map.cell(col, row);
    if (!cell) return 'outside';
    if (cell.path) return 'path';
    if (!cell.buildable) return 'terrain';
    if (this.towerAt(col, row)) return 'occupied';
    return this.money < def.cost ? 'money' : null;
  }

  private updateTower(tower: Tower, dt: number): void {
    // Una torre ya cargada no descuenta: ese tiempo no es de la recarga siguiente.
    if (tower.cooldownLeft > 0) tower.cooldownLeft -= dt;
    tower.target = this.findTarget(tower);
    if (tower.cooldownLeft > ROUNDING) return;
    if (!tower.target) {
      tower.cooldownLeft = 0;
      return;
    }
    // Se suma en vez de asignar para arrastrar el pico que sobra del paso: así
    // la cadencia media es la de los datos. Como mucho, un disparo por paso.
    tower.cooldownLeft = Math.max(0, tower.cooldownLeft + tower.stats.cooldown);
    this.fire(tower, tower.target);
  }

  private findTarget(tower: Tower): Enemy | null {
    // Sin `Math.hypot`, que es lento: esto se hace por cada torre y cada enemigo.
    const reach = tower.stats.range ** 2;
    const candidates = this.enemies.filter(
      (enemy) =>
        enemy.alive &&
        (enemy.x - tower.x) ** 2 + (enemy.y - tower.y) ** 2 <= reach &&
        this.hooks.apply('canTarget', true, tower, enemy),
    );
    const [first, ...rest] = candidates;
    if (!first) return null;
    const ahead = rest.reduce((best, enemy) => (enemy.remaining < best.remaining ? enemy : best), first);
    return this.hooks.apply('pickTarget', ahead, tower, candidates);
  }

  private fire(tower: Tower, target: Enemy): void {
    const { attack } = tower.stats;
    this.hooks.emit('towerFired', tower, target);
    if (attack.delivery === 'instant') {
      this.resolveHit({ tower, attack, x: target.x, y: target.y, target });
      return;
    }
    this.projectiles.push({
      id: this.nextId++,
      tower,
      attack,
      x: tower.x,
      y: tower.y,
      target,
      targetX: target.x,
      targetY: target.y,
      done: false,
    });
  }

  private moveProjectile(projectile: Projectile, dt: number): void {
    if (projectile.target?.alive) {
      projectile.targetX = projectile.target.x;
      projectile.targetY = projectile.target.y;
    } else {
      projectile.target = null;
    }
    const { attack, tower, target, targetX, targetY } = projectile;
    const dx = targetX - projectile.x;
    const dy = targetY - projectile.y;
    const distance = Math.hypot(dx, dy);
    const advance = (attack.projectileSpeed ?? DEFAULT_PROJECTILE_SPEED) * dt;
    if (distance > advance + ROUNDING) {
      projectile.x += (dx / distance) * advance;
      projectile.y += (dy / distance) * advance;
      return;
    }
    projectile.x = targetX;
    projectile.y = targetY;
    projectile.done = true;
    this.resolveHit({ tower, attack, x: targetX, y: targetY, target });
  }

  private resolveHit(hit: Hit, reached: readonly Enemy[] = hit.target ? [hit.target] : []): void {
    const victims = this.hooks.apply('hitVictims', reached, hit);
    this.hooks.emit('impact', hit);
    for (const victim of victims) {
      if (!victim.alive) continue;
      const amount = Math.max(0, this.hooks.apply('damage', hit.attack.damage, hit, victim));
      this.damage(victim, amount, hit.tower);
      this.hooks.emit('hit', hit, victim, amount);
    }
  }
}

/** Copia las cifras de los datos, para que un filtro pueda cambiarlas sin tocarlos. */
export function baseStats({ range, cooldown, attack }: TowerDef): TowerStats {
  return { range, cooldown, attack: { ...attack } };
}

/** Quita elementos sin crear otra lista: se llama en cada paso. */
function removeWhere<T>(list: T[], gone: (item: T) => boolean): void {
  let kept = 0;
  for (const item of list) if (!gone(item)) list[kept++] = item;
  list.length = kept;
}
