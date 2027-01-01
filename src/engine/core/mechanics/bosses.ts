import { isObject } from '../validate';
import type { Mechanic } from './index';

declare module '../types' {
  interface EnemyDef {
    /** Es un jefe: se anuncia antes de su oleada y tiene una barra de vida grande. */
    boss?: boolean;
  }
}

declare module '../game' {
  interface Game {
    /** Los ids de los enemigos que son jefes. Sin la mecánica encendida no está. */
    bosses?: ReadonlySet<string>;
  }
}

/** Solo señala quién lo es: la interfaz lo anuncia, y sus cifras son las de sus datos. */
export const bosses: Mechanic = {
  id: 'bosses',
  name: 'Jefes',
  description: 'Los jefes se anuncian antes de su oleada y tienen una barra de vida grande.',
  defaults: {},
  data: ['enemies.*.boss'],

  install(game) {
    game.bosses = new Set(Object.entries(game.def.enemies).flatMap(([id, { boss }]) => (boss ? [id] : [])));
    game.hooks.filter('enemyInfo', (lines, { boss }) => (boss ? [{ label: game.say('boss'), value: '' }, ...lines] : lines));
  },

  validate(game, check) {
    for (const [id, enemy] of Object.entries(isObject(game.enemies) ? game.enemies : {})) {
      if (!isObject(enemy) || enemy.boss === undefined || typeof enemy.boss === 'boolean') continue;
      check.expected(`enemies.${id}.boss`, enemy.boss, '`true` o `false`');
    }
  },
};
