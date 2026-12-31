import { createHash } from 'node:crypto';
import { packFiles, type ArtPack } from '../engine/render/art';

/** Lo que hay que guardar para jugar sin conexión. Solo se usa al compilar. */

export interface GamesIndex {
  games: { id: string; art?: string[] }[];
}

/** Los ficheros de todos los juegos. `packs` lleva cada `art.json` por «juego/paquete», y `levels`, los ficheros de niveles por juego. */
export function assetsToCache({ games }: GamesIndex, packs: Record<string, ArtPack>, levels: Record<string, string[]> = {}): string[] {
  const files = games.flatMap(({ id, art = [] }) => [
    `games/${id}/game.json`,
    ...(levels[id] ?? []),
    ...art.flatMap((name) => {
      const folder = `games/${id}/art/${name}`;
      return [`${folder}/art.json`, ...[...packFiles(packs[`${id}/${name}`]!)].map((file) => `${folder}/${file}`)];
    }),
  ]);
  return ['games/index.json', ...files];
}

/** El service worker listo para publicar. `files` lleva la huella de cada fichero; si cambia una, cambia la versión. */
export function workerScript(source: string, files: Record<string, string>): string {
  const list = JSON.stringify(files, null, 1);
  const version = createHash('sha256').update(list).digest('hex').slice(0, 12);
  return `const VERSION = '${version}';\nconst FILES = ${list};\n\n${source}`;
}
