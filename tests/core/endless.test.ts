import { describe, expect, it } from 'vitest';
import { withDifficulty } from '../../src/engine/core/difficulty';
import { withEndless, type EndlessDef } from '../../src/engine/core/endless';
import { Game, STEP } from '../../src/engine/core/game';
import type { GameDefinition, WaveDef } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const ENDLESS: EndlessDef = { budget: 100, growth: 1.2, crowd: 1000, enemies: ['peon', 'caballero'], boss: { enemy: 'rey', every: 5 }, reward: 7 };
const definition = (endless: unknown = ENDLESS): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 1, startingLives: 1 },
  difficulties: [{ id: 'normal', name: 'Normal' }, { id: 'dificil', name: 'Difícil', enemyHealth: 2 }],
  endless,
  towers: { t: { name: 'T', cost: 1, range: 1, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 20, speed: 1, reward: 1 }, caballero: { name: 'Caballero', health: 90, speed: 1, reward: 1 }, rey: { name: 'Rey', health: 500, speed: 1, reward: 1 } },
  levels: ['uno', 'dos'].map((id) => ({
    id,
    name: id,
    map: { cols: 4, rows: 3, paths: { norte: [[0, 0], [3, 0]], sur: [[0, 2], [3, 2]] } },
    waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
  })),
}) as unknown as GameDefinition;
const wavesOf = (def: GameDefinition, level = 0): WaveDef[] => def.levels[level]!.waves;
const health = (def: GameDefinition, { groups, strength = 1 }: WaveDef, skip = 'rey') =>
  groups.filter(({ enemy }) => enemy !== skip).reduce((sum, { enemy, count }) => sum + count * def.enemies[enemy]!.health, 0) * strength;
const problems = (endless: unknown) => validateGame(definition(endless)).map(({ level, where }) => [level, where]);

describe('withEndless', () => {
  it('sin configurarlo no cambia nada, y nunca toca los datos', () => {
    const plain = definition();
    delete plain.endless;
    expect(withEndless(plain)).toBe(plain);
    const def = definition();
    const before = structuredClone(def);
    expect(withEndless(def).levels.every(({ endless }) => endless)).toBe(true);
    expect(def).toEqual(before);
  });

  it('las oleadas de un mapa son siempre las mismas, y las de otro, otras', () => {
    const [once, again] = [withEndless(definition()), withEndless(definition())];
    expect(once).toEqual(again);
    expect(wavesOf(once, 0)).not.toEqual(wavesOf(once, 1));
    expect(validateGame(once)).toEqual([]);
  });

  it('cada una trae más vida que la anterior, al ritmo que se dice, y no dejan de crecer', () => {
    const def = withEndless(definition());
    const waves = wavesOf(def);
    expect(waves.length).toBeGreaterThanOrEqual(200);
    waves.slice(0, 60).forEach((wave, i) => expect(Math.abs(health(def, wave) / (100 * 1.2 ** i) - 1), `oleada ${i + 1}`).toBeLessThan(0.11));
  });

  it('primero son más, y cuando no caben, más fuertes', () => {
    const def = withEndless(definition());
    const waves = wavesOf(def);
    expect(waves[5]!.strength).toBeUndefined();
    for (const wave of waves.slice(20)) {
      expect(wave.strength).toBeGreaterThan(1);
      expect(health(def, { ...wave, strength: 1 })).toBeLessThanOrEqual(1010);
    }
  });

  it('el jefe llega cada tantas, delante y solo uno', () => {
    wavesOf(withEndless(definition())).forEach(({ groups }, i) => {
      const bosses = groups.filter(({ enemy }) => enemy === 'rey');
      expect(bosses).toHaveLength((i + 1) % 5 === 0 ? 1 : 0);
      if (bosses.length > 0) expect(groups[0]).toMatchObject({ enemy: 'rey', count: 1 });
    });
  });

  it('el jefe crece con las oleadas: la primera vez no es un muro', () => {
    const def = withEndless(definition());
    const bosses = wavesOf(def).flatMap(({ groups }) => groups.filter(({ enemy }) => enemy === 'rey').map(({ strength }) => strength!));
    bosses.slice(0, 12).forEach((strength, i) => expect(strength).toBeCloseTo((100 * 1.2 ** (i * 5 + 4)) / 1000, 6));
  });

  it('usa todos los caminos y todos los enemigos, y paga lo que se dice', () => {
    const groups = wavesOf(withEndless(definition())).slice(0, 15).flatMap(({ groups }) => groups);
    expect(new Set(groups.map(({ path }) => path))).toEqual(new Set(['norte', 'sur']));
    expect(new Set(groups.map(({ enemy }) => enemy))).toEqual(new Set(['peon', 'caballero', 'rey']));
    expect(wavesOf(withEndless(definition())).every(({ reward }) => reward === 7)).toBe(true);
  });

  it('las de un mapa no cambian al meter otro delante', () => {
    const def = definition();
    const moved = { ...def, levels: [...def.levels].reverse() };
    expect(wavesOf(withEndless(moved), 1)).toEqual(wavesOf(withEndless(def), 0));
  });

  it('con enemigos más duros no se queja de la configuración, que es para los de siempre', () => {
    const tight = definition({ ...ENDLESS, budget: 20 });
    expect(validateGame(withDifficulty(tight, 'dificil'))).toEqual([]);
    expect(validateGame(withDifficulty(withEndless(tight), 'dificil'))).toEqual([]);
  });

  it('en otra dificultad vienen los mismos', () => {
    const groups = (id: string) => wavesOf(withDifficulty(withEndless(definition()), id)).map(({ groups }) => groups);
    expect(groups('dificil')).toEqual(groups('normal'));
  });
});

