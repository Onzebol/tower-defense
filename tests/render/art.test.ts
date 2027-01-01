import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { imageFiles, loadArt, loadPack, packFiles, SHAPES_PACK, validateArt, type ArtPack } from '../../src/engine/render/art';

const game: GameDefinition = {
  id: 'g',
  name: 'G',
  rules: { startingMoney: 1, startingLives: 1 },
  towers: { arco: { name: 'Arco', cost: 1, range: 1, cooldown: 1, attack: { damage: 1, projectile: 'flecha' } } },
  enemies: { peon: { name: 'Peón', health: 1, speed: 1, reward: 1 } },
  levels: [
    {
      id: 'n',
      name: 'N',
      map: { cols: 2, rows: 1, legend: { T: { terrain: 'barro', prop: 'arbol' } }, paths: { p: [[0, 0], [1, 0]] } },
      waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
    },
  ],
};

const full: ArtPack = {
  id: 'dibujos',
  name: 'Dibujos',
  background: '#123',
  terrain: { ground: { colors: ['#7c5', '#7b4'] }, barro: { image: 'barro.png', frame: [0, 0, 64, 64] } },
  path: { image: 'tierra.png', width: 0.7 },
  towers: {
    arco: {
      image: 'base.png',
      size: 1.2,
      anchor: [0.5, 0.8],
      turret: { image: 'torreta.png', rotate: true, facing: -90 },
      levels: [{ image: 'base-2.png' }],
    },
  },
  enemies: { peon: { image: 'peon.png', flip: true, bob: 0.06, altitude: 0.8, over: { image: 'casco.png' }, up: { image: 'peon-espalda.png' }, down: { image: 'peon-frente.png' } } },
  projectiles: { flecha: { image: 'base.png' }, '*': { shape: 'circle', color: '#000' } },
  props: { arbol: { image: 'arbol.png', shadow: true } },
  goal: { image: 'castillo.png' },
  ui: { font: 'serif', colors: { panel: '#fff' }, radius: 8 },
  texts: { name: 'Otro', towers: { arco: { name: 'Láser' } } },
};

const errors = (pack: unknown) => validateArt(pack, game).filter(({ level }) => level === 'error');

describe('imageFiles', () => {
  it('encuentra todas las imágenes, también en turret, levels, over y las vistas, sin repetir', () => {
    expect([...imageFiles(full)].sort()).toEqual([
      'arbol.png',
      'barro.png',
      'base-2.png',
      'base.png',
      'casco.png',
      'castillo.png',
      'peon-espalda.png',
      'peon-frente.png',
      'peon.png',
      'tierra.png',
      'torreta.png',
    ]);
  });
});

describe('validateArt: statuses', () => {
  const game = { ...(JSON.parse(readFileSync(new URL('../fixtures/game.json', import.meta.url), 'utf8')) as GameDefinition) };
  const [tower] = Object.values(game.towers);
  tower!.attack.effects = [{ type: 'frío', duration: 1, speedFactor: 0.5 }];
  const problems = (statuses: unknown) => validateArt({ id: 'p', name: 'P', statuses }, game).map(({ level, where }) => [level, where]);

  it('un color por tipo de efecto; `*` vale para los demás', () => {
    expect(problems({ frío: '#6cf', '*': '#a0c' })).toEqual([]);
    expect(problems({ frío: 3 })).toEqual([['error', 'statuses.frío']]);
    expect(problems({ fuego: '#f00' })).toEqual([['note', 'statuses.fuego']]);
  });
});

describe('validateArt: textos de las mecánicas', () => {
  it('nombre y descripción de cada una', () => {
    const problems = (mechanics: unknown) => validateArt({ id: 'p', name: 'P', texts: { mechanics } }, game).map(({ level, where }) => [level, where]);
    expect(problems({ selling: { name: 'Reciclar', description: 'Desmonta una torre.' } })).toEqual([]);
    expect(problems('no')).toEqual([['error', 'texts.mechanics']]);
    expect(problems({ selling: { name: 3 } })).toEqual([['error', 'texts.mechanics.selling.name']]);
  });
});

