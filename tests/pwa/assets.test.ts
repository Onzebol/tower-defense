import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ArtPack } from '../../src/engine/render/art';
import { assetsToCache, workerScript } from '../../src/pwa/assets';

const pack: ArtPack = {
  id: 'p',
  name: 'P',
  towers: { arco: { image: 'arco.png', turret: { image: 'arquero.png' } } },
  props: { pino: { image: 'pino.png' } },
};

describe('assetsToCache', () => {
  it('da los juegos, sus paquetes de arte y todas sus imágenes', () => {
    expect(assetsToCache({ games: [{ id: 'uno', art: ['p'] }] }, { 'uno/p': pack }).sort()).toEqual([
      'games/index.json',
      'games/uno/art/p/arco.png',
      'games/uno/art/p/arquero.png',
      'games/uno/art/p/art.json',
      'games/uno/art/p/pino.png',
      'games/uno/game.json',
    ]);
  });

  it('un juego añadido al índice aparece sin tocar nada más', () => {
    expect(assetsToCache({ games: [{ id: 'uno' }, { id: 'dos' }] }, {})).toEqual(['games/index.json', 'games/uno/game.json', 'games/dos/game.json']);
  });
});

/** Un navegador de mentira: ejecuta el service worker y guarda lo que haría el de verdad. */
function browser() {
  const stores = new Map<string, Map<string, string>>();
  const network = new Map<string, string>();
  const requests: string[] = [];
  const open = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      match: async (key: string) => store.get(key),
      put: async (key: string, value: string) => void store.set(key, value),
    };
  };
  const caches = {
    open: async (name: string) => open(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };
  const fetch = async (request: string | { url: string }) => {
    const url = typeof request === 'string' ? request : request.url;
    requests.push(url);
    if (!network.has(url)) throw new Error(`sin conexión: ${url}`);
    return network.get(url)!;
  };
  class Request {
    readonly method = 'GET';
    constructor(readonly url: string) {}
  }

  const start = (script: string) => {
    const listeners = new Map<string, (event: unknown) => void>();
    let skipped = false;
    const self = {
      registration: { scope: 'https://casa.es/juego/' },
      location: { origin: 'https://casa.es' },
      clients: { claim: async () => {} },
      skipWaiting: async () => void (skipped = true),
      addEventListener: (name: string, listener: (event: unknown) => void) => listeners.set(name, listener),
    };
    new Function('self', 'caches', 'fetch', 'Request', script)(self, caches, fetch, Request);
    const run = async (name: string, data: object = {}) => {
      let result: unknown;
      const keep = (value: unknown) => void (result = value);
      listeners.get(name)!({ waitUntil: keep, respondWith: keep, ...data });
      return await result;
    };
    const get = (url: string, mode = 'cors') => run('fetch', { request: { url, mode, method: 'GET' } });
    return { run, get, skipped: () => skipped };
  };
  return { stores, network, requests, start };
}

describe('el service worker', () => {
  const source = readFileSync(new URL('../../src/pwa/sw.js', import.meta.url), 'utf8');
  const base = 'https://casa.es/juego/';
  const script = (files: Record<string, string>) => workerScript(source, files);

  async function installed() {
    const page = browser();
    page.network.set(base, 'página 1').set(`${base}a.js`, 'a').set(`${base}b.png`, 'b');
    const worker = page.start(script({ './': 'h1', 'a.js': 'ha', 'b.png': 'hb' }));
    await worker.run('install');
    await worker.run('activate');
    page.requests.length = 0;
    return { page, worker };
  }

  it('sin conexión sirve lo guardado, con cualquier dirección de la partida', async () => {
    const { page, worker } = await installed();
    page.network.clear();
    expect(await worker.get(`${base}a.js`)).toBe('a');
    expect(await worker.get(`${base}?game=almenas&level=la-aldea`, 'navigate')).toBe('página 1');
    expect(page.requests).toEqual([]);
  });

  it('no toca lo que no es suyo', async () => {
    const { worker } = await installed();
    expect(await worker.get('https://casa.es/otra-cosa/a.js')).toBeUndefined();
    expect(await worker.get(`${base}suelto.txt`)).toBeUndefined();
  });

  it('la versión nueva solo descarga lo que cambia, espera su turno y borra la anterior', async () => {
    const { page, worker } = await installed();
    page.stores.set('de-otro-proyecto', new Map());
    page.network.set(base, 'página 2');
    const next = page.start(script({ './': 'h2', 'a.js': 'ha', 'b.png': 'hb' }));
    await next.run('install');
    expect(page.requests).toEqual([base]);
    expect(next.skipped()).toBe(false);
    // Mientras espera, manda la de antes.
    expect(await worker.get(base, 'navigate')).toBe('página 1');

    await next.run('message', { data: 'update' });
    expect(next.skipped()).toBe(true);
    await next.run('activate');
    expect(await next.get(base, 'navigate')).toBe('página 2');
    expect(await next.get(`${base}a.js`)).toBe('a');
    expect(page.stores.size).toBe(2);
    expect(page.stores.has('de-otro-proyecto')).toBe(true);
  });

  it('si falla una descarga, no se instala a medias', async () => {
    const page = browser();
    page.network.set(base, 'página');
    await expect(page.start(script({ './': 'h', 'a.js': 'ha' })).run('install')).rejects.toThrow('sin conexión');
  });
});

it('el manifiesto permite instalar el juego', () => {
  const folder = new URL('../../public/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', folder), 'utf8'));
  expect(manifest).toMatchObject({ start_url: './', scope: './', display: 'standalone', lang: 'es' });
  for (const { src, sizes } of manifest.icons) {
    expect(existsSync(new URL(src, folder)), src).toBe(true);
    const png = readFileSync(new URL(src, folder));
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, src).toBe(sizes);
  }
  expect(manifest.icons.map(({ sizes }: { sizes: string }) => sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(manifest.icons.some(({ purpose }: { purpose?: string }) => purpose === 'maskable')).toBe(true);
});
