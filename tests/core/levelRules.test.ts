import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import { CATALOG, mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition, LevelDef } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';
import { buildBar } from '../../src/engine/ui/hud';
import { heavyGame } from '../../src/engine/ui/benchmark';

const attack = { damage: 5 };
const upgrades = [{ cost: 10, attack: { damage: 9 } }, { cost: 10, attack: { damage: 12 } }];
const level = (id: string, rules: Partial<LevelDef> = {}): LevelDef => ({
  id,
  name: id,
  map: { cols: 9, rows: 8, paths: { a: [[0, 0], [7, 0]] } },
  waves: [{ groups: [{ enemy: 'peon', count: 1 }] }, { groups: [{ enemy: 'peon', count: 1 }] }],
  ...rules,
});
/** El nivel «libre» no pone ninguna regla; «propio», las que se den. */
const definition = (rules: Partial<LevelDef> = {}, mechanics: GameDefinition['mechanics'] = { upgrades: true, selling: { refund: 0.5 } }): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 200, startingLives: 5, timeBetweenWaves: 20 },
  mechanics,
  towers: {
    arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack, upgrades },
    mago: { name: 'Mago', cost: 60, range: 2, cooldown: 1, attack },
  },
  enemies: { peon: { name: 'Peón', health: 1, speed: 10, reward: 0 } },
  levels: [level('libre'), level('propio', rules)],
});
const actions = (def: GameDefinition, levelId: string) => {
  const game = new Game(def, levelId);
  const tower = game.build('arco', 0, 1)!;
  return { game, tower, ids: () => game.towerActions(tower).map(({ id }) => id) };
};
const problems = (def: unknown) => validateGame(def, [mechanicsCheck()]).map(({ level, where, message }) => `${level} ${where}: ${message}`);

describe('torres del nivel', () => {
  it('solo se ofrecen y se construyen las suyas; sin lista, todas', () => {
    const def = definition({ towers: ['mago'] });
    const own = new Game(def, 'propio');
    expect(buildBar(own).map(({ id }) => id)).toEqual(['mago']);
    expect(own.canBuild('arco', 0, 1)).toEqual({ ok: false, reason: 'unknown-tower' });
    expect(own.build('arco', 0, 1)).toBeNull();
    expect(own.build('mago', 0, 1)).not.toBeNull();
    expect(buildBar(new Game(def, 'libre')).map(({ id }) => id)).toEqual(['arco', 'mago']);
  });

  it('la lista tiene al menos una, y todas existen y salen una vez', () => {
    expect(problems(definition({ towers: ['mago'] }))).toEqual([]);
    expect(problems(definition({ towers: [] }))).toEqual(['error levels[1].towers: debe ser una lista con al menos una torre.']);
    expect(problems(definition({ towers: ['arco', 'laser', 'arco'] }))).toEqual([
      'error levels[1].towers[1]: no existe la torre «laser».',
      'error levels[1].towers[2]: la torre «arco» está repetida.',
    ]);
  });

  it('la partida de medición se llena también con pocas torres y con el dinero que pone el nivel', () => {
    expect(heavyGame(definition({ towers: ['mago'], startingMoney: 0, startingLives: 1 }), 'propio').towers).toHaveLength(30);
  });
});

describe('reglas del nivel', () => {
  it('dinero, vidas y espera son los suyos, y los datos del juego no se tocan', () => {
    const def = definition({ startingMoney: 70, startingLives: 2, timeBetweenWaves: 3 });
    const before = structuredClone(def);
    const wait = (id: string) => {
      const game = new Game(def, id);
      game.startNextWave();
      while (game.phase === 'wave') game.step(STEP);
      return { money: game.money, countdown: game.countdown };
    };
    expect(wait('propio')).toEqual({ money: 70, countdown: 3 });
    expect(wait('libre')).toEqual({ money: 200, countdown: 20 });
    expect(def).toEqual(before);
    expect(problems(definition({ timeBetweenWaves: -1 }))).toEqual(['error levels[1].timeBetweenWaves: debe ser un número mayor o igual que 0.']);
  });
});

