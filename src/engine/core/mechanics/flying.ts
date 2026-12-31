import type { EnemyDef } from '../types';
import { isObject } from '../validate';
import type { Mechanic } from './index';

const LAYERS = ['ground', 'air'] as const;
export type Layer = (typeof LAYERS)[number];

declare module '../types' {
  interface TowerDef {
    /** A quién puede disparar. Por defecto, a los de tierra y a los que vuelan. */
    targets?: Layer[];
  }
  interface EnemyDef {
    /** Va por el aire: sigue el camino, pero hay torres que no le alcanzan. */
    flying?: boolean;
  }
}

declare module '../game' {
  interface Enemy {
    /** Por dónde va. Sin la mecánica encendida no lo lleva nadie, y todos van por tierra. */
    layer?: Layer;
  }
}

export const flying: Mechanic = {
  id: 'flying',
  name: 'Voladores',
  description: 'Algunos enemigos vuelan, y no todas las torres pueden dispararles.',
  defaults: {},
  data: ['towers.*.targets', 'enemies.*.flying'],

  install(game) {
    const { hooks, say } = game;
    const layerOf = (def: EnemyDef): Layer => (def.flying ? 'air' : 'ground');
    hooks.on('enemySpawned', (enemy) => {
      enemy.layer = layerOf(enemy.def);
    });
    // El bot pregunta por enemigos que aún no han salido, y que no llevan capa.
    hooks.filter('canTarget', (allowed, { def: { targets = LAYERS } }, { def, layer = layerOf(def) }) => allowed && targets.includes(layer));
    hooks.filter('statsInfo', (lines, _stats, { targets = LAYERS }) => {
      const both = LAYERS.every((layer) => targets.includes(layer));
      const value = say(both ? 'targetBoth' : targets.includes('air') ? 'targetAir' : 'targetGround');
      return [...lines, { label: say('statTargets'), value }];
    });
    hooks.filter('enemyInfo', (lines, { flying: flies }) => (flies ? [...lines, { label: say('flies'), value: '' }] : lines));
  },

  validate(game, check) {
    for (const [id, tower] of Object.entries(isObject(game.towers) ? game.towers : {})) {
      if (!isObject(tower) || tower.targets === undefined) continue;
      const where = `towers.${id}.targets`;
      check.list(tower.targets, where, '«ground» o «air»').forEach((layer, i) => {
        if (!(LAYERS as readonly unknown[]).includes(layer)) check.expected(`${where}[${i}]`, layer, '«ground» o «air»');
      });
    }
    for (const [id, enemy] of Object.entries(isObject(game.enemies) ? game.enemies : {})) {
      if (!isObject(enemy) || enemy.flying === undefined || typeof enemy.flying === 'boolean') continue;
      check.expected(`enemies.${id}.flying`, enemy.flying, '`true` o `false`');
    }
  },
};
