import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (interest: MechanicSetting, startingMoney = 200, reward = 0): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney, startingLives: 10 },
  mechanics: { interest },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 1, speed: 1, reward: 0 } },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } },
      waves: Array.from({ length: 2 }, () => ({ reward, groups: [{ enemy: 'peon', count: 1 }] })),
    },
  ],
});

/** El dinero que queda al superar la primera oleada. */
function moneyAfterWave(def: GameDefinition): number {
  const game = new Game(def, 'uno');
  game.startNextWave();
  while (game.phase === 'wave') {
    expect(game.money).toBe(def.rules.startingMoney);
    game.step(STEP);
  }
  return game.money;
}

it('apagada, superar una oleada con dinero ahorrado no da nada extra', () => {
  expect(moneyAfterWave(definition(false))).toBe(200);
});

describe('interest encendida', () => {
  it('da su parte del dinero ahorrado al superar la oleada', () => {
    expect(moneyAfterWave(definition(true))).toBe(210);
    expect(moneyAfterWave(definition({ rate: 0.1 }))).toBe(220);
  });

  it('redondea hacia abajo, sin perder una moneda cuando la cuenta es exacta', () => {
    expect(moneyAfterWave(definition(true, 219))).toBe(229);
    expect(moneyAfterWave(definition(true, 19))).toBe(19);
    // 100 × 0,29 da 28,999999999999996.
    expect(moneyAfterWave(definition({ rate: 0.29 }, 100))).toBe(129);
  });

  it('nunca supera `max`', () => {
    expect(moneyAfterWave(definition(true, 1000))).toBe(1050);
    expect(moneyAfterWave(definition(true, 5000))).toBe(5050);
    expect(moneyAfterWave(definition({ max: 8 }))).toBe(208);
  });

  it('cuenta también la recompensa de la oleada, que se cobra antes', () => {
    expect(moneyAfterWave(definition(true, 200, 100))).toBe(315);
  });
});

describe('datos de interest', () => {
  const problems = (interest: MechanicSetting) => validateGame(definition(interest), [mechanicsCheck()]).map(({ level, where }) => [level, where]);

  it('acepta los datos correctos', () => {
    expect(problems(true)).toEqual([]);
    expect(problems({ rate: 1, max: 1 })).toEqual([]);
  });

  it.each([-1, 0, 5, '0.05'])('rechaza `rate` %j', (rate) => {
    expect(problems({ rate })).toEqual([['error', 'mechanics.interest.rate']]);
  });

  it.each([-1, 0, 2.5, '50'])('rechaza `max` %j', (max) => {
    expect(problems({ max })).toEqual([['error', 'mechanics.interest.max']]);
  });
});
