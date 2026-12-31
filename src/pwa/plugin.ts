import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { levelFiles } from '../engine/core/levels';
import { drawIcons } from './icons';
import { headTags, manifestOf, validateApp, type AppConfig } from './identity';
import { assetsToCache, workerScript, type GamesIndex } from './assets';

const PAGE = '/index.html';

/** Pone en la página el título, los iconos y los datos para instalarla que dice `app.json`. */
export function identity(): Plugin {
  let root = '';
  let publicDir = '';
  const read = (): AppConfig => {
    const app: unknown = JSON.parse(readFileSync(path.join(root, 'app.json'), 'utf8'));
    const problems = validateApp(app);
    for (const { where, message } of problems) console.warn(`[app.json] ${where}: ${message}`);
    if (problems.some(({ level }) => level === 'error')) throw new Error('app.json tiene errores: están en los avisos de arriba.');
    return app as AppConfig;
  };
  return {
    name: 'identidad',
    configResolved(config) {
      ({ root, publicDir } = config);
    },
    transformIndexHtml(html, { path: page }) {
      // El visor tiene su propia página.
      if (page !== PAGE) return;
      const app = read();
      return { html: html.replace(/<html lang="[^"]*"/, () => `<html lang="${app.lang ?? 'es'}"`), tags: headTags(app) };
    },
    async generateBundle() {
      const app = read();
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(manifestOf(app), null, 2) });
      for (const [fileName, source] of await drawIcons(app, publicDir)) this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const file = (request.url ?? '').split('?')[0]!.slice(1);
        if (file !== 'manifest.webmanifest' && !file.startsWith('iconos/')) return next();
        try {
          const app = read();
          const manifest = file === 'manifest.webmanifest';
          const body = manifest ? JSON.stringify(manifestOf(app)) : (await drawIcons(app, publicDir)).get(file);
          if (body === undefined) return next();
          response.setHeader('Content-Type', manifest ? 'application/manifest+json' : 'image/png');
          response.setHeader('Cache-Control', 'no-store');
          response.end(body);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

/** Iconos que solo pide el sistema al instalar: no hacen falta para jugar sin conexión. */
const INSTALL_ONLY = /^iconos\/(?!icono-192\.png)/;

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
      const levels = Object.fromEntries(index.games.map(({ id }) => [id, levelFiles(id, json(`games/${id}/game.json`))]));
      const built = Object.keys(bundle).filter((file) => file !== 'index.html' && !INSTALL_ONLY.test(file));
      const hash = (file: string) => `sha256-${createHash('sha256').update(read(file)).digest('base64')}`;
      const files = Object.fromEntries([...built, ...assetsToCache(index, packs, levels)].map((file) => [file, hash(file)]));
      // La página se pide por su carpeta, sin nombre de fichero.
      writeFileSync(path.join(outDir, 'sw.js'), workerScript(readFileSync(source, 'utf8'), { './': hash('index.html'), ...files }));
    },
  };
}
