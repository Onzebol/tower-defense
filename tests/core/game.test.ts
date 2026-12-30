import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';

const definition = (): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 5 } } },
  enemies: {
    peon: { name: 'Peón', health: 10, speed: 1, reward: 5 },
    ariete: { name: 'Ariete', health: 50, speed: 1, reward: 5, damage: 4 },
    jefe: { name: 'Jefe', health: 99, speed: 1, reward: 5, damage: 50 },
  },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      // 4 casillas a la derecha y 2 hacia abajo; el otro, 2 a la derecha.
      map: { cols: 5, rows: 3, paths: { largo: [[0, 0], [4, 0], [4, 2]], corto: [[0, 2], [2, 2]] } },
      waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
    },
    {
      id: 'dos',
      name: 'Dos',
      startingMoney: 0,
      startingLives: 3,
      map: { cols: 5, rows: 1, paths: { camino: [[0, 0], [4, 0]] } },
      waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
    },
  ],
});
const create = (level = 'uno') => new Game(definition(), level);

/** Avanza hasta que el enemigo sale del mapa y devuelve cuántos pasos ha tardado. */
function stepsToLeave(game: Game, enemy: Enemy): number {
  for (let steps = 1; steps < 100_000; steps++) {
    game.step(STEP);
    if (!game.enemies.includes(enemy)) return steps;
  }
  throw new Error('El enemigo no ha salido del mapa.');
}

describe('inicio de la partida', () => {
  it('el dinero y las vidas salen de rules, salvo que el nivel indique los suyos', () => {
    expect(create('uno')).toMatchObject({ money: 100, lives: 10, time: 0, phase: 'build' });
    expect(create('dos')).toMatchObject({ money: 0, lives: 3 });
  });

  it('un nivel que no existe da un error claro', () => {
    expect(() => create('tres')).toThrow('El juego «prueba» no tiene el nivel «tres».');
  });

  it('no arranca con datos que no pasan la validación', () => {
    const def = definition();
    def.enemies.peon!.speed = 0;
    expect(() => new Game(def, 'uno')).toThrow('enemies.peon.speed');
  });
});

describe('enemigos', () => {
  it('aparecen al principio de su camino y se avisa con enemySpawned', () => {
    const game = create();
    const seen: Enemy[] = [];
    game.hooks.on('enemySpawned', (enemy) => seen.push(enemy));
    const first = game.spawn('peon');
    const second = game.spawn('ariete', 'corto');
    expect(game.enemies).toEqual([first, second]);
    expect(seen).toEqual([first, second]);
    expect(first).toMatchObject({ defId: 'peon', x: 0.5, y: 0.5, dirX: 1, dirY: 0, health: 10, remaining: 6, alive: true });
    expect(second).toMatchObject({ defId: 'ariete', x: 0.5, y: 2.5, remaining: 2 });
    expect(first.id).not.toBe(second.id);
  });

  it('pedir un enemigo o un camino que no existe da un error claro', () => {
    expect(() => create().spawn('ogro')).toThrow('No existe el enemigo «ogro».');
    expect(() => create().spawn('peon', 'atajo')).toThrow('El nivel «uno» no tiene el camino «atajo».');
  });

  it('con velocidad 1 tardan tantos segundos como casillas mide el camino', () => {
    const game = create();
    expect(stepsToLeave(game, game.spawn('peon', 'largo'))).toBe(6 * 60);
    expect(game.time).toBeCloseTo(6);
  });

  it('un filtro enemySpeed que devuelve la mitad dobla el tiempo', () => {
    const game = create();
    game.hooks.filter('enemySpeed', (speed) => speed / 2);
    expect(stepsToLeave(game, game.spawn('peon', 'largo'))).toBe(12 * 60);
  });

  it('un filtro que devuelve una velocidad negativa los deja quietos, no los hace retroceder', () => {
    const game = create();
    game.hooks.filter('enemySpeed', () => -1);
    const enemy = game.spawn('peon');
    game.step(STEP);
    expect(enemy.x).toBe(0.5);
    expect(enemy.remaining).toBe(6);
  });

  it('remaining decrece hasta 0 y la dirección cambia en las esquinas', () => {
    const game = create();
    const enemy = game.spawn('peon', 'largo');
    const directions = new Set<string>();
    let previous = enemy.remaining;
    while (enemy.alive) {
      game.step(STEP);
      expect(enemy.remaining).toBeLessThan(previous);
      previous = enemy.remaining;
      directions.add(`${enemy.dirX},${enemy.dirY}`);
    }
    expect([...directions]).toEqual(['1,0', '0,1']);
    expect(enemy).toMatchObject({ remaining: 0, x: 4.5, y: 2.5 });
  });

  it('enemyTick avisa en cada paso, antes de mover', () => {
    const game = create();
    const seen: [x: number, dt: number][] = [];
    game.hooks.on('enemyTick', (enemy, dt) => seen.push([enemy.x, dt]));
    game.spawn('peon');
    game.step(0.5);
    game.step(0.5);
    expect(seen).toEqual([[0.5, 0.5], [1, 0.5]]);
  });

  it('el que muere durante enemyTick se retira sin moverse ni llegar a la meta', () => {
    const game = create();
    game.hooks.on('enemyTick', (enemy) => (enemy.alive = false));
    const enemy = game.spawn('peon', 'corto');
    game.step(100);
    expect(game.enemies).toEqual([]);
    expect(enemy.x).toBe(0.5);
    expect(game.lives).toBe(10);
  });
});

describe('meta y derrota', () => {
  it('al llegar quitan 1 vida, o las que diga damage, y desaparecen', () => {
    const game = create();
    const leaked: string[] = [];
    game.hooks.on('enemyLeaked', (enemy) => leaked.push(`${enemy.defId}: quedan ${game.lives}`));
    game.spawn('peon', 'corto');
    game.spawn('ariete', 'corto');
    game.step(3);
    expect(game.lives).toBe(5);
    expect(game.enemies).toEqual([]);
    expect(leaked).toEqual(['peon: quedan 9', 'ariete: quedan 5']);
    expect(game.phase).toBe('build');
  });

  it('sin vidas se pierde: gameLost se emite una vez y step deja de avanzar', () => {
    const game = create();
    let lost = 0;
    game.hooks.on('gameLost', () => lost++);
    game.spawn('jefe', 'corto');
    game.spawn('jefe', 'corto');
    const survivor = game.spawn('peon', 'largo');
    game.step(3);
    expect(game).toMatchObject({ lives: 0, phase: 'lost', time: 3 });
    const { x } = survivor;
    game.step(3);
    expect(lost).toBe(1);
    expect(game.time).toBe(3);
    expect(survivor.x).toBe(x);
  });
});

it('dos partidas con los mismos pasos acaban en el mismo estado', () => {
  const play = () => {
    const game = create();
    for (let i = 0; i < 400; i++) {
      if (i % 50 === 0) game.spawn(i % 100 === 0 ? 'peon' : 'ariete', i % 150 === 0 ? 'corto' : 'largo');
      game.step(STEP);
    }
    const { time, lives, money, phase, enemies } = game;
    return { time, lives, money, phase, enemies };
  };
  const result = play();
  expect(result.enemies.length).toBeGreaterThan(0);
  expect(result.lives).toBeLessThan(10);
  expect(play()).toEqual(result);
});
