import { describe, expect, it } from 'vitest';
import { withDifficulty } from '../../src/engine/core/difficulty';
import { Game } from '../../src/engine/core/game';
import { affordable, perksCost, withPerks } from '../../src/engine/core/perks';
import type { GameDefinition, PerkDef } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const PERKS: PerkDef[] = [
  { id: 'acero', name: 'Acero', costs: [1, 2, 4], each: { towerDamage: 0.1 }, towers: ['arco'] },
  { id: 'vista', name: 'Vista', costs: [3], each: { towerRange: 0.5 } },
  { id: 'arcas', name: 'Arcas', costs: [2, 2], each: { startingMoney: 0.25 } },
  { id: 'libro', name: 'Libro', costs: [1, 1], each: { spellCooldown: -0.2 } },
];
const definition = (perks: unknown = PERKS): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  stars: [0.5],
  rules: { startingMoney: 100, startingLives: 10 },
  difficulties: [{ id: 'normal', name: 'Normal' }, { id: 'dificil', name: 'Difícil', startingMoney: 0.5 }],
  mechanics: { spells: true, upgrades: true },
  spells: { rayo: { name: 'Rayo', cooldown: 10, radius: 1, attack: { damage: 5 } } },
  perks,
  towers: {
    arco: { name: 'Arco', cost: 10, range: 2, cooldown: 1, attack: { damage: 8 }, upgrades: [{ cost: 5, attack: { damage: 14 } }, { cost: 5, range: 3 }] },
    mago: { name: 'Mago', cost: 10, range: 2, cooldown: 1, attack: { damage: 8 } },
  },
  enemies: { peon: { name: 'Peón', health: 35, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
    { id: 'dos', name: 'Dos', startingMoney: 40, map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
}) as unknown as GameDefinition;
const problems = (perks: unknown) => validateGame(definition(perks)).map(({ level, where }) => [level, where]);

describe('withPerks', () => {
  it('sin nada comprado da el mismo juego, y nunca toca los datos', () => {
    const def = definition();
    const before = structuredClone(def);
    expect(withPerks(def, {})).toBe(def);
    expect(withPerks(def, { acero: 0, rara: 3 })).toBe(def);
    withPerks(def, { acero: 3, vista: 1, arcas: 2, libro: 2 });
    expect(def).toEqual(before);
  });

  it('el daño sube en su torre, también tras mejorarla en la partida, y sin redondear', () => {
    const { arco, mago } = withPerks(definition(), { acero: 2 }).towers;
    expect(arco!.attack.damage).toBeCloseTo(9.6);
    expect(arco!.upgrades![0]!.attack!.damage).toBeCloseTo(16.8);
    // La que no cambia el daño no se lo inventa.
    expect(arco!.upgrades![1]).toEqual({ cost: 5, range: 3 });
    expect(mago!.attack.damage).toBe(8);
  });

  it('sin decir torres, vale para todas', () => {
    const { arco, mago } = withPerks(definition(), { vista: 1 }).towers;
    expect([arco!.range, arco!.upgrades![1]!.range, mago!.range]).toEqual([3, 4.5, 3]);
  });

  it('en la partida se nota al construir y al mejorar', () => {
    const game = new Game(withPerks(definition(), { acero: 3 }), 'uno');
    const tower = game.build('arco', 1, 1)!;
    expect(tower.stats.attack.damage).toBeCloseTo(10.4);
    game.towerActions(tower).find(({ id }) => id === 'upgrade')!.run();
    expect(tower.stats.attack.damage).toBeCloseTo(18.2);
  });

  it('el dinero sube sobre el de la dificultad, también el propio de un nivel', () => {
    const def = withPerks(withDifficulty(definition(), 'dificil'), { arcas: 2 });
    expect(new Game(def, 'uno').money).toBe(75);
    expect(new Game(def, 'dos').money).toBe(30);
  });

  it('los hechizos se recargan antes', () => {
    expect(withPerks(definition(), { libro: 2 }).spells!.rayo!.cooldown).toBeCloseTo(6);
  });

  it('tener de más es tener todos sus niveles', () => {
    expect(withPerks(definition(), { vista: 9 })).toEqual(withPerks(definition(), { vista: 1 }));
  });
});

describe('lo que cuestan', () => {
  it('suma los niveles comprados', () => {
    expect(perksCost(definition(), {})).toBe(0);
    expect(perksCost(definition(), { acero: 2, vista: 1, rara: 5 })).toBe(6);
  });

  it('si no alcanza, se queda con lo que se puede pagar; y quita lo que no vale', () => {
    const def = definition();
    expect(affordable(def, { acero: 2, vista: 1 }, 6)).toEqual({ acero: 2, vista: 1 });
    expect(affordable(def, { acero: 3, vista: 1 }, 6)).toEqual({ acero: 2, vista: 1 });
    expect(affordable(def, { vista: 1, arcas: 1 }, 2)).toEqual({ arcas: 1 });
    expect(affordable(def, { acero: 99, rara: 1, vista: -1, arcas: 0.5, libro: 'x' } as never, 99)).toEqual({ acero: 3 });
    expect(affordable({ ...def, perks: undefined } as never, { acero: 1 }, 9)).toEqual({});
  });
});

describe('las mejoras permanentes en los datos', () => {
  const good = PERKS[0]!;
  it('acepta las correctas', () => {
    expect(problems(PERKS)).toEqual([]);
  });

  it.each([
    ['ninguna', [], 'perks'],
    ['sin nombre', [{ ...good, name: undefined }], 'perks[0].name'],
    ['repetida', [good, good], 'perks[1].id'],
    ['sin precio', [{ ...good, costs: [] }], 'perks[0].costs'],
    ['medio precio', [{ ...good, costs: [1, 1.5] }], 'perks[0].costs'],
    ['no hace nada', [{ ...good, each: {} }], 'perks[0].each'],
    ['no se conoce', [{ ...good, each: { vidas: 1 } }], 'perks[0].each.vidas'],
    ['no es un número', [{ ...good, each: { towerDamage: '5' } }], 'perks[0].each.towerDamage'],
    ['deja a cero', [{ ...good, each: { spellCooldown: -0.34 } }], 'perks[0].each.spellCooldown'],
    ['torre que no existe', [{ ...good, towers: ['ballesta'] }], 'perks[0].towers'],
  ])('rechaza: %s', (_, perks, where) => {
    expect(problems(perks)).toEqual([['error', where]]);
  });

  it('sin estrellas no hay con qué pagarlas', () => {
    const { stars, ...rest } = definition();
    expect(stars).toBeDefined();
    expect(validateGame(rest).map(({ where }) => where)).toEqual(['perks']);
  });
});
