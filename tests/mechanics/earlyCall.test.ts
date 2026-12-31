import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (earlyCall: MechanicSetting, timeBetweenWaves: number | undefined = 10): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10, ...(timeBetweenWaves > 0 && { timeBetweenWaves }) },
  mechanics: { earlyCall },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 1, speed: 1, reward: 0 } },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } },
      waves: Array.from({ length: 3 }, () => ({ groups: [{ enemy: 'peon', count: 1 }] })),
    },
  ],
});

/** La partida con la primera oleada superada. */
function afterFirst(def: GameDefinition): Game {
  const game = new Game(def, 'uno');
  game.startNextWave();
  while (game.phase === 'wave') game.step(STEP);
  return game;
}

/** Lo que se cobra al lanzar la segunda tras esperar `seconds`. */
function gain(def: GameDefinition, seconds = 0): number {
  const game = afterFirst(def);
  for (let i = 0; i < Math.round(seconds / STEP); i++) game.step(STEP);
  const [before, announced] = [game.money, game.earlyBonus];
  expect(game.startNextWave()).toBe(true);
  expect(game.money - before).toBe(announced);
  return announced;
}

it('apagada, adelantar la oleada no da dinero', () => {
  expect(gain(definition(false))).toBe(0);
});

describe('earlyCall encendida', () => {
  it('da el dinero de cada segundo adelantado', () => {
    expect(gain(definition(true))).toBe(20);
    expect(gain(definition({ bonusPerSecond: 3 }))).toBe(30);
    expect(gain(definition(true), 4)).toBe(12);
  });

  it('redondea hacia abajo', () => {
    expect(gain(definition(true), 0.25)).toBe(19);
    expect(gain(definition({ bonusPerSecond: 0.05 }))).toBe(0);
  });

  it('no da nada si la oleada sale sola', () => {
    const game = afterFirst(definition(true));
    const { money } = game;
    while (game.phase === 'build') game.step(STEP);
    expect(game).toMatchObject({ wave: 2, money });
  });

  it('no da nada en la primera, ni si el juego no tiene cuenta atrás', () => {
    const game = new Game(definition(true), 'uno');
    expect(game.earlyBonus).toBe(0);
    game.startNextWave();
    expect(game.money).toBe(100);
    expect(gain(definition(true, 0))).toBe(0);
  });
});

describe('datos de earlyCall', () => {
  const problems = (def: GameDefinition) => validateGame(def, [mechanicsCheck()]).map(({ level, where }) => [level, where]);

  it('acepta los datos correctos', () => {
    expect(problems(definition(true))).toEqual([]);
    expect(problems(definition({ bonusPerSecond: 0.5 }))).toEqual([]);
  });

  it.each([-1, 0, '2'])('rechaza `bonusPerSecond` %j', (bonusPerSecond) => {
    expect(problems(definition({ bonusPerSecond }))).toEqual([['error', 'mechanics.earlyCall.bonusPerSecond']]);
  });

  it('avisa si ningún nivel tiene cuenta atrás', () => {
    const def = definition(true, 0);
    expect(problems(def)).toEqual([['note', 'mechanics.earlyCall']]);
    def.levels[0]!.timeBetweenWaves = 5;
    expect(problems(def)).toEqual([]);
  });
});