describe('validateArt: efectos', () => {
  const problems = (part: object) => validateArt({ id: 'p', name: 'P', ...part }, game).map(({ level, where }) => [level, where]);

  it('un color por efecto, o `false` para quitarlo', () => {
    expect(problems({ effects: { hit: '#fff', beam: false, kill: '#fd4', leak: false, incoming: '#f00' } })).toEqual([]);
    expect(problems({ effects: { hit: true, kill: 3 } })).toEqual([['error', 'effects.hit'], ['error', 'effects.kill']]);
    expect(problems({ effects: { humo: '#fff' } })).toEqual([['note', 'effects.humo']]);
    expect(problems({ effects: 'no' })).toEqual([['error', 'effects']]);
  });

  it('el impacto de un proyectil es un color o un dibujo', () => {
    const hit = (value: unknown) => problems({ projectiles: { flecha: { image: 'a.png', hit: value } } });
    expect(hit('#b8f')).toEqual([]);
    expect(hit({ image: 'chispa.png', frames: 3 })).toEqual([]);
    expect(hit({})).toEqual([['error', 'projectiles.flecha.hit']]);
    expect(hit(3)).toEqual([['error', 'projectiles.flecha.hit']]);
  });
});

describe('validateArt', () => {
  it('acepta un paquete completo, uno vacío y el integrado de formas', () => {
    expect(validateArt(full, game)).toEqual([]);
    expect(validateArt({ id: 'x', name: 'X' }, game)).toEqual([]);
    expect(validateArt(SHAPES_PACK, game)).toEqual([]);
  });

  it('un dibujo sin image ni shape da error con su ruta', () => {
    const pack = { ...full, enemies: { peon: { size: 1, over: {} } }, towers: { arco: { image: 'a.png', levels: [{}] } } };
    const message = 'debe tener `image` o `shape`.';
    expect(errors(pack)).toEqual([
      { level: 'error', where: 'towers.arco.levels[0]', message },
      { level: 'error', where: 'enemies.peon', message },
      { level: 'error', where: 'enemies.peon.over', message },
    ]);
  });

  it('comprueba las vistas de espaldas y de frente de un enemigo', () => {
    const peon = { image: 'peon.png', up: { image: 'a.png', frames: 0 }, down: {} };
    expect(errors({ ...full, enemies: { peon } }).map(({ where }) => where)).toEqual(['enemies.peon.up.frames', 'enemies.peon.down']);
    expect(errors({ ...full, enemies: { peon: { image: 'peon.png', up: 'a.png' } } }).map(({ where }) => where)).toEqual(['enemies.peon.up']);
  });

  it('comprueba de dónde sale el disparo de una torre', () => {
    const where = (muzzle: unknown) => errors({ ...full, towers: { arco: { image: 'a.png', muzzle } } }).map((problem) => problem.where);
    expect(where({ height: 1, reach: 0.3 })).toEqual([]);
    expect(where({ height: -1 })).toEqual(['towers.arco.muzzle.height', 'towers.arco.muzzle.reach']);
    expect(where(1)).toEqual(['towers.arco.muzzle']);
  });

  it.each([[[0, 0, 10]], [[0, 0, 'a', 10]], [[0, 0, 0, 10]], ['0 0 1 1']])('un frame como %j da error', (frame) => {
    expect(errors({ ...full, goal: { image: 'a.png', frame } })).toEqual([
      { level: 'error', where: 'goal.frame', message: 'debe ser [x, y, ancho, alto], con ancho y alto mayores que 0.' },
    ]);
  });

  it.each([
    ['size', 0],
    ['anchor', [0.5]],
    ['flip', 'sí'],
    ['facing', null],
    ['shape', 'estrella'],
    ['color', 3],
    ['frames', 0],
    ['frames', 2.5],
    ['stride', 0],
    ['angles', 2],
    ['angles', 4.5],
    ['shot', 0.3],
    ['shot', []],
    ['shot', [0.5, 0.2]],
    // Sin `frames` solo hay un fotograma, el de reposo.
    ['shot', [0.2, 0.5]],
    ['offset', [1]],
  ])('un dibujo con %s = %j da error en ese campo', (key, value) => {
    expect(errors({ ...full, goal: { image: 'a.png', [key]: value } }).map(({ where }) => where)).toEqual([`goal.${key}`]);
  });

  it('señala terreno, camino, interfaz y textos mal escritos', () => {
    const pack = {
      id: 'x',
      name: 'X',
      terrain: { ground: {}, barro: { colors: ['#fff'], span: 0, shore: 3, shoreWidth: -1, corners: 'redondas' } },
      path: { width: 3 },
      ui: { colors: { panel: 1 } },
      texts: { enemies: { peon: { name: 2 } } },
    };
    expect(errors(pack).map(({ where }) => where)).toEqual([
      'terrain.ground',
      'terrain.barro.shore',
      'terrain.barro.colors',
      'terrain.barro.span',
      'terrain.barro.shoreWidth',
      'terrain.barro.corners',
      'path.width',
      'ui.colors.panel',
      'texts.enemies.peon.name',
    ]);
  });

  it('un color de la interfaz mal escrito, o que no existe, da una nota: el paquete sigue valiendo', () => {
    const problems = validateArt({ ...full, ui: { colors: { panel: 'rjo', acento: '#fff' } } }, game);
    expect(problems.map(({ level, where }) => [level, where])).toEqual([['note', 'ui.colors.panel'], ['note', 'ui.colors.acento']]);
  });

  it('comprueba los iconos de los marcadores y los nombres de los niveles', () => {
    const pack = { ...full, ui: { icons: { lives: {}, vidas: { image: 'a.png' }, wave: { image: 'b.png', frame: [1] } } }, texts: { levels: { n: { name: 3 }, otro: {} }, ui: { nada: 'x' } } };
    expect(validateArt(pack, game).map(({ level, where }) => [level, where])).toEqual([
      ['error', 'ui.icons.lives'],
      ['note', 'ui.icons.vidas'],
      ['error', 'ui.icons.wave.frame'],
      ['note', 'texts.ui.nada'],
      ['error', 'texts.levels.n.name'],
      ['note', 'texts.levels.otro'],
    ]);
  });

  it('un id que no existe en el juego da una nota, no un error', () => {
    const shape = { shape: 'circle' };
    const pack = {
      ...full,
      towers: { arkos: shape },
      enemies: { peonn: shape },
      projectiles: { bala: shape },
      props: { roca: shape },
      terrain: { ground: { color: '#fff' }, '*': { color: '#fff' }, lava: { color: '#f00' } },
    };
    expect(validateArt(pack, game)).toEqual(
      ['terrain.lava', 'towers.arkos', 'enemies.peonn', 'projectiles.bala', 'props.roca'].map((where) => ({
        level: 'note',
        where,
        message: 'no se usa: el juego no tiene ese id.',
      })),
    );
  });

  it('nunca lanza, tenga la forma que tenga', () => {
    for (const junk of [null, 3, 'x', [], {}]) {
      expect(errors(junk).length).toBeGreaterThan(0);
      for (const key of Object.keys(full)) expect(() => validateArt({ ...full, [key]: junk }, game)).not.toThrow();
    }
  });
});

