import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (mechanics: Record<string, MechanicSetting>): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 200, startingLives: 1 },
  mechanics,
  towers: {
    arco: { name: 'Arco', cost: 55, range: 3, cooldown: 1, attack: { damage: 5, projectileSpeed: 1 }, upgrades: [{ cost: 40, range: 4 }] },
  },
  enemies: { peon: { name: 'Peón', health: 10, speed: 0.1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 3, rows: 2, paths: { a: [[0, 0], [2, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});
const start = (mechanics: Record<string, MechanicSetting> = { selling: true }) => {
  const game = new Game(definition(mechanics), 'uno');
  const tower = game.build('arco', 0, 1)!;
  return { game, tower, action: (id: string) => game.towerActions(tower).find((action) => action.id === id) };
};

it('apagada, ninguna torre se puede vender', () => {
  expect(start({}).action('sell')).toBeUndefined();
});

describe('encendida', () => {
  it('devuelve la parte de lo pagado, sin decimales, y deja libre la casilla', () => {
    const { game, tower, action } = start();
    expect(action('sell')).toMatchObject({ label: 'Vender', gain: 38, enabled: true });
    action('sell')!.run();
    expect(game.money).toBe(200 - 55 + 38);
    expect(game.towers).not.toContain(tower);
    expect(game.canBuild('arco', 0, 1)).toEqual({ ok: true });
  });

  it('las mejoras también cuentan', () => {
    const { action } = start({ selling: true, upgrades: true });
    action('upgrade')!.run();
    expect(action('sell')!.gain).toBe(66);
  });

  it('la parte se puede cambiar: con 1 se recupera todo', () => {
    expect(start({ selling: { refund: 1 } }).action('sell')!.gain).toBe(55);
    // 55 × 0,29 son 15,95: siempre hacia abajo.
    expect(start({ selling: { refund: 0.29 } }).action('sell')!.gain).toBe(15);
  });

  it('vender dos veces no paga dos veces, y con la partida acabada no se vende', () => {
    const twice = start();
    const sell = twice.action('sell')!;
    sell.run();
    sell.run();
    expect(twice.game.money).toBe(183);

    const over = start();
    over.game.phase = 'won';
    expect(over.action('sell')!.enabled).toBe(false);
    over.action('sell')!.run();
    expect(over.game.towers).toHaveLength(1);
  });

  it('lo que ya había disparado sigue su curso', () => {
    const { game, action } = start();
    game.startNextWave();
    while (game.projectiles.length === 0) game.step(STEP);
    action('sell')!.run();
    const [enemy] = game.enemies;
    for (let time = 0; time < 3; time += STEP) game.step(STEP);
    expect(enemy!.health).toBe(5);
  });
});

it('refund va de 0 a 1', () => {
  const where = (refund: unknown) => validateGame(definition({ selling: { refund }, upgrades: true }), [mechanicsCheck()]).map((problem) => problem.where);
  expect(where(0)).toEqual([]);
  expect(where(1.2)).toEqual(['mechanics.selling.refund']);
  expect(where('todo')).toEqual(['mechanics.selling.refund']);
});
