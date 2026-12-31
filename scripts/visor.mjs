import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { IMAGE_FOLDERS, listImages } from './imagenes.mjs';

/**
 * Arranca el visor de animaciones e imágenes en un puerto libre y lo abre en
 * el navegador. Con `--sin-abrir`, solo da la dirección.
 */

const HOST = '127.0.0.1';
const root = fileURLToPath(new URL('..', import.meta.url));
const watched = IMAGE_FOLDERS.map((folder) => path.join(root, folder) + path.sep);

const visor = {
  name: 'visor',
  configureServer(server) {
    server.middlewares.use('/visor/imagenes.json', async (_request, response, next) => {
      try {
        const images = await listImages(root);
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('Cache-Control', 'no-store');
        response.end(JSON.stringify(images));
      } catch (error) {
        next(error);
      }
    });
    // Vite no recarga por lo que cambia en `public/` ni fuera del código.
    let timer;
    server.watcher.add(watched);
    server.watcher.on('all', (_event, file) => {
      if (!watched.some((folder) => path.normalize(file).startsWith(folder))) return;
      clearTimeout(timer);
      timer = setTimeout(() => server.ws.send({ type: 'full-reload' }), 150);
    });
  },
};

const port = await freePort();
const server = await createServer({
  root,
  plugins: [visor],
  server: { host: HOST, port, strictPort: true, open: process.argv.includes('--sin-abrir') ? false : '/visor.html' },
});
await server.listen();
console.log(`\n  Visor: http://${HOST}:${port}/visor.html\n  Para cerrarlo, Ctrl+C.\n`);

/** Un puerto al azar que nadie escucha: cada worktree puede tener abierto el suyo. */
async function freePort() {
  for (;;) {
    const candidate = 20000 + Math.floor(Math.random() * 40000);
    const free = await new Promise((resolve) => {
      const probe = net.createServer();
      probe.once('error', () => resolve(false));
      probe.listen(candidate, HOST, () => probe.close(() => resolve(true)));
    });
    if (free) return candidate;
  }
}
