import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import { FrameMeter, heavyGame } from '../../src/engine/ui/benchmark';

const almenas = JSON.parse(readFileSync(new URL('../../public/games/almenas/game.json', import.meta.url), 'utf8')) as GameDefinition;

it('la partida de medición tiene 30 torres y llega a 200 enemigos, que no mueren', () => {
  const game = heavyGame(almenas, 'camino-real');
  expect(game.towers).toHaveLength(30);
  expect(new Set(game.towers.map(({ defId }) => defId)).size).toBe(Object.keys(almenas.towers).length);
  for (let time = 0; time < 12; time += STEP) game.step(STEP);
  expect(game.enemies).toHaveLength(200);
  expect(game.phase).toBe('wave');
  // Los datos del juego no se tocan.
  expect(new Game(almenas, 'camino-real').money).toBe(almenas.rules.startingMoney);
});

it('FrameMeter da los fotogramas por segundo y lo que tardan los peores', () => {
  const meter = new FrameMeter();
  expect(meter.result()).toBeNull();
  for (let i = 0; i < 95; i++) meter.add(10);
  for (let i = 0; i < 5; i++) meter.add(50);
  expect(meter.result()).toEqual({ fps: 83, slow: 50 });
});
