import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { AttackDef, GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (
  flying: MechanicSetting,
  targets?: readonly unknown[],
  { attack = {}, areaDamage = false }: { attack?: Partial<AttackDef>; areaDamage?: MechanicSetting } = {},
): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  mechanics: { flying, areaDamage },
  towers: {
    arco: {
      name: 'Arco', cost: 50, range: 9, cooldown: 100, attack: { damage: 10, delivery: 'instant', ...attack },
      ...(targets && { targets: targets as ('ground' | 'air')[] }),
    },
  },
  enemies: {
    peon: { name: 'Peón', health: 100, speed: 1, reward: 5 },
    ave: { name: 'Ave', health: 100, speed: 1, reward: 5, flying: true },
  },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 12, rows: 2, paths: { a: [[0, 0], [11, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});

/** Vida que pierde cada enemigo, quietos y juntos, con un disparo. El primero es el más adelantado. */
function shoot(def: GameDefinition, ids: string[]): number[] {
  const game = new Game(def, 'uno');
  game.hooks.filter('enemySpeed', () => 0);
  const enemies = ids.map((id, i): Enemy => {
    const enemy = game.spawn(id);
    const col = 6 - i * 0.5;
    return Object.assign(enemy, { x: col + 0.5, y: 0.5, traveled: col, remaining: enemy.path.length - col });
  });
  game.build('arco', 5, 1);
  game.step(STEP);
  return enemies.map(({ health }) => 100 - health);
}

describe('flying apagada', () => {
  it('un enemigo con `flying` va por tierra y cualquier torre le dispara', () => {
    expect(shoot(definition(false, ['ground']), ['ave'])).toEqual([10]);
    expect(new Game(definition(false), 'uno').spawn('ave').layer).toBeUndefined();
  });

  it('las fichas no dicen nada de volar', () => {
    const game = new Game(definition(false, ['ground']), 'uno');
    expect(game.describeStats(game.def.towers.arco!)).toHaveLength(3);
    expect(game.describeEnemy('ave')).toHaveLength(3);
  });
});

describe('flying encendida', () => {
  it.each([
    ['una torre de tierra no dispara a un volador aunque esté a tiro', ['ground'], ['ave'], [0]],
    ['una torre de tierra pasa del volador y dispara al que va detrás', ['ground'], ['ave', 'peon'], [0, 10]],
    ['una torre de aire dispara al volador y no al de tierra', ['air'], ['peon', 'ave'], [0, 10]],
    ['una torre con los dos dispara al más adelantado', ['ground', 'air'], ['ave', 'peon'], [10, 0]],
    ['una torre sin `targets` dispara a los voladores', undefined, ['ave', 'peon'], [10, 0]],
    ['una torre sin `targets` dispara a los de tierra', undefined, ['peon', 'ave'], [10, 0]],
  ])('%s', (_, targets, ids, lost) => {
    expect(shoot(definition(true, targets), ids)).toEqual(lost);
  });

  it('el volador va por la capa `air`, y los demás, por `ground`', () => {
    const game = new Game(definition(true), 'uno');
    expect(game.spawn('ave').layer).toBe('air');
    expect(game.spawn('peon').layer).toBe('ground');
  });

  it('la explosión de una torre de tierra no daña a un volador que esté dentro del radio', () => {
    const area = { attack: { splash: 2 }, areaDamage: { edgeDamage: 1 } };
    expect(shoot(definition(true, ['ground'], area), ['peon', 'ave'])).toEqual([10, 0]);
    expect(shoot(definition(true, undefined, area), ['peon', 'ave'])).toEqual([10, 10]);
  });

  it('no permite lo que otra mecánica haya prohibido', () => {
    const game = new Game(definition(true), 'uno');
    const [tower, enemy] = [game.build('arco', 5, 1)!, game.spawn('ave')];
    expect(game.hooks.apply('canTarget', false, tower, enemy)).toBe(false);
  });

  it.each([
    [undefined, 'tierra y aire'],
    [['air', 'ground'], 'tierra y aire'],
    [['ground'], 'tierra'],
    [['air'], 'aire'],
  ])('la ficha de una torre con %j dice «Ataca a %s»', (targets, value) => {
    const game = new Game(definition(true, targets), 'uno');
    expect(game.describeStats(game.def.towers.arco!)).toContainEqual({ label: 'Ataca a', value });
  });

  it('la ficha de un enemigo dice si vuela', () => {
    const game = new Game(definition(true), 'uno');
    expect(game.describeEnemy('ave')).toContainEqual({ label: 'Vuela', value: '' });
    expect(game.describeEnemy('peon')).toHaveLength(3);
  });
});

describe('datos de flying', () => {
  const problems = (def: GameDefinition) => validateGame(def, [mechanicsCheck()]).map(({ level, where }) => [level, where]);

  it('acepta los datos correctos', () => {
    expect(problems(definition(true, ['ground']))).toEqual([]);
  });

  it('avisa de los que sobran si está apagada', () => {
    expect(problems(definition(false, ['ground']))).toEqual([['note', 'towers.arco.targets'], ['note', 'enemies.ave.flying']]);
  });

  it.each([
    [[], 'towers.arco.targets'],
    [['ground', 'agua'], 'towers.arco.targets[1]'],
  ])('rechaza `targets` %j', (targets, where) => {
    expect(problems(definition(true, targets))).toEqual([['error', where]]);
  });

  it('rechaza un `flying` que no sea verdadero o falso', () => {
    const def = definition(true);
    Object.assign(def.enemies.ave!, { flying: 'sí' });
    expect(problems(def)).toEqual([['error', 'enemies.ave.flying']]);
  });
});
