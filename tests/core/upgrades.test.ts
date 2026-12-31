import { describe, expect, it } from 'vitest';
import { Game } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (mechanics: Record<string, MechanicSetting> = { upgrades: true }): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 200, startingLives: 1 },
  mechanics,
  towers: {
    arco: {
      name: 'Arco',
      cost: 50,
      range: 2,
      cooldown: 1,
      attack: { damage: 5, projectile: 'flecha' },
      upgrades: [
        { cost: 40, attack: { damage: 9 } },
        { cost: 70, range: 2.5, cooldown: 0.8 },
      ],
    },
    mago: { name: 'Mago', cost: 50, range: 2, cooldown: 1, attack: { damage: 5 } },
  },
  enemies: { peon: { name: 'Peón', health: 10, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 3, rows: 2, paths: { a: [[0, 0], [2, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});
const start = (mechanics?: Record<string, MechanicSetting>, tower = 'arco') => {
  const game = new Game(definition(mechanics), 'uno');
  return { game, tower: game.build(tower, 0, 1)! };
};

describe('apagada', () => {
  it('la torre no ofrece la acción y mantiene sus cifras, aunque sus datos traigan mejoras', () => {
    const { game, tower } = start({});
    expect(game.towerActions(tower)).toEqual([]);
    expect(tower).toMatchObject({ maxLevel: 0, stats: { range: 2, cooldown: 1, attack: { damage: 5 } } });
  });
});

describe('encendida', () => {
  it('la acción lleva el coste de la siguiente mejora, y solo lo que cambia', () => {
    const { game, tower } = start();
    expect(tower.maxLevel).toBe(2);
    const [first] = game.towerActions(tower);
    expect(first).toMatchObject({ id: 'upgrade', label: 'Mejorar', cost: 40, detail: 'Daño 5 → 9', enabled: true });
    first!.run();
    expect(game.towerActions(tower)[0]).toMatchObject({ cost: 70, detail: 'Alcance 2 → 2,5 · Recarga 1 s → 0,8 s' });
  });

  it('mejorar cobra, sube de nivel y cambia las cifras; lo que no nombra se hereda', () => {
    const { game, tower } = start();
    let changes = 0;
    game.hooks.on('towerChanged', () => void changes++);
    game.towerActions(tower)[0]!.run();
    expect(tower).toMatchObject({ level: 1, invested: 90, stats: { range: 2, cooldown: 1, attack: { damage: 9, projectile: 'flecha' } } });
    expect(game.money).toBe(110);
    game.towerActions(tower)[0]!.run();
    expect(tower).toMatchObject({ level: 2, invested: 160, stats: { range: 2.5, cooldown: 0.8, attack: { damage: 9, projectile: 'flecha' } } });
    expect(changes).toBe(2);
    // Los datos del juego no se tocan.
    expect(tower.def.attack.damage).toBe(5);
  });

  it('en el último nivel lo dice, y no hace nada', () => {
    const { game, tower } = start();
    for (let i = 0; i < 2; i++) game.towerActions(tower)[0]!.run();
    const [last] = game.towerActions(tower);
    expect(last).toMatchObject({ label: 'Nivel máximo', enabled: false });
    expect(last).not.toHaveProperty('cost');
    last!.run();
    expect(tower.level).toBe(2);
  });

  it('sin dinero, con la partida acabada o con la torre quitada, ni se ofrece ni hace nada', () => {
    const poor = start();
    const ready = poor.game.towerActions(poor.tower)[0]!;
    poor.game.money = 39;
    expect(poor.game.towerActions(poor.tower)[0]!.enabled).toBe(false);
    ready.run();
    expect(poor.tower.level).toBe(0);

    const over = start();
    const before = over.game.towerActions(over.tower)[0]!;
    over.game.phase = 'lost';
    expect(over.game.towerActions(over.tower)[0]!.enabled).toBe(false);
    before.run();
    expect(over.tower.level).toBe(0);

    const gone = start();
    const late = gone.game.towerActions(gone.tower)[0]!;
    gone.game.removeTower(gone.tower);
    late.run();
    expect(gone.game.money).toBe(150);
  });

  it('una torre sin mejoras no ofrece la acción', () => {
    const { game, tower } = start(undefined, 'mago');
    expect(tower.maxLevel).toBe(0);
    expect(game.towerActions(tower)).toEqual([]);
  });

  it('una mejora puede estrenar el daño en área, y el detalle lo dice', () => {
    const def = definition({ upgrades: true, areaDamage: true });
    def.towers.arco!.upgrades = [{ cost: 10, attack: { splash: 1.5 } }];
    const game = new Game(def, 'uno');
    expect(game.towerActions(game.build('arco', 0, 1)!)[0]!.detail).toBe('Área 1,5');
  });
});

it('valida cada mejora, y si está apagada avisa de que sobran', () => {
  const def = definition();
  (def.towers.arco as { upgrades: unknown }).upgrades = [{ range: 0 }, { cost: 5, cooldown: -1, attack: { damage: 'x', splash: -1 } }, 3];
  const problems = (mechanics: Record<string, MechanicSetting>) =>
    validateGame({ ...def, mechanics }, [mechanicsCheck()]).map(({ level, where }) => [level, where]);
  expect(problems({ upgrades: true, areaDamage: true }).sort()).toEqual([
    ['error', 'towers.arco.upgrades[0].cost'],
    ['error', 'towers.arco.upgrades[0].range'],
    ['error', 'towers.arco.upgrades[1].attack.damage'],
    ['error', 'towers.arco.upgrades[1].attack.splash'],
    ['error', 'towers.arco.upgrades[1].cooldown'],
    ['error', 'towers.arco.upgrades[2]'],
  ]);
  expect(problems({ areaDamage: false })).toEqual([
    ['note', 'towers.arco.upgrades[1].attack.splash'],
    ['note', 'towers.arco.upgrades'],
  ]);
});
