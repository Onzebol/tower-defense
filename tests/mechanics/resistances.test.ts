import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { AttackDef, GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (
  resistances: MechanicSetting,
  resist?: Record<string, number>,
  attack: Partial<AttackDef> = {},
  areaDamage: MechanicSetting = false,
): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  mechanics: { resistances, areaDamage },
  towers: {
    arco: { name: 'Arco', cost: 50, range: 9, cooldown: 100, attack: { damage: 10, delivery: 'instant', damageType: 'físico', ...attack } },
  },
  enemies: { peon: { name: 'Peón', health: 100, speed: 1, reward: 5, ...(resist && { resist }) } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 12, rows: 2, paths: { a: [[0, 0], [11, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});

/** Vida que pierde cada enemigo, quieto en su columna, con un disparo. */
function shoot(def: GameDefinition, columns = [6]): number[] {
  const game = new Game(def, 'uno');
  game.hooks.filter('enemySpeed', () => 0);
  const enemies = columns.map((col): Enemy => {
    const enemy = game.spawn('peon');
    return Object.assign(enemy, { x: col + 0.5, y: 0.5, traveled: col, remaining: enemy.path.length - col });
  });
  game.build('arco', 5, 1);
  game.step(STEP);
  return enemies.map(({ health }) => 100 - health);
}

describe('resistances apagada', () => {
  it('un enemigo con resistencias recibe el daño completo', () => {
    expect(shoot(definition(false, { físico: 0.5 }))).toEqual([10]);
  });
});

describe('resistances encendida', () => {
  it.each([
    ['con 0,5 recibe la mitad', { físico: 0.5 }, 5],
    ['con −0,5 es débil y recibe más', { físico: -0.5 }, 15],
    ['un tipo que no lista se aplica completo', { mágico: 0.5 }, 10],
    ['sin resistencias se aplica completo', undefined, 10],
    ['con 1 no recibe daño', { físico: 1 }, 0],
  ])('%s', (_, resist, lost) => {
    expect(shoot(definition(true, resist))).toEqual([lost]);
  });

  it('un ataque sin damageType se aplica completo', () => {
    expect(shoot(definition(true, { físico: 0.5 }, { damageType: undefined }))).toEqual([10]);
  });

  it('un tipo que se llame como algo propio de los objetos no cuenta como resistencia', () => {
    expect(shoot(definition(true, { físico: 0.5 }, { damageType: 'constructor' }))).toEqual([10]);
  });

  it('con areaDamage, las dos reducciones se multiplican', () => {
    // En el borde del radio llega la mitad, y resiste otra mitad.
    expect(shoot(definition(true, { físico: 0.5 }, { splash: 2 }, true), [7, 5])).toEqual([5, 2.5]);
  });

  it('una mejora puede cambiar el tipo de daño', () => {
    const def = definition(true, { físico: 1 });
    def.mechanics!.upgrades = true;
    def.towers.arco!.upgrades = [{ cost: 0, attack: { damageType: 'mágico' } }];
    const game = new Game(def, 'uno');
    const tower = game.build('arco', 5, 1)!;
    const upgrade = game.towerActions(tower).find(({ id }) => id === 'upgrade')!;
    expect(upgrade.detail).toBe('Tipo físico → mágico');
    upgrade.run();
    expect(tower.stats.attack).toMatchObject({ damage: 10, damageType: 'mágico' });
  });

  it('la ficha de la torre dice el tipo, y la del enemigo, lo que resiste', () => {
    const game = new Game(definition(true, { físico: 0.5, mágico: -0.25, fuego: 1, frío: 0 }), 'uno');
    expect(game.describeStats(game.def.towers.arco!)).toContainEqual({ label: 'Tipo', value: 'físico' });
    expect(game.describeEnemy('peon').slice(3)).toEqual([
      { label: 'Resiste físico', value: '50 %' },
      { label: 'Débil a mágico', value: '+25 %' },
      { label: 'Inmune a fuego', value: '' },
    ]);
  });

  it('sin tipo ni resistencias, las fichas no cambian', () => {
    const def = definition(true, undefined, { damageType: undefined });
    const [on, off] = [new Game(def, 'uno'), new Game({ ...def, mechanics: {} }, 'uno')];
    expect(on.describeStats(def.towers.arco!)).toEqual(off.describeStats(def.towers.arco!));
    expect(on.describeEnemy('peon')).toEqual(off.describeEnemy('peon'));
  });
});

describe('validación', () => {
  const problems = (def: GameDefinition) => validateGame(def, [mechanicsCheck()]).map(({ level, where }) => [level, where]);
  const broken = (resist: unknown, attack: object = {}) => problems(definition(true, resist as Record<string, number>, attack));

  it('resist es un objeto con números de 1 como mucho', () => {
    expect(broken({ físico: 1 })).toEqual([]);
    expect(broken({ físico: -3 })).toEqual([]);
    expect(broken('mucho')).toEqual([['error', 'enemies.peon.resist']]);
    for (const value of [1.1, '0,5', null]) expect(broken({ físico: value })).toEqual([['error', 'enemies.peon.resist.físico']]);
  });

  it('damageType es un texto, también en las mejoras', () => {
    expect(broken(undefined, { damageType: 3 })).toEqual([['error', 'towers.arco.attack.damageType']]);
    const def = definition(true);
    def.mechanics!.upgrades = true;
    def.towers.arco!.upgrades = [{ cost: 1, attack: { damageType: '' } }];
    expect(problems(def)).toEqual([['error', 'towers.arco.upgrades[0].attack.damageType']]);
  });

  it('resistir un tipo que no usa ninguna torre es solo una nota', () => {
    expect(broken({ fisico: 0.5 })).toEqual([['note', 'enemies.peon.resist.fisico']]);
  });

  it('apagada, sus datos son solo notas', () => {
    expect(problems(definition(false, { físico: 0.5 }))).toEqual([
      ['note', 'towers.arco.attack.damageType'],
      ['note', 'enemies.peon.resist'],
    ]);
  });
});
