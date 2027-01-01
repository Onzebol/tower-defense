import { describe, expect, it } from 'vitest';
import { defaultDifficulty, findDifficulty, withDifficulty } from '../../src/engine/core/difficulty';
import { Game } from '../../src/engine/core/game';
import type { DifficultyDef, GameDefinition } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const LIST: DifficultyDef[] = [
  { id: 'facil', name: 'Fácil', enemyHealth: 0.75, startingMoney: 1.5 },
  { id: 'normal', name: 'Normal', default: true },
  { id: 'dificil', name: 'Difícil', enemyHealth: 1.5, startingMoney: 0.5 },
];

const definition = (difficulties: unknown = LIST): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 101, startingLives: 10 },
  difficulties: difficulties as DifficultyDef[],
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 35, speed: 1, reward: 5 }, mosca: { name: 'Mosca', health: 0.4, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
    { id: 'dos', name: 'Dos', startingMoney: 40, map: { cols: 4, rows: 2, paths: { a: [[0, 0], [3, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});
const problems = (difficulties: unknown) => validateGame(definition(difficulties)).map(({ level, where }) => [level, where]);

describe('withDifficulty', () => {
  it('multiplica la vida de los enemigos y el dinero inicial, también el propio de un nivel', () => {
    const hard = withDifficulty(definition(), 'dificil');
    expect(hard.enemies.peon!.health).toBe(53);
    expect(new Game(hard, 'uno').money).toBe(51);
    expect(new Game(hard, 'dos').money).toBe(20);
    const easy = withDifficulty(definition(), 'facil');
    expect(easy.enemies.peon!.health).toBe(26);
    expect(new Game(easy, 'dos').money).toBe(60);
    // Redondear no deja a nadie sin vida.
    expect(easy.enemies.mosca!.health).toBeGreaterThan(0);
  });

  it('no toca los datos, y sin multiplicadores o sin esa dificultad da el mismo juego', () => {
    const def = definition();
    const before = structuredClone(def);
    withDifficulty(def, 'dificil');
    expect(def).toEqual(before);
    expect(withDifficulty(def, 'normal')).toEqual(before);
    expect(withDifficulty(def, 'rara')).toEqual(before);
    expect(withDifficulty(def, undefined)).toEqual(before);
  });

  it('las oleadas automáticas llevan los mismos enemigos en todas', () => {
    const def = definition();
    def.levels[0]!.waves = { count: 4, budget: 350, growth: 1.3 } as never;
    def.enemies = { peon: def.enemies.peon! };
    const counts = (id: string) => new Game(withDifficulty(def, id), 'uno').level.waves.map(({ groups }) => groups.map(({ count }) => count));
    expect(counts('dificil')).toEqual(counts('normal'));
    expect(counts('facil')).toEqual(counts('normal'));
  });
});

describe('la dificultad por defecto', () => {
  it('es la marcada, o la primera si no hay ninguna', () => {
    expect(defaultDifficulty(definition())?.id).toBe('normal');
    expect(defaultDifficulty(definition([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]))?.id).toBe('a');
    expect(defaultDifficulty({ ...definition(), difficulties: undefined } as never)).toBeUndefined();
  });

  it('se busca por su id', () => {
    expect(findDifficulty(definition(), 'facil')?.name).toBe('Fácil');
    expect(findDifficulty(definition(), 'toString')).toBeUndefined();
    expect(findDifficulty(definition(), null)).toBeUndefined();
  });
});

describe('las dificultades en los datos', () => {
  it('acepta las correctas', () => {
    expect(problems(LIST)).toEqual([]);
  });

  it('rechaza lo que no vale', () => {
    expect(problems([])).toEqual([['error', 'difficulties']]);
    expect(problems([{ id: 'a' }])).toEqual([['error', 'difficulties[0].name']]);
    expect(problems([{ id: 'a', name: 'A' }, { id: 'a', name: 'B' }])).toEqual([['error', 'difficulties[1].id']]);
    expect(problems([{ id: 'a', name: 'A', enemyHealth: 0, startingMoney: -1 }])).toEqual([['error', 'difficulties[0].enemyHealth'], ['error', 'difficulties[0].startingMoney']]);
    expect(problems([{ id: 'a', name: 'A', default: 'sí' }])).toEqual([['error', 'difficulties[0].default']]);
    expect(problems([{ id: 'a', name: 'A', default: true }, { id: 'b', name: 'B', default: true }])).toEqual([['error', 'difficulties[1].default']]);
  });
});
