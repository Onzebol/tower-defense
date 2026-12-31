import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { assetsToCache, workerScript, type GamesIndex } from './assets';

/** Lo que se guarda además de los juegos y de lo que genera la compilación. */
const SHELL = ['manifest.webmanifest', 'iconos/icono-192.png'];

/** Al compilar, escribe `sw.js` con la lista de todo lo que hay que guardar. */
export function offline(): Plugin {
  let outDir = '';
  let source = '';
  return {
    name: 'sin-conexion',
    apply: 'build',
    configResolved({ root, build }) {
      outDir = path.resolve(root, build.outDir);
      source = path.join(root, 'src/pwa/sw.js');
    },
    writeBundle(_, bundle) {
      const read = (file: string) => readFileSync(path.join(outDir, file));
      const json = (file: string) => JSON.parse(read(file).toString());
      const index: GamesIndex = json('games/index.json');
      const packs = Object.fromEntries(
        index.games.flatMap(({ id, art = [] }) => art.map((name) => [`${id}/${name}`, json(`games/${id}/art/${name}/art.json`)])),
      );
      const built = Object.keys(bundle).filter((file) => file !== 'index.html');
      const hash = (file: string) => `sha256-${createHash('sha256').update(read(file)).digest('base64')}`;
      const files = Object.fromEntries([...built, ...SHELL, ...assetsToCache(index, packs)].map((file) => [file, hash(file)]));
      // La página se pide por su carpeta, sin nombre de fichero.
      writeFileSync(path.join(outDir, 'sw.js'), workerScript(readFileSync(source, 'utf8'), { './': hash('index.html'), ...files }));
    },
  };
}
