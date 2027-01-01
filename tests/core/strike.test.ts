import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import type { AttackDef, GameDefinition } from '../../src/engine/core/types';

const definition = (): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 0, startingLives: 10 },
  mechanics: { areaDamage: true, resistances: true, statusEffects: true, flying: true },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: {
    peon: { name: 'Peón', health: 100, speed: 1, reward: 5 },
    duro: { name: 'Duro', health: 100, speed: 1, reward: 5, resist: { fuego: 0.5 }, immune: ['frío'] },
    ave: { name: 'Ave', health: 100, speed: 1, reward: 5, flying: true },
  },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 12, rows: 2, paths: { a: [[0, 0], [11, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});
/** Un enemigo quieto en esa columna. */
const put = (game: Game, id: string, col: number): Enemy => Object.assign(game.spawn(id), { x: col, y: 0.5 });
const fire: AttackDef = { damage: 20, damageType: 'fuego' };

describe('strike', () => {
  it('daña por igual a todos los de la zona, con el borde incluido, y a nadie más', () => {
    const game = new Game(definition(), 'uno');
    const enemies = [5, 6.5, 7, 7.01, 2.9].map((col) => put(game, 'peon', col));
    game.strike(fire, 5, 0.5, 2);
    expect(enemies.map(({ health }) => health)).toEqual([80, 80, 80, 100, 100]);
  });

  it('pasa por las resistencias y los efectos, también a los que vuelan', () => {
    const game = new Game(definition(), 'uno');
    const [peon, duro, ave] = ['peon', 'duro', 'ave'].map((id) => put(game, id, 5));
    game.strike({ ...fire, effects: [{ type: 'frío', duration: 2, speedFactor: 0.5 }] }, 5, 0.5, 1);
    expect([peon, duro, ave].map((enemy) => enemy!.health)).toEqual([80, 90, 80]);
    expect(peon!.statuses).toMatchObject([{ by: null, left: 2 }]);
    expect(duro!.statuses).toBeUndefined();
  });

  it('puede no dañar y solo dejar su efecto', () => {
    const game = new Game(definition(), 'uno');
    const peon = put(game, 'peon', 5);
    game.strike({ damage: 0, effects: [{ type: 'veneno', duration: 1, dps: 200 }] }, 5, 0.5, 1);
    expect(peon.health).toBe(100);
    for (let i = 0; i < 40; i++) game.step(STEP);
    expect(peon.alive).toBe(false);
    expect(game.money).toBe(5);
  });

  it('el daño en área no lo amplía', () => {
    const game = new Game(definition(), 'uno');
    const [near, far] = [put(game, 'peon', 5), put(game, 'peon', 8)];
    game.strike({ ...fire, splash: 5 }, 5, 0.5, 1);
    expect([near.health, far.health]).toEqual([80, 100]);
  });

  it('avisa como un disparo, sin torre, y la baja se cobra', () => {
    const game = new Game(definition(), 'uno');
    const seen: unknown[] = [];
    game.hooks.on('impact', ({ tower, target, radius, x }) => seen.push(['impact', tower, target, radius, x]));
    game.hooks.on('hit', ({ tower }, victim, amount) => seen.push(['hit', tower, victim.defId, amount]));
    game.hooks.on('enemyKilled', (enemy, by, reward) => seen.push(['killed', enemy.defId, by, reward]));
    put(game, 'peon', 5);
    game.strike({ damage: 500 }, 5, 0.5, 1);
    expect(seen).toEqual([['impact', null, null, 1, 5], ['killed', 'peon', null, 5], ['hit', null, 'peon', 500]]);
    expect(game.money).toBe(5);
  });

  it('con la partida acabada no hace nada', () => {
    const game = new Game(definition(), 'uno');
    const peon = put(game, 'peon', 5);
    game.phase = 'lost';
    game.strike(fire, 5, 0.5, 1);
    expect(peon.health).toBe(100);
  });
});

describe('tick', () => {
  it('avisa al empezar cada paso, hasta que acaba la partida', () => {
    const game = new Game(definition(), 'uno');
    const times: number[] = [];
    game.hooks.on('tick', (dt) => times.push(dt));
    game.step(STEP);
    game.step(STEP);
    game.phase = 'won';
    game.step(STEP);
    expect(times).toEqual([STEP, STEP]);
  });
});
