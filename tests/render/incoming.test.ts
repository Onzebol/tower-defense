import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import type { GameDefinition, MapDef, WaveGroupDef } from '../../src/engine/core/types';
import { incomingMarks } from '../../src/engine/render/incoming';

const TWO: MapDef = { cols: 6, rows: 5, paths: { norte: [[-2, 1], [5, 1]], sur: [[3, 4], [3, 1], [5, 1]] } };

const start = (waves: Partial<WaveGroupDef>[][], map: MapDef = TWO): Game => {
  const def: GameDefinition = {
    id: 'prueba',
    name: 'Prueba',
    rules: { startingMoney: 0, startingLives: 100 },
    towers: { torre: { name: 'Torre', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
    enemies: { peon: { name: 'Peón', health: 10, speed: 5, reward: 5 } },
    levels: [{ id: 'uno', name: 'Uno', map, waves: waves.map((groups) => ({ groups: groups.map((group) => ({ enemy: 'peon', count: 1, ...group })) })) }],
  };
  return new Game(def, 'uno');
};
const NORTH = { x: 0.5, y: 1.5, dirX: 1, dirY: 0 };
const SOUTH = { x: 3.5, y: 4.5, dirX: 0, dirY: -1 };

describe('incomingMarks', () => {
  it('marca la entrada de los caminos de la siguiente oleada, una vez cada uno y hacia dentro', () => {
    expect(incomingMarks(start([[{ path: 'sur' }]]))).toEqual([SOUTH]);
    expect(incomingMarks(start([[{ path: 'sur' }, { path: 'norte' }, { path: 'sur' }]]))).toEqual([SOUTH, NORTH]);
  });

  it('un grupo que no dice el camino va por el primero', () => {
    expect(incomingMarks(start([[{}]]))).toEqual([NORTH]);
  });

  it('durante la oleada no marca nada, después marca la siguiente y tras la última, nada', () => {
    const game = start([[{ path: 'sur' }], [{ path: 'norte' }]]);
    const finishWave = () => {
      game.startNextWave();
      expect(incomingMarks(game)).toEqual([]);
      while (game.phase === 'wave') game.step(STEP);
    };
    finishWave();
    expect(incomingMarks(game)).toEqual([NORTH]);
    finishWave();
    expect(incomingMarks(game)).toEqual([]);
  });

  it('con una sola entrada no marca nada, aunque el camino se divida después', () => {
    expect(incomingMarks(start([[{}]], { cols: 6, rows: 3, paths: { a: [[0, 1], [5, 1]] } }))).toEqual([]);
    expect(incomingMarks(start([[{}]], { cols: 6, rows: 3, paths: { a: [[0, 1], [5, 1]], b: [[-1, 1], [3, 1], [3, 2]] } }))).toEqual([]);
  });

  it('en un mapa isométrico también cae en una casilla de dentro', () => {
    const game = start([[{ path: 'b' }]], { view: 'isometrica', cols: 5, rows: 9, paths: { a: [[4, 0], [3, 2]], b: [[0, -2], [2, 2]] } });
    const [mark] = incomingMarks(game);
    const from = game.map.paths.get('b')!.points[0]!;
    expect(game.map.cell(Math.floor(from.x), Math.floor(from.y))).toBeUndefined();
    expect(game.map.cell(Math.floor(mark!.x), Math.floor(mark!.y))?.path).toBe(true);
  });
});
