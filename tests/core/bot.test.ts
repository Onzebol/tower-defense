import { describe, expect, it } from 'vitest';
import { bestCell, coverage, greedy, passive, playLevel } from '../../src/engine/core/bot';
import { Game } from '../../src/engine/core/game';
import type { GameDefinition, LevelDef } from '../../src/engine/core/types';

const toy = (health: number, level: Partial<LevelDef> = {}): GameDefinition => ({
  id: 'juguete',
  name: 'Juguete',
  rules: { startingMoney: 100, startingLives: 3, timeBetweenWaves: 5 },
  towers: { arco: { name: 'Arco', cost: 50, range: 1.5, cooldown: 0.5, attack: { damage: 5 } } },
  enemies: { peon: { name: 'Peón', health, speed: 1, reward: 5 } },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      map: { cols: 8, rows: 5, paths: { camino: [[0, 1], [5, 1], [5, 3], [0, 3]] } },
      waves: Array.from({ length: 3 }, () => ({ reward: 10, groups: [{ enemy: 'peon', count: 5 }] })),
      ...level,
    },
  ],
});
const easy = toy(10);
const impossible = toy(100_000);

describe('playLevel', () => {
  it('sin construir nada se pierde', () => {
    const result = playLevel(easy, 'uno', passive);
    expect(result).toMatchObject({ phase: 'lost', lives: 0, wave: 1, timedOut: false });
    expect(result.time).toBeGreaterThan(10);
  });

  it('el bot gana un nivel fácil', () => {
    expect(playLevel(easy, 'uno', greedy())).toMatchObject({ phase: 'won', lives: 3, wave: 3, timedOut: false });
  });

  it('el bot pierde un nivel imposible', () => {
    expect(playLevel(impossible, 'uno', greedy()).phase).toBe('lost');
  });

  it('dos ejecuciones dan exactamente el mismo resultado', () => {
    const middle = toy(60);
    expect(playLevel(middle, 'uno', greedy())).toEqual(playLevel(middle, 'uno', greedy()));
  });

  it('una partida que no termina se corta al llegar al tope y lo dice', () => {
    const result = playLevel(easy, 'uno', () => {}, { maxTime: 20 });
    expect(result).toMatchObject({ phase: 'build', timedOut: true });
    expect(result.time).toBeCloseTo(20);
  });

  it('un nivel de 10 oleadas largas se juega en menos de 2 segundos', () => {
    const waves = Array.from({ length: 10 }, () => ({ reward: 50, groups: [{ enemy: 'peon', count: 40, interval: 0.5 }] }));
    const start = performance.now();
    expect(playLevel(toy(20, { waves }), 'uno', greedy()).timedOut).toBe(false);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe('elegir casilla', () => {
  it('coverage mide las casillas de camino que quedan dentro del alcance', () => {
    const { map } = new Game(toy(1, { map: { cols: 9, rows: 3, paths: { recto: [[0, 1], [8, 1]] } } }), 'uno');
    expect(coverage(map, 4.5, 1.5, 2)).toBeCloseTo(4); // El centro está en el camino.
    expect(coverage(map, 4.5, 0.5, Math.SQRT2)).toBeCloseTo(2); // A una casilla de distancia.
    expect(coverage(map, 0.5, 1.5, 2)).toBeCloseTo(2); // El camino empieza ahí.
    expect(coverage(map, 4.5, 0.5, 0.9)).toBe(0);
  });

  it('elige la que cubre más camino', () => {
    // Dentro de la horquilla se alcanzan los tres tramos.
    const game = new Game(easy, 'uno');
    expect(bestCell(game, 'arco')).toEqual([4, 2]);
  });

  it('si está ocupada, elige la siguiente, y con el mapa lleno ninguna', () => {
    const def = toy(1, { map: { cols: 3, rows: 2, paths: { camino: [[0, 1], [2, 1]] } }, startingMoney: 1000 });
    const game = new Game(def, 'uno');
    const chosen = [];
    for (let cell = bestCell(game, 'arco'); cell; cell = bestCell(game, 'arco')) {
      chosen.push(cell);
      game.build('arco', ...cell);
    }
    expect(chosen).toEqual([[1, 0], [0, 0], [2, 0]]);
  });

  it('no elige casillas desde las que no se alcanza el camino', () => {
    const def = toy(1, { map: { cols: 3, rows: 6, layout: ['...', 'xxx', 'xxx', '...', '...', '...'], legend: { x: { terrain: 'agua', buildable: false } }, paths: { camino: [[0, 0], [2, 0]] } } });
    expect(bestCell(new Game(def, 'uno'), 'arco')).toBeNull();
  });
});

it('greedy prefiere la torre que más daño da por lo que cuesta', () => {
  const def = toy(10);
  def.towers = { mala: { ...def.towers.arco!, attack: { damage: 1 } }, buena: def.towers.arco! };
  const game = new Game(def, 'uno');
  greedy()(game);
  expect(game.towers.map((tower) => tower.defId)).toEqual(['buena', 'buena']);
  expect(game.phase).toBe('wave');
});

it('greedy cuenta el camino que cubriría cada torre, no solo lo que pega', () => {
  const def = toy(10);
  const corta = { ...def.towers.arco!, range: 1.2 };
  // Pega un poco menos por lo que cuesta, pero alcanza mucho más camino.
  const larga = { ...def.towers.arco!, range: 3, attack: { damage: 4 } };
  def.towers = { corta, larga };
  const game = new Game(def, 'uno');
  greedy()(game);
  expect(game.towers[0]?.defId).toBe('larga');
});

it('greedy tiene en cuenta lo que resisten los enemigos de la oleada que viene', () => {
  const def = toy(10);
  const arco = def.towers.arco!;
  // Sin resistencias, el arco rinde más.
  def.towers = { arco: { ...arco, attack: { damage: 6, damageType: 'flechas' } }, mago: { ...arco, attack: { damage: 5, damageType: 'magia' } } };
  def.enemies.peon!.resist = { flechas: 0.5 };
  const first = (resistances: boolean) => {
    const game = new Game({ ...def, mechanics: { resistances } }, 'uno');
    greedy()(game);
    return game.towers[0]?.defId;
  };
  expect(first(false)).toBe('arco');
  expect(first(true)).toBe('mago');
});

it('greedy no compra una torre que no puede disparar a los de la oleada que viene', () => {
  const def = toy(10);
  const arco = def.towers.arco!;
  def.towers = { canon: { ...arco, attack: { damage: 9 }, targets: ['ground'] }, arco: { ...arco, attack: { damage: 5 } } };
  def.enemies.peon!.flying = true;
  const first = (flying: boolean) => {
    const game = new Game({ ...def, mechanics: { flying } }, 'uno');
    greedy()(game);
    return game.towers[0]?.defId;
  };
  expect(first(false)).toBe('canon');
  expect(first(true)).toBe('arco');
});

it('greedy ahorra para la torre que más rinde, pero no antes de la primera oleada', () => {
  const def = toy(10);
  const barata = { ...def.towers.arco!, attack: { damage: 2 } };
  const buena = { ...def.towers.arco!, cost: 150, attack: { damage: 40 } };
  def.towers = { barata, buena };
  const game = new Game(def, 'uno');
  const play = greedy();
  play(game);
  expect(game.towers.map((tower) => tower.defId)).toEqual(['barata', 'barata']);
  expect(game.phase).toBe('wave');
  game.money = 149;
  play(game);
  expect(game.towers).toHaveLength(2);
  game.money = 150;
  play(game);
  expect(game.towers.map((tower) => tower.defId)).toEqual(['barata', 'barata', 'buena']);
});
