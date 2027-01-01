import { formatNumber } from '../format';
import { isObject } from '../validate';
import type { Mechanic } from './index';

declare module '../types' {
  interface AttackDef {
    /** Radio de la explosión, en casillas. */
    splash?: number;
  }
}

/** Para que el borde cuente como dentro aunque la distancia venga redondeada. */
const ROUNDING = 1e-9;

export const areaDamage: Mechanic<{ edgeDamage: number }> = {
  id: 'areaDamage',
  name: 'Daño en área',
  description: 'Algunos ataques explotan y dañan también a los enemigos cercanos.',
  /** `edgeDamage`: parte del daño que recibe quien está en el borde. */
  defaults: { edgeDamage: 0.5 },
  data: ['towers.*.attack.splash', 'towers.*.upgrades.*.attack.splash'],

  install(game, { edgeDamage }) {
    game.hooks.filter('hitVictims', (victims, hit) => {
      const { attack: { splash }, tower } = hit;
      // Un golpe a una zona ya trae a los suyos.
      if (!splash || !tower) return victims;
      const reached = game.enemies.filter(
        (enemy) =>
          enemy.alive &&
          !victims.includes(enemy) &&
          Math.hypot(enemy.x - hit.x, enemy.y - hit.y) <= splash + ROUNDING &&
          game.hooks.apply('canTarget', true, tower, enemy),
      );
      return [...victims, ...reached];
    });
    game.hooks.filter('damage', (amount, hit, victim) => {
      const { splash } = hit.attack;
      if (!splash || !hit.tower || victim === hit.target) return amount;
      const distance = Math.min(1, Math.hypot(victim.x - hit.x, victim.y - hit.y) / splash);
      return amount * (1 - (1 - edgeDamage) * distance);
    });
    game.hooks.filter('statsInfo', (lines, { attack }) =>
      attack.splash ? [...lines, { label: game.say('statArea'), value: formatNumber(attack.splash) }] : lines,
    );
  },

  validate(game, check, config) {
    const edge: unknown = config.edgeDamage;
    if (typeof edge !== 'number' || !(edge >= 0 && edge <= 1)) {
      check.expected('mechanics.areaDamage.edgeDamage', edge, 'un número entre 0 y 1');
    }
    if (!isObject(game.towers)) return;
    for (const [id, tower] of Object.entries(game.towers)) {
      if (!isObject(tower)) continue;
      // Una mejora también puede cambiar el radio.
      const upgrades = Array.isArray(tower.upgrades) ? tower.upgrades.map((upgrade: unknown, i) => [upgrade, `.upgrades[${i}]`] as const) : [];
      for (const [owner, where] of [[tower, ''] as const, ...upgrades]) {
        if (!isObject(owner) || !isObject(owner.attack)) continue;
        check.number(owner.attack, 'splash', `towers.${id}${where}.attack`, { above: 0, optional: true });
      }
    }
  },
};
