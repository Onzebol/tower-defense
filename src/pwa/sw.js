/*
 * Service worker: guarda el juego entero para que funcione sin conexión.
 *
 * Al compilar se le ponen delante dos constantes (ver `workerScript`):
 * `VERSION` y `FILES`, con la huella de cada fichero. Lo guardado lleva la
 * huella en su clave, así que una versión nueva solo descarga lo que cambia.
 */
const { scope } = self.registration;
// Varios juegos pueden compartir dominio, uno por carpeta: cada uno, sus cachés.
// La almohadilla cierra el nombre: la de `/` no es el principio de la de `/otro/`.
const PREFIX = `tower-defense-${scope}#`;
const CACHE = PREFIX + VERSION;

const keyOf = (path) => `${new URL(path, scope).href}?${FILES[path]}`;

/** Las cachés de este juego, también las de cuando no llevaban su dirección en el nombre. */
async function ownCaches() {
  const own = [];
  for (const name of await caches.keys()) {
    if (name.startsWith(PREFIX)) own.push(name);
    else if (/^tower-defense-[0-9a-f]{12}$/.test(name)) {
      const saved = await (await caches.open(name)).keys();
      if (saved.some(({ url }) => url.startsWith(`${scope}?`))) own.push(name);
    }
  }
  return own;
}

self.addEventListener('install', (event) => event.waitUntil(save()));

async function save() {
  const older = await Promise.all((await ownCaches()).map((name) => caches.open(name)));
  const files = await Promise.all(
    Object.keys(FILES).map(async (path) => {
      const key = keyOf(path);
      for (const cache of older) {
        const saved = await cache.match(key);
        if (saved) return [key, saved];
      }
      return [key, await download(path)];
    }),
  );
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(([key, response]) => cache.put(key, response)));
}

async function download(path) {
  // `integrity`: justo después de publicar puede llegar aún el fichero de antes.
  // Entonces la instalación falla entera, y se repite en la siguiente visita.
  const request = new Request(new URL(path, scope).href, { cache: 'reload', integrity: FILES[path] });
  const response = await fetch(request);
  if (response.ok === false) throw new Error(`${path}: error ${response.status}`);
  return response;
}

self.addEventListener('activate', (event) => event.waitUntil(takeOver()));

async function takeOver() {
  const old = (await ownCaches()).filter((name) => name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

// La versión nueva espera a que el jugador la acepte: nunca corta una partida.
self.addEventListener('message', (event) => {
  if (event.data === 'update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request;
  const [address] = url.split(/[?#]/);
  if (method !== 'GET' || !address.startsWith(scope)) return;
  const path = address.slice(scope.length) || './';
  // El juego y el nivel van en los parámetros: la página es siempre la misma.
  const file = path === 'index.html' ? './' : path;
  if (Object.hasOwn(FILES, file) && (file !== './' || mode === 'navigate')) event.respondWith(serve(file, event.request));
});

async function serve(path, request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(keyOf(path))) ?? fetch(request);
}
