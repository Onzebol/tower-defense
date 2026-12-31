import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ArtPack } from '../../src/engine/render/art';
import { levelFiles } from '../../src/engine/core/levels';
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

  it('da también los niveles que van en su propio fichero', () => {
    const levels = { uno: levelFiles('uno', { levels: ['a', { id: 'escrito' }, 'b'] }) };
    expect(assetsToCache({ games: [{ id: 'uno' }] }, {}, levels)).toEqual([
      'games/index.json',
      'games/uno/game.json',
      'games/uno/levels/a.json',
      'games/uno/levels/b.json',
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
      keys: async () => [...store.keys()].map((url) => ({ url })),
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

  const start = (script: string, scope = 'https://casa.es/juego/') => {
    const listeners = new Map<string, (event: unknown) => void>();
    let skipped = false;
    const self = {
      registration: { scope },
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
    expect(await worker.get(`${base}?game=uno&level=dos`, 'navigate')).toBe('página 1');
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

  it('no borra lo de otro juego del mismo dominio, aunque esté dentro de su carpeta', async () => {
    const { page } = await installed();
    page.network.set('https://casa.es/', 'raíz');
    const root = page.start(script({ './': 'r1' }), 'https://casa.es/');
    await root.run('install');
    await root.run('activate');
    expect(page.stores.size).toBe(2);
  });

  it('aprovecha y borra su copia con el nombre antiguo, y no la de otro juego', async () => {
    const page = browser();
    page.stores.set('tower-defense-0123456789ab', new Map([[`${base}?h1`, 'página 1']]));
    page.stores.set('tower-defense-ba9876543210', new Map([['https://casa.es/otro/?h1', 'otra']]));
    const worker = page.start(script({ './': 'h1' }));
    await worker.run('install');
    expect(page.requests).toEqual([]);
    await worker.run('activate');
    expect(await worker.get(base, 'navigate')).toBe('página 1');
    expect([...page.stores.keys()].filter((name) => /-[0-9a-f]{12}$/.test(name))).toEqual(['tower-defense-ba9876543210']);
  });

  it('si falla una descarga, no se instala a medias', async () => {
    const page = browser();
    page.network.set(base, 'página');
    await expect(page.start(script({ './': 'h', 'a.js': 'ha' })).run('install')).rejects.toThrow('sin conexión');
  });
});
