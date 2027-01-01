import type { Mechanic } from './index';

/** Para que un producto exacto no pierda una moneda por venir redondeado. */
const ROUNDING = 1e-6;

export const interest: Mechanic<{ rate: number; max: number }> = {
  id: 'interest',
  name: 'Interés',
  description: 'Al superar una oleada se gana un porcentaje del dinero sin gastar.',
  /** `rate`: la parte del dinero que se gana, de 0 a 1. `max`: lo más que da cada oleada. */
  defaults: { rate: 0.05, max: 50 },

  install(game, { rate, max }) {
    // La recompensa de la oleada ya está cobrada: también da interés.
    game.hooks.on('waveCleared', () => {
      game.money += Math.min(max, Math.floor(game.money * rate + ROUNDING));
    });
  },

  validate(_game, check, config) {
    const { rate, max }: { rate: unknown; max: unknown } = config;
    if (typeof rate !== 'number' || !(rate > 0 && rate <= 1)) {
      check.expected('mechanics.interest.rate', rate, 'un número mayor que 0 y hasta 1 (0.05 es un 5 %)');
    }
    if (!Number.isInteger(max) || Number(max) <= 0) check.expected('mechanics.interest.max', max, 'un número entero mayor que 0');
  },
};