describe('loadArt', () => {
  const image = async (url: string) => {
    if (url.includes('casco')) throw new Error('404');
    return `imagen ${url}`;
  };

  it('carga el paquete y sus imágenes desde su carpeta', async () => {
    const asked: string[] = [];
    const read = async (url: string) => (asked.push(url), full);
    const art = await loadArt('games/g/art/dibujos', game, read, image);
    expect(asked).toEqual(['games/g/art/dibujos/art.json']);
    expect(art.pack).toEqual(full);
    expect(art.images.get('peon.png')).toBe('imagen games/g/art/dibujos/peon.png');
  });

  it('una imagen que falla no rompe la carga: se avisa y falta solo esa', async () => {
    const art = await loadArt('a', game, async () => full, image);
    expect(art.images.has('casco.png')).toBe(false);
    expect(art.images.size).toBe(10);
    expect(art.problems).toEqual([
      { level: 'note', where: 'casco.png', message: 'no se ha podido cargar (404): se dibuja su forma de reserva.' },
    ]);
  });

  it('un paquete que no se descarga o tiene errores cae al de formas, y dice por qué', async () => {
    const lost = await loadArt('a', game, async () => Promise.reject(new Error('404')), image);
    expect(lost.pack).toBe(SHAPES_PACK);
    expect(lost.problems).toEqual([{ level: 'error', where: 'art.json', message: 'no se ha podido cargar (404).' }]);

    const broken = await loadArt('a', game, async () => ({ id: 'x' }), image);
    expect(broken.pack).toBe(SHAPES_PACK);
    expect(broken.images.size).toBe(0);
    expect(broken.problems.map(({ where }) => where)).toEqual(['name']);
  });
});

it('packFiles suma a las imágenes el fichero de letra', () => {
  const pack: ArtPack = { ...full, ui: { fontFile: 'letra.woff2', icons: { money: { image: 'moneda.png' } } } };
  expect([...packFiles(pack)]).toEqual(expect.arrayContaining(['letra.woff2', 'moneda.png', 'castillo.png']));
  expect(imageFiles(pack).has('letra.woff2')).toBe(false);
});

it('loadPack lee el estilo sin pedir imágenes, y con errores da el de formas', async () => {
  expect((await loadPack('x', game, async () => full)).pack).toEqual(full);
  const broken = await loadPack('x', game, async () => ({}));
  expect(broken.pack).toBe(SHAPES_PACK);
  expect(broken.problems.length).toBeGreaterThan(0);
});
