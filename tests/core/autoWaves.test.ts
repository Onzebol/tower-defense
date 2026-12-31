import { describe, expect, it } from 'vitest';
import { autoWaves, type AutoWavesDef } from '../../src/engine/core/autoWaves';
import { Game } from '../../src/engine/core/game';
import { readGame } from '../../src/engine/core/levels';
import type { EnemyDef, GameDefinition, WaveDef } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const enemy = (health: number): EnemyDef => ({ name: 'E', health, speed: 1, reward: 1 });
const enemies = { peon: enemy(30), jinete: enemy(45), caballero: enemy(260), rey: enemy(1e6) };
const base: AutoWavesDef = { count: 12, enemies: ['peon', 'jinete', 'caballero'], budget: 200, growth: 1.3 };
const make = (change: Partial<AutoWavesDef> = {}, paths = ['camino']) => autoWaves({ ...base, ...change }, enemies, paths);
const health = ({ groups }: WaveDef) => groups.reduce((sum, { enemy, count }) => sum + count * enemies[enemy as keyof typeof enemies].health, 0);
const seeds = Array.from({ length: 40 }, (_, seed) => seed);

describe('autoWaves', () => {
  it('los mismos datos dan las mismas oleadas; otra semilla, otras', () => {
    expect(make()).toEqual(make());
    expect(make({ seed: 2 })).not.toEqual(make({ seed: 3 }));
    expect(make()).toHaveLength(12);
  });

  it('la vida total de cada oleada es la que toca, con el margen de medio enemigo pequeño', () => {
    for (const seed of seeds) {
      make({ seed }).forEach((wave, i) => expect(Math.abs(health(wave) - 200 * 1.3 ** i), `semilla ${seed}, oleada ${i + 1}`).toBeLessThanOrEqual(15 + 1e-6));
    }
  });

  it('los enemigos se estrenan en su orden, de uno en uno, y salen todos', () => {
    for (const seed of seeds) {
      const seen: string[] = [];
      for (const { groups } of make({ seed })) {
        const fresh = groups.map(({ enemy }) => enemy).filter((id) => !seen.includes(id));
        expect(fresh.length).toBeLessThanOrEqual(1);
        seen.push(...fresh);
      }
      expect(seen).toEqual(['peon', 'jinete', 'caballero']);
    }
  });

  it('uno que aún no cabe espera a una oleada en la que quepa', () => {
    const waves = make({ enemies: ['peon', 'caballero'], budget: 100, count: 12 });
    const debut = waves.findIndex(({ groups }) => groups.some(({ enemy }) => enemy === 'caballero'));
    expect(health(waves[debut]!)).toBeGreaterThan(2 * 260 - 15);
  });

  it('sin lista salen los del juego que quepan; sin crecimiento ni recompensa, los de por defecto', () => {
    const waves = autoWaves({ count: 12, budget: 200 }, enemies, ['camino']);
    expect(new Set(waves.flatMap(({ groups }) => groups.map(({ enemy }) => enemy)))).toEqual(new Set(['peon', 'jinete', 'caballero']));
    expect(health(waves[11]!)).toBeGreaterThan(health(waves[0]!) * 5);
    expect(waves[0]).not.toHaveProperty('reward');
    expect(make({ reward: 20 }).every(({ reward }) => reward === 20)).toBe(true);
  });

  it('reparte los grupos entre los caminos del mapa', () => {
    const used = make({}, ['norte', 'sur']).flatMap(({ groups }) => groups.map(({ path }) => path));
    expect(new Set(used)).toEqual(new Set(['norte', 'sur']));
  });
});

describe('en un juego', () => {
  const definition = (waves: unknown) =>
    ({
      id: 'g',
      name: 'G',
      rules: { startingMoney: 1, startingLives: 1 },
      towers: { t: { name: 'T', cost: 1, range: 1, cooldown: 1, attack: { damage: 1 } } },
      enemies,
      levels: [{ id: 'n', name: 'N', map: { cols: 2, rows: 1, paths: { p: [[0, 0], [1, 0]] } }, waves }],
    }) as unknown as GameDefinition;
  const problems = (waves: unknown) => validateGame(definition(waves)).map(({ level, where, message }) => `${level} ${where}: ${message}`);

  it('al leerlo, sus oleadas ya están hechas, y el fichero no se toca', async () => {
    const data = definition(base);
    const { game, problems } = await readGame(async () => data, 'g');
    expect(problems).toEqual([]);
    expect(game.levels[0]!.waves).toEqual(autoWaves(base, enemies, ['p']));
    expect(validateGame(game)).toEqual([]);
    expect(data.levels[0]!.waves).toEqual(base);
  });

  it('una partida también las entiende sin pasar por la lectura', () => {
    expect(new Game(definition(base), 'n').level.waves).toHaveLength(12);
  });

  it('dice qué está mal, sin lanzar', () => {
    expect(problems({ count: 0, budget: -1, growth: 0.5, reward: -1, seed: 1.5, enemies: ['x', 'peon', 'peon'] })).toEqual([
      'error levels[0].waves.count: debe ser un número entero mayor o igual que 1.',
      'error levels[0].waves.budget: debe ser un número mayor que 0.',
      'error levels[0].waves.growth: debe ser un número mayor o igual que 1.',
      'error levels[0].waves.reward: debe ser un número mayor o igual que 0.',
      'error levels[0].waves.seed: debe ser un número entero.',
      'error levels[0].waves.enemies[0]: no existe el enemigo «x».',
      'error levels[0].waves.enemies[2]: el enemigo «peon» está repetido.',
    ]);
    expect(problems({ ...base, enemies: [] })).toEqual(['error levels[0].waves.enemies: debe ser una lista con al menos un enemigo.']);
    for (const odd of [{}, { count: 'x' }, { ...base, enemies: 3 }, { ...base, enemies: [null] }]) expect(problems(odd).length).toBeGreaterThan(0);
  });

  it('el primer enemigo tiene que caber en la primera oleada, y avisa de los que no salen nunca', () => {
    expect(problems({ ...base, budget: 20 })).toEqual(['error levels[0].waves.budget: debe llegar al menos a 30, la vida de «peon», que sale en la primera oleada.']);
    expect(problems({ ...base, enemies: ['peon', 'rey'] })).toEqual(['note levels[0].waves.enemies[1]: «rey» no sale nunca: aguanta demasiado o hay pocas oleadas.']);
    // Sin lista no los ha elegido nadie: no hay de qué avisar.
    expect(problems({ count: 3, budget: 100 })).toEqual([]);
  });

  it('no admite tantas oleadas que el juego se quede colgado', () => {
    for (const enemies of [['peon'], ['peon', 'rey']]) {
      expect(problems({ count: 201, budget: 200, growth: 1, enemies })).toEqual(['error levels[0].waves.count: es demasiado: como mucho, 200.']);
    }
  });

  it('no deja crecer tanto que el juego se quede colgado', () => {
    expect(problems({ ...base, count: 60, growth: 2 })).toEqual([
      'error levels[0].waves.growth: es demasiado para 60 oleadas: en la última saldrían más de 1000 enemigos.',
    ]);
    expect(problems({ ...base, count: 1, budget: 1e9 })).toEqual(['error levels[0].waves.budget: es demasiado: saldrían más de 1000 enemigos en una oleada.']);
  });
});