describe('mecánicas del nivel', () => {
  it('apaga una sin cambiar los otros niveles', () => {
    const def = definition({ mechanics: { upgrades: false } });
    expect(actions(def, 'propio').ids()).toEqual(['sell']);
    expect(actions(def, 'libre').ids()).toEqual(['sell', 'upgrade']);
  });

  it('enciende una apagada', () => {
    const def = definition({ mechanics: { upgrades: true } }, {});
    expect(actions(def, 'propio').ids()).toEqual(['upgrade']);
    expect(actions(def, 'libre').ids()).toEqual([]);
  });

  it('configura encima de lo que diga el juego, y con true conserva esa configuración', () => {
    const gain = (setting: true | { refund: number }) => {
      const { game, tower } = actions(definition({ mechanics: { selling: setting } }), 'propio');
      return game.towerActions(tower).find(({ id }) => id === 'sell')!.gain;
    };
    expect(gain({ refund: 1 })).toBe(50);
    expect(gain(true)).toBe(25);
  });

  it('las opciones de la partida mandan sobre el nivel', () => {
    const game = new Game(definition({ mechanics: { upgrades: false } }), 'propio', { mechanics: { upgrades: true } });
    expect(game.has('upgrades')).toBe(true);
  });

  it('comprueba lo que pone el nivel, y lo dice en su sitio', () => {
    expect(problems(definition({ mechanics: { magia: true, selling: { refund: 7 }, upgrades: 3 as never } })).sort()).toEqual([
      `error levels[1].mechanics.magia: no existe esa mecánica. Las que hay: ${CATALOG.map(({ id }) => id).join(', ')}.`,
      'error levels[1].mechanics.selling.refund: debe ser un número entre 0 y 1.',
      'error levels[1].mechanics.upgrades: debe ser true, false o un objeto de configuración.',
    ]);
  });

  it('si solo la enciende un nivel, comprueba igual sus datos, sin repetirse ni decir que sobran', () => {
    const def = definition({ mechanics: { areaDamage: true } });
    def.towers.mago!.attack = { damage: 5, splash: 1 };
    expect(problems(def)).toEqual([]);
    expect(problems({ ...def, levels: [level('libre')] })).toEqual(['note towers.mago.attack.splash: no se usa: la mecánica «Daño en área» está apagada.']);
    def.levels.push(level('tercero', { mechanics: { areaDamage: true } }));
    def.towers.mago!.attack.splash = -1;
    expect(problems(def).filter((text) => text.includes('splash'))).toHaveLength(1);
  });

  it('un error del juego no se repite en el nivel que cambia otra cosa', () => {
    const def = definition({ mechanics: { selling: true } }, { upgrades: true, areaDamage: true, selling: { refund: 7 } });
    expect(problems(def)).toEqual(['error mechanics.selling.refund: debe ser un número entre 0 y 1.']);
  });
});

describe('límite de mejoras', () => {
  it('con maxLevel 1, después de una mejora no hay otra', () => {
    const { game, tower } = actions(definition({ mechanics: { upgrades: { maxLevel: 1 } } }), 'propio');
    const upgrade = () => game.towerActions(tower).find(({ id }) => id === 'upgrade')!;
    expect(tower.maxLevel).toBe(1);
    upgrade().run();
    expect(tower).toMatchObject({ level: 1, stats: { attack: { damage: 9 } } });
    expect(upgrade()).toMatchObject({ label: 'Nivel máximo', enabled: false });
    upgrade().run();
    expect(tower.level).toBe(1);
  });

  it('un límite mayor que las mejoras que hay no añade ninguna', () => {
    expect(actions(definition({ mechanics: { upgrades: { maxLevel: 9 } } }), 'propio').tower.maxLevel).toBe(2);
  });

  it('tiene que ser un entero desde 1: para que no haya, se apaga', () => {
    expect(problems(definition({ mechanics: { upgrades: { maxLevel: 0 } } })).filter((text) => text.startsWith('error'))).toEqual([
      'error levels[1].mechanics.upgrades.maxLevel: debe ser un número entero mayor o igual que 1.',
    ]);
  });
});
