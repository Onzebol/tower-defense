import type { Mechanic } from './index';

/** Para que un producto exacto no pierda una moneda por venir redondeado. */
const ROUNDING = 1e-9;

export const selling: Mechanic<{ refund: number }> = {
  id: 'selling',
  name: 'Vender torres',
  description: 'Una torre se puede vender y recuperar parte de lo gastado en ella.',
  /** `refund`: parte de lo gastado, con sus mejoras, que se devuelve. */
  defaults: { refund: 0.7 },

  install(game, { refund }) {
    game.addTowerAction((tower) => {
      const gain = Math.floor(tower.invested * refund + ROUNDING);
      const allowed = () => !game.finished && game.towers.includes(tower);
      return {
        id: 'sell',
        label: game.say('sell'),
        gain,
        enabled: allowed(),
        run: () => {
          if (!allowed()) return;
          game.money += gain;
          game.removeTower(tower);
        },
      };
    });
  },

  validate(_, check, config) {
    const refund: unknown = config.refund;
    if (typeof refund !== 'number' || !(refund >= 0 && refund <= 1)) {
      check.expected('mechanics.selling.refund', refund, 'un número entre 0 y 1');
    }
  },
};
