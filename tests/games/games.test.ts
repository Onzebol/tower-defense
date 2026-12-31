import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { packFiles, validateArt, type ArtPack } from '../../src/engine/render/art';
import { contrast, DEFAULT_COLORS, uiVariables } from '../../src/engine/ui/skin';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import { validateGame, type Problem } from '../../src/engine/core/validate';

const folder = new URL('../../public/games/', import.meta.url);
const load = (id: string): GameDefinition => JSON.parse(readFileSync(new URL(`${id}/game.json`, folder), 'utf8'));
const ids = readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);

/** Las notas no impiden publicar: son datos que sobran. */
const errors = (problems: Problem[]) => problems.filter(({ level }) => level === 'error');

it.each(ids)('el game.json de «%s» pasa la validación y su id es el de la carpeta', (id) => {
  const def = load(id);
  expect(errors(validateGame(def, [mechanicsCheck()]))).toEqual([]);
  expect(def.id).toBe(id);
});

it('el índice, que es lo que lee el menú, tiene todos los juegos de la carpeta', () => {
  const index = JSON.parse(readFileSync(new URL('index.json', folder), 'utf8'));
  expect(index.games.map((game: { id: string }) => game.id).sort()).toEqual([...ids].sort());
});

const index: { games: { id: string; art?: string[] }[] } = JSON.parse(readFileSync(new URL('index.json', folder), 'utf8'));
const packs = index.games.flatMap(({ id, art = [] }) => art.map((pack) => [id, pack] as const));
const loadPack = (game: string, pack: string): ArtPack =>
  JSON.parse(readFileSync(new URL(`${game}/art/${pack}/art.json`, folder), 'utf8'));

it.each(packs)('el paquete de arte de «%s» «%s» es válido y tiene todas sus imágenes', (game, id) => {
  const pack = loadPack(game, id);
  expect(errors(validateArt(pack, load(game)))).toEqual([]);
  expect(pack.id).toBe(id);
  const missing = [...packFiles(pack)].filter((file) => !existsSync(new URL(`${game}/art/${id}/${file}`, folder)));
  expect(missing).toEqual([]);
});

it.each(packs)('en «%s» «%s» se leen bien los textos y los botones', (game, id) => {
  const colors = { ...DEFAULT_COLORS, ...uiVariables(loadPack(game, id)) } as Record<string, string>;
  const color = (name: string, reserve: string) => colors[`--${name}`] ?? reserve;
  const text = color('text', DEFAULT_COLORS.text);
  for (const [name, reserve] of [['panel', DEFAULT_COLORS.panel], ['raised', '#313a4a'], ['selected', '#48546a'], ['accent-fill', '#6b4a10'], ['good-fill', '#2c5a34']] as const) {
    expect(contrast(text, color(name, reserve)), name).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(color('highlight', DEFAULT_COLORS.highlight), color('raised', '#313a4a')), 'precio').toBeGreaterThanOrEqual(4.5);
});
