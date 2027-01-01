import { formatNumber } from '../format';
import type { StatLine } from '../game';
import { isObject, type Checker } from '../validate';
import type { Mechanic } from './index';

declare module '../types' {
  interface AttackDef {
    /** Tipo de daño: un nombre libre, que se enseña tal cual («flechas», «magia»…). */
    damageType?: string;
  }
  interface EnemyDef {
    /** Parte del daño de cada tipo que no recibe. Con 1 es inmune; por debajo de 0, débil. */
    resist?: Record<string, number>;
  }
}

/** Para cambiar de fórmula basta con cambiar esta función. */
const reduce = (amount: number, resistance: number): number => amount * (1 - resistance);

export const resistances: Mechanic = {
  id: 'resistances',
  name: 'Resistencias',
  description: 'Cada ataque tiene un tipo de daño, y cada enemigo resiste unos y es débil a otros.',
  defaults: {},
  data: ['towers.*.attack.damageType', 'towers.*.upgrades.*.attack.damageType', 'spells.*.attack.damageType', 'enemies.*.resist'],

  install(game) {
    const { say } = game;
    game.hooks.filter('damage', (amount, { attack: { damageType } }, { def: { resist } }) =>
      resist && damageType !== undefined && Object.hasOwn(resist, damageType) ? reduce(amount, resist[damageType]!) : amount,
    );
    game.hooks.filter('statsInfo', (lines, { attack: { damageType } }) =>
      damageType === undefined ? lines : [...lines, { label: say('statDamageType'), value: damageType }],
    );
    game.hooks.filter('enemyInfo', (lines, { resist = {} }) => [
      ...lines,
      ...Object.entries(resist).flatMap(([type, value]): StatLine[] => {
        if (value === 0) return [];
        if (value === 1) return [{ label: say('immuneTo', { type }), value: '' }];
        const percent = formatNumber(Math.abs(value) * 100);
        return [value > 0 ? { label: say('resistsTo', { type }), value: `${percent} %` } : { label: say('weakTo', { type }), value: `+${percent} %` }];
      }),
    ]);
  },

  validate(game, check) {
    const used = isObject(game.towers) ? attackTypes(game.towers, check) : new Set<unknown>();
    for (const [id, spell] of Object.entries(isObject(game.spells) ? game.spells : {})) {
      if (!isObject(spell) || !isObject(spell.attack) || spell.attack.damageType === undefined) continue;
      used.add(check.text(spell.attack, 'damageType', `spells.${id}.attack`));
    }
    if (!isObject(game.enemies)) return;
    for (const [id, enemy] of Object.entries(game.enemies)) {
      if (!isObject(enemy) || enemy.resist === undefined) continue;
      const where = `enemies.${id}.resist`;
      if (!check.object(enemy.resist, where)) continue;
      for (const [type, value] of Object.entries(enemy.resist)) {
        if (typeof value !== 'number' || !(value <= 1)) check.expected(`${where}.${type}`, value, 'un número menor o igual que 1');
        else if (!used.has(type)) check.note(`${where}.${type}`, 'no se usa: nada hace ese tipo de daño.');
      }
    }
  },
};

/** Los tipos de daño de todas las torres y sus mejoras. De paso, los comprueba. */
function attackTypes(towers: Record<string, unknown>, check: Checker): Set<unknown> {
  const types = new Set<unknown>();
  for (const [id, tower] of Object.entries(towers)) {
    if (!isObject(tower)) continue;
    const upgrades = Array.isArray(tower.upgrades) ? tower.upgrades.map((upgrade: unknown, i) => [upgrade, `.upgrades[${i}]`] as const) : [];
    for (const [owner, where] of [[tower, ''] as const, ...upgrades]) {
      if (!isObject(owner) || !isObject(owner.attack) || owner.attack.damageType === undefined) continue;
      types.add(check.text(owner.attack, 'damageType', `towers.${id}${where}.attack`));
    }
  }
  return types;
}
