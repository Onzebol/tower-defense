import { describe, expect, it } from 'vitest';
import { Game } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (bosses: boolean, boss: unknown = true): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  mechanics: { bosses },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: {
    peon: { name: 'Peón', health: 10, speed: 1, reward: 5 },
    ogro: { name: 'Ogro', health: 500, speed: 1, reward: 5, boss: boss as boolean },
  },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } }, waves: [{ groups: [{ enemy: 'ogro', count: 1 }, { enemy: 'peon', count: 1 }] }] },
  ],
});
const problems = (def: GameDefinition) => validateGame(def, [mechanicsCheck()]).map(({ level, where }) => [level, where]);

describe('bosses apagada', () => {
  it('nadie es jefe, y la ficha no dice nada', () => {
    const game = new Game(definition(false), 'uno');
    expect(game.bosses).toBeUndefined();
    expect(game.describeEnemy('ogro')).toHaveLength(3);
  });

  it('avisa de que el campo sobra', () => {
    expect(problems(definition(false))).toEqual([['note', 'enemies.ogro.boss']]);
  });
});

describe('bosses encendida', () => {
  it('son jefes los que lo dicen, y su ficha lo cuenta lo primero', () => {
    const game = new Game(definition(true), 'uno');
    expect([...game.bosses!]).toEqual(['ogro']);
    expect(game.describeEnemy('ogro')[0]).toEqual({ label: 'Jefe', value: '' });
    expect(game.describeEnemy('peon')).toHaveLength(3);
    expect([...new Game(definition(true, false), 'uno').bosses!]).toEqual([]);
  });

  it('no le cambia ninguna cifra', () => {
    const [on, off] = [true, false].map((bosses) => new Game(definition(bosses), 'uno').spawn('ogro'));
    expect(on).toEqual({ ...off, def: on!.def, path: on!.path });
  });

  it('comprueba el dato', () => {
    expect(problems(definition(true))).toEqual([]);
    expect(problems(definition(true, 'sí'))).toEqual([['error', 'enemies.ogro.boss']]);
  });
});
