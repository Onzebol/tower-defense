import { formatNumber } from '../format';
import type { Enemy, Game, StatLine, Tower } from '../game';
import { isObject, type Checker, type JsonObject } from '../validate';
import type { Mechanic } from './index';

/** Lo que un impacto deja un rato en el enemigo. */
export interface StatusEffect {
  /** Un nombre libre: «frío», «veneno»… Es lo que mira `immune`. */
  type: string;
  duration: number;
  /** Por cuánto se multiplica su velocidad: con 0,5 va a la mitad, y con 0 se para. */
  speedFactor?: number;
  /** Daño por segundo. Es directo: no pasa por el filtro `damage`. */
  dps?: number;
}

export interface ActiveStatus {
  readonly effect: StatusEffect;
  /** La torre que lo ha puesto, si ha sido una. */
  readonly by: Tower | null;
  /** Segundos que le quedan. */
  left: number;
}

declare module '../types' {
  interface AttackDef {
    effects?: StatusEffect[];
  }
  interface EnemyDef {
    /** Tipos de efecto que no le afectan. */
    immune?: string[];
  }
}

declare module '../game' {
  interface Enemy {
    /** Los efectos que lleva encima. */
    statuses?: readonly ActiveStatus[];
  }
}

const ROUNDING = 1e-9;

/** Cómo se combinan varios que frenan: manda el más fuerte. */
const slowest = (statuses: readonly ActiveStatus[]): number =>
  statuses.reduce((factor, { effect: { speedFactor = 1 } }) => Math.min(factor, speedFactor), 1);

const sameEffect = (a: StatusEffect, b: StatusEffect): boolean =>
  a.type === b.type && a.speedFactor === b.speedFactor && a.dps === b.dps;

export const statusEffects: Mechanic = {
  id: 'statusEffects',
  name: 'Efectos',
  description: 'Algunos ataques frenan, paran o dañan poco a poco.',
  defaults: {},
  data: ['towers.*.attack.effects', 'towers.*.upgrades.*.attack.effects', 'spells.*.attack.effects', 'enemies.*.immune'],

  install(game) {
    game.hooks.on('hit', ({ attack, tower }, victim) => {
      if (!attack.effects || !victim.alive) return;
      for (const effect of attack.effects) {
        if (!victim.def.immune?.includes(effect.type)) addStatus(victim, effect, tower);
      }
    });
    game.hooks.on('enemyTick', (enemy, dt) => tick(game, enemy, dt));
    game.hooks.filter('enemySpeed', (speed, { statuses }) => (statuses ? speed * slowest(statuses) : speed));
    game.hooks.filter('statsInfo', (lines, { attack }) => (attack.effects ? [...lines, ...attack.effects.flatMap((effect) => describe(game, effect))] : lines));
    game.hooks.filter('enemyInfo', (lines, { immune }) =>
      immune ? [...lines, ...immune.map((type) => ({ label: game.say('immuneTo', { type }), value: '' }))] : lines,
    );
  },

  validate(game, check) {
    const used = new Set<unknown>();
    if (isObject(game.towers)) {
      for (const [id, tower] of Object.entries(game.towers)) {
        if (!isObject(tower)) continue;
        checkAttack(tower, `towers.${id}`, check, used);
        if (!Array.isArray(tower.upgrades)) continue;
        tower.upgrades.forEach((upgrade: unknown, i) => isObject(upgrade) && checkAttack(upgrade, `towers.${id}.upgrades[${i}]`, check, used));
      }
    }
    for (const [id, spell] of Object.entries(isObject(game.spells) ? game.spells : {})) {
      if (isObject(spell)) checkAttack(spell, `spells.${id}`, check, used);
    }
    if (!isObject(game.enemies)) return;
    for (const [id, enemy] of Object.entries(game.enemies)) {
      if (!isObject(enemy) || enemy.immune === undefined) continue;
      const where = `enemies.${id}.immune`;
      check.list(enemy.immune, where, 'un tipo de efecto').forEach((type, i) => {
        if (typeof type !== 'string' || type === '') check.expected(`${where}[${i}]`, type, 'un texto no vacío');
        else if (!used.has(type)) check.note(`${where}[${i}]`, 'no se usa: nada hace ese efecto.');
      });
    }
  },
};

/** El mismo efecto se renueva. Los de otra fuerza conviven, y en cada momento cuenta el mayor. */
function addStatus(enemy: Enemy, effect: StatusEffect, by: Tower | null): void {
  const statuses = enemy.statuses ?? [];
  const same = statuses.find((status) => sameEffect(status.effect, effect));
  if (same) same.left = Math.max(same.left, effect.duration);
  else enemy.statuses = [...statuses, { effect, by, left: effect.duration }];
}

/** Los que acaban en este paso aún cuentan en él: se quitan al empezar el siguiente. */
function tick(game: Game, enemy: Enemy, dt: number): void {
  if (!enemy.statuses?.length) return;
  if (enemy.statuses.some(({ left }) => left <= ROUNDING)) enemy.statuses = enemy.statuses.filter(({ left }) => left > ROUNDING);
  /** De cada tipo, solo el que más daño hace. */
  const burning = new Map<string, ActiveStatus>();
  for (const status of enemy.statuses) {
    const { type, dps = 0 } = status.effect;
    if (dps > (burning.get(type)?.effect.dps ?? 0)) burning.set(type, status);
  }
  for (const { effect, by, left } of burning.values()) game.damage(enemy, effect.dps! * Math.min(dt, left), by);
  for (const status of enemy.statuses) status.left -= dt;
}

function describe({ say }: Game, { duration, speedFactor, dps }: StatusEffect): StatLine[] {
  const seconds = say('statSeconds', { seconds: formatNumber(duration) });
  if (speedFactor === 0 && dps === undefined) return [{ label: say('statStop'), value: seconds }];
  const lines: StatLine[] = [];
  if (speedFactor !== undefined) lines.push({ label: say('statSlow'), value: `${formatNumber((1 - speedFactor) * 100)} %` });
  if (dps !== undefined) lines.push({ label: say('statBurn'), value: formatNumber(dps) });
  return [...lines, { label: say('statLasts'), value: seconds }];
}

function checkAttack({ attack }: JsonObject, owner: string, check: Checker, used: Set<unknown>): void {
  if (!isObject(attack) || attack.effects === undefined) return;
  const list = `${owner}.attack.effects`;
  check.list(attack.effects, list, 'un efecto').forEach((effect, i) => {
    const where = `${list}[${i}]`;
    if (!check.object(effect, where)) return;
    used.add(check.text(effect, 'type', where));
    check.number(effect, 'duration', where, { above: 0 });
    check.number(effect, 'dps', where, { above: 0, optional: true });
    const { speedFactor, dps } = effect;
    if (speedFactor === undefined && dps === undefined) check.error(where, 'no hace nada: le falta `speedFactor` o `dps`.');
    if (speedFactor !== undefined && !(typeof speedFactor === 'number' && speedFactor >= 0 && speedFactor <= 1)) {
      check.expected(`${where}.speedFactor`, speedFactor, 'un número entre 0 y 1');
    }
  });
}