describe('una oleada más fuerte', () => {
  const game = () => {
    const def = definition();
    def.levels[0]!.waves = [{ strength: 2.5, groups: [{ enemy: 'peon', count: 1 }] }, { groups: [{ enemy: 'peon', count: 1 }] }];
    return new Game({ ...def, rules: { startingMoney: 1, startingLives: 9 } }, 'uno');
  };

  it('saca a sus enemigos con más vida, y la siguiente, no', () => {
    const played = game();
    const healths: number[] = [];
    played.hooks.on('enemySpawned', ({ health, def }) => healths.push(health, def.health));
    for (let i = 0; i < 2; i++) {
      played.startNextWave();
      while (played.phase === 'wave') played.step(STEP);
    }
    expect(healths).toEqual([50, 50, 20, 20]);
    expect(played.def.enemies.peon!.health).toBe(20);
  });

  it('la fuerza de un grupo manda sobre la de su oleada', () => {
    const def = definition();
    def.levels[0]!.waves = [{ strength: 3, groups: [{ enemy: 'peon', count: 1, strength: 0.5 }, { enemy: 'caballero', count: 1 }] }];
    const played = new Game({ ...def, rules: { startingMoney: 1, startingLives: 9 } }, 'uno');
    played.startNextWave();
    played.step(STEP);
    expect(played.enemies.map(({ health }) => health)).toEqual([10, 270]);
  });

  it('la ficha de un enemigo lo dice', () => {
    expect(game().describeEnemy('peon', 2.5)[0]!.value).toBe('50');
    expect(game().describeEnemy('peon')[0]!.value).toBe('20');
  });

  it('se comprueba', () => {
    const def = definition();
    def.levels[0]!.waves[0]!.strength = 0;
    expect(validateGame(def).map(({ where }) => where)).toEqual(['levels[0].waves[0].strength']);
    delete def.levels[0]!.waves[0]!.strength;
    def.levels[0]!.waves[0]!.groups[0]!.strength = -1;
    expect(validateGame(def).map(({ where }) => where)).toEqual(['levels[0].waves[0].groups[0].strength']);
  });
});

describe('el modo infinito en los datos', () => {
  it('acepta lo mínimo y lo completo', () => {
    expect(problems(ENDLESS)).toEqual([]);
    expect(problems({ budget: 50 })).toEqual([]);
  });

  it.each([
    ['no es un objeto', true, 'endless'],
    ['sin vida', {}, 'endless.budget'],
    ['no cabe ni el primero', { ...ENDLESS, budget: 10 }, 'endless.budget'],
    ['no crece', { ...ENDLESS, growth: 1 }, 'endless.growth'],
    ['tope menor que la primera', { ...ENDLESS, crowd: 50 }, 'endless.crowd'],
    ['demasiados', { ...ENDLESS, crowd: 1e6 }, 'endless.crowd'],
    ['enemigo que no existe', { ...ENDLESS, enemies: ['peon', 'ogro'] }, 'endless.enemies[1]'],
    ['jefe que no existe', { ...ENDLESS, boss: { enemy: 'ogro', every: 5 } }, 'endless.boss.enemy'],
    ['jefe sin decir cuándo', { ...ENDLESS, boss: { enemy: 'rey' } }, 'endless.boss.every'],
  ])('rechaza: %s', (_, endless, where) => {
    expect(problems(endless)).toEqual([['error', where]]);
  });
});
