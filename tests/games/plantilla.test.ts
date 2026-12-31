import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { greedy, passive, playLevel } from '../../src/engine/core/bot';
import { GameMap } from '../../src/engine/core/map';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';
import { packFiles, validateArt, type ArtPack } from '../../src/engine/render/art';
import { validateApp, type AppConfig } from '../../src/pwa/identity';

/** El juego de partida de `docs/crea-tu-juego.md`. No se publica, así que nada más avisaría si se queda viejo. En una copia se puede borrar. */

const folder = new URL('../../plantilla/', import.meta.url);
const read = <T>(file: string): T => JSON.parse(readFileSync(new URL(file, folder), 'utf8')) as T;

it.skipIf(!existsSync(folder))('la plantilla es válida, tiene sus imágenes y se puede ganar y perder', () => {
  const app = read<AppConfig>('app.json');
  expect(validateApp(app)).toEqual([]);
  expect(existsSync(new URL(`public/${app.icon!.image}`, folder))).toBe(true);

  const { games } = read<{ games: { id: string; art: string[] }[] }>('public/games/index.json');
  for (const { id, art } of games) {
    const game = read<GameDefinition>(`public/games/${id}/game.json`);
    expect(validateGame(game, [mechanicsCheck()])).toEqual([]);
    for (const style of art) {
      const pack = read<ArtPack>(`public/games/${id}/art/${style}/art.json`);
      expect(validateArt(pack, game)).toEqual([]);
      for (const file of packFiles(pack)) expect(existsSync(new URL(`public/games/${id}/art/${style}/${file}`, folder)), file).toBe(true);
    }
    for (const level of game.levels) {
      const map = new GameMap(level.map);
      for (let row = 0; row < map.rows; row++) {
        for (let col = 0; col < map.cols; col++) expect(map.cell(col, row)?.path && map.cell(col, row)?.prop, `${col},${row}`).toBeFalsy();
      }
      expect(playLevel(game, level.id, greedy()).phase).toBe('won');
      expect(playLevel(game, level.id, passive).phase).toBe('lost');
    }
  }
});
