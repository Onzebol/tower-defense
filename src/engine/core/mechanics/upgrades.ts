import { baseStats, type Game, type StatLine, type Tower } from '../game';
import type { AttackDef, TowerDef } from '../types';
import { isObject } from '../validate';
import type { Mechanic } from './index';

/** Una mejora solo dice lo que cambia: lo demás es lo del nivel anterior. */
export interface TowerUpgrade extends Partial<Pick<TowerDef, 'range' | 'cooldown'>> {
  cost: number;
  attack?: Partial<AttackDef>;
}

declare module '../types' {
  interface TowerDef {
    /** Mejoras que se compran una tras otra. */
    upgrades?: TowerUpgrade[];
  }
}

export const upgrades: Mechanic<{ maxLevel?: number }> = {
  id: 'upgrades',
  name: 'Mejoras de torre',
  description: 'Las torres suben de nivel pagando.',
  /** `maxLevel`: cuántas mejoras se pueden comprar en cada torre. Por defecto, todas las que tenga. */
  defaults: {},
  data: ['towers.*.upgrades'],

  install(game, { maxLevel = Infinity }) {
    game.hooks.on('towerBuilt', (tower) => {
      tower.maxLevel = Math.min(tower.def.upgrades?.length ?? 0, maxLevel);
    });
    game.hooks.filter('towerStats', (stats, { def, level }) =>
      (def.upgrades ?? []).slice(0, level).reduce(
        (before, { range = before.range, cooldown = before.cooldown, attack }) => ({ range, cooldown, attack: { ...before.attack, ...attack } }),
        stats,
      ),
    );
    game.addTowerAction((tower) => {
      if (tower.maxLevel === 0) return null;
      const next = tower.level < tower.maxLevel ? tower.def.upgrades?.[tower.level] : undefined;
      if (!next) return { id: 'upgrade', label: game.say('maxLevel'), enabled: false, run: () => {} };
      // Se vuelve a mirar al usarla: entre que se pinta el botón y se pulsa puede cambiar todo.
      const { level } = tower;
      const allowed = () => tower.level === level && !game.finished && game.money >= next.cost && game.towers.includes(tower);
      return {
        id: 'upgrade',
        label: game.say('upgrade'),
        detail: changes(game, tower),
        cost: next.cost,
        enabled: allowed(),
        run: () => {
          if (!allowed()) return;
          game.money -= next.cost;
          tower.invested += next.cost;
          tower.level++;
          game.refreshTower(tower);
        },
      };
    });
  },

  validate(game, check, config) {
    check.number({ ...config }, 'maxLevel', 'mechanics.upgrades', { min: 1, integer: true, optional: true });
    if (!isObject(game.towers)) return;
    for (const [id, tower] of Object.entries(game.towers)) {
      if (!isObject(tower) || tower.upgrades === undefined) continue;
      check.list(tower.upgrades, `towers.${id}.upgrades`, 'una mejora').forEach((upgrade, i) => {
        const where = `towers.${id}.upgrades[${i}]`;
        if (!check.object(upgrade, where)) return;
        check.number(upgrade, 'cost', where, { min: 0 });
        check.number(upgrade, 'range', where, { above: 0, optional: true });
        check.number(upgrade, 'cooldown', where, { above: 0, optional: true });
        const { attack } = upgrade;
        if (attack === undefined || !check.object(attack, `${where}.attack`)) return;
        check.number(attack, 'damage', `${where}.attack`, { min: 0, optional: true });
        check.number(attack, 'projectileSpeed', `${where}.attack`, { above: 0, optional: true });
        check.text(attack, 'projectile', `${where}.attack`, { optional: true });
      });
    }
  },
};

/** «Daño 5 → 9 · Alcance 2 → 2,5»: las líneas de la ficha que cambian con la siguiente mejora. */
function changes(game: Game, tower: Tower): string {
  const value = (lines: readonly StatLine[], label: string) => lines.find((line) => line.label === label)?.value;
  const now = game.describeStats(tower.def, tower.stats);
  const after = game.describeStats(tower.def, game.hooks.apply('towerStats', baseStats(tower.def), { ...tower, level: tower.level + 1 }));
  return after
    .filter((line) => value(now, line.label) !== line.value)
    .map(({ label, value: next }) => {
      const before = value(now, label);
      return `${label} ${before === undefined ? '' : `${before} → `}${next}`;
    })
    .join(' · ');
}
