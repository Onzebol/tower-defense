import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { greedy, passive, playLevel, type PlayResult } from '../../src/engine/core/bot';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const folder = new URL('../../public/games/', import.meta.url);
const load = (id: string): GameDefinition => JSON.parse(readFileSync(new URL(`${id}/game.json`, folder), 'utf8'));
const ids = readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);

it.each(ids)('el game.json de «%s» pasa la validación y su id es el de la carpeta', (id) => {
  const def = load(id);
  expect(validateGame(def)).toEqual([]);
  expect(def.id).toBe(id);
});

it('el índice, que es lo que lee el menú, tiene todos los juegos de la carpeta', () => {
  const index = JSON.parse(readFileSync(new URL('index.json', folder), 'utf8'));
  expect(index.games.map((game: { id: string }) => game.id).sort()).toEqual([...ids].sort());
});

describe('Almenas: «El camino real»', () => {
  const def = load('almenas');
  const play = (change: Partial<GameDefinition> = {}, strategy = greedy()) =>
    playLevel({ ...def, ...change }, 'camino-real', strategy);
  /** Para comparar: ganar con más vidas es mejor, y perder más tarde también. */
  const merit = ({ phase, lives, wave }: PlayResult) => (phase === 'won' ? 1000 + lives : wave);
  const towers = Object.keys(def.towers);
  const all = play();

  it('sin construir nada se pierde', () => {
    expect(play({}, passive).phase).toBe('lost');
  });

  it('el bot lo supera conservando vidas, pero no todas', () => {
    expect(all.phase).toBe('won');
    expect(all.lives).toBeGreaterThanOrEqual(5);
    expect(all.lives).toBeLessThan(def.rules.startingLives);
  });

  it('con la mitad del dinero inicial no lo supera', () => {
    expect(play({ rules: { ...def.rules, startingMoney: def.rules.startingMoney / 2 } }).phase).toBe('lost');
  });

  // Que ninguna baste es lo que obliga a combinarlas.
  it.each(towers)('solo con «%s» le va peor que con las tres', (id) => {
    expect(merit(play({ towers: { [id]: def.towers[id]! } }))).toBeLessThan(merit(all));
  });
});
