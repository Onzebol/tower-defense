import { isObject } from '../validate';
import type { Mechanic } from './index';

/** Para que un producto exacto no pierda una moneda por venir redondeado. */
const ROUNDING = 1e-6;

export const earlyCall: Mechanic<{ bonusPerSecond: number }> = {
  id: 'earlyCall',
  name: 'Bono por adelantar',
  description: 'Lanzar la oleada antes de que acabe la cuenta atrás da dinero.',
  /** `bonusPerSecond`: dinero por cada segundo adelantado. */
  defaults: { bonusPerSecond: 2 },

  install(game, { bonusPerSecond }) {
    game.hooks.filter('earlyBonus', (bonus, secondsEarly) => bonus + Math.floor(secondsEarly * bonusPerSecond + ROUNDING));
  },

  validate(game, check, config) {
    const bonus: unknown = config.bonusPerSecond;
    if (typeof bonus !== 'number' || !(bonus > 0)) check.expected('mechanics.earlyCall.bonusPerSecond', bonus, 'un número mayor que 0');
    const levels: unknown[] = Array.isArray(game.levels) ? game.levels : [];
    const waits = [game.rules, ...levels].some((owner) => isObject(owner) && Number(owner.timeBetweenWaves) > 0);
    if (!waits) check.note('mechanics.earlyCall', 'no hace nada: ningún nivel tiene cuenta atrás (`timeBetweenWaves`).');
  },
};
