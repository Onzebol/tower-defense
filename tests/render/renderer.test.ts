import { describe, expect, it } from 'vitest';
import { Game } from '../../src/engine/core/game';
import type { AttackDef, GameDefinition } from '../../src/engine/core/types';
import type { ArtEffects, EnemyArt, LoadedArt, ProjectileArt, TowerArt } from '../../src/engine/render/art';
import { DURATION, END_DELAY } from '../../src/engine/render/effects';
import { Renderer } from '../../src/engine/render/renderer';
import { toGrid } from '../../src/engine/core/isometric';
import { toScreen } from '../../src/engine/render/view';

const definition: GameDefinition = {
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 1000, startingLives: 10 },
  towers: { torre: { name: 'Torre', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 10, speed: 1, reward: 5 } },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      map: {
        cols: 8,
        rows: 4,
        layout: ['A.......', '........', '...A....', '........'],
        legend: { A: { terrain: 'ground', prop: 'arbol' } },
        paths: { a: [[-1, 1], [7, 1]], b: [[0, 1], [0, 3], [7, 3], [7, 1]] },
      },
      waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
    },
  ],
};

/** El mismo mapa con otra entrada, abajo. */
const twoEntrances = structuredClone(definition);
twoEntrances.levels[0]!.map.paths.b = [[0, 3], [7, 3], [7, 1]];

/** Lienzo de mentira: apunta cada llamada a su contexto. */
class FakeCanvas {
  width = 0;
  height = 0;
  readonly calls: { name: string; args: unknown[] }[] = [];
  private readonly context = new Proxy({} as Record<string, unknown>, {
    get: (values, name: string) =>
      name in values ? values[name] : (...args: unknown[]) => void this.calls.push({ name, args }),
    set: (values, name: string, value) => ((values[name] = value), true),
  });
  getContext() {
    return this.context;
  }
  count(name: string) {
    return this.calls.filter((call) => call.name === name).length;
  }
  texts() {
    return this.calls.filter((call) => call.name === 'fillText').map((call) => call.args[0]);
  }
}

function setup(art?: LoadedArt, def = definition) {
  const game = new Game(def, 'uno');
  const canvas = new FakeCanvas();
  const backgrounds: FakeCanvas[] = [];
  const createCanvas = () => {
    const created = new FakeCanvas();
    backgrounds.push(created);
    return created as unknown as HTMLCanvasElement;
  };
  const renderer = new Renderer(canvas as unknown as HTMLCanvasElement, game, art, createCanvas);
  return { game, canvas, renderer, backgrounds };
}

describe('Renderer', () => {
  it('señala la entrada por la que viene la siguiente oleada, hasta que se lanza', () => {
    const { game, canvas, renderer } = setup(undefined, twoEntrances);
    renderer.resize(800, 400);
    const marks = () => {
      canvas.calls.length = 0;
      renderer.render();
      const { x, y } = toScreen(renderer.view!, 0.5, 1.5);
      return canvas.calls.filter(({ name, args }) => name === 'translate' && args[0] === x && args[1] === y).length;
    };
    expect(marks()).toBe(1);
    game.startNextWave();
    expect(marks()).toBe(0);
  });

  it('el paquete puede quitar ese aviso', () => {
    const { canvas, renderer } = setup({ pack: { id: 'p', name: 'P', effects: { incoming: false } }, images: new Map(), problems: [] }, twoEntrances);
    renderer.resize(800, 400);
    renderer.render();
    const { x, y } = toScreen(renderer.view!, 0.5, 1.5);
    expect(canvas.calls.filter(({ name, args }) => name === 'translate' && args[0] === x && args[1] === y)).toEqual([]);
  });

  it('un enemigo con un efecto se tiñe del color de su tipo, y sin él vuelve a pintarse como siempre', () => {
    const image = { naturalWidth: 10, naturalHeight: 10 } as HTMLImageElement;
    const { game, renderer, backgrounds } = setup({ pack: { id: 'p', name: 'P', enemies: { peon: { image: 'a.png' } }, statuses: { frío: '#0af' } }, images: new Map([['a.png', image]]), problems: [] });
    renderer.resize(800, 400);
    const enemy = game.spawn('peon');
    const tints = () => backgrounds.filter((made) => (made.getContext() as Record<string, unknown>).globalCompositeOperation === 'source-atop');
    renderer.render();
    expect(tints()).toHaveLength(0);
    enemy.statuses = [{ effect: { type: 'frío', duration: 1, speedFactor: 0.5 }, by: null as never, left: 1 }];
    renderer.render();
    renderer.render();
    // Se guarda: no se vuelve a teñir en cada fotograma.
    expect(tints()).toHaveLength(1);
    expect((tints()[0]!.getContext() as Record<string, unknown>).fillStyle).toBe('#0af');
    enemy.statuses = [];
    const before = backgrounds.length;
    renderer.render();
    expect(backgrounds).toHaveLength(before);
  });

  it('una torre mejorada con dibujo para su nivel no lleva marcas', () => {
    const image = { naturalWidth: 10, naturalHeight: 10 } as HTMLImageElement;
    const towers = { torre: { image: 'a.png', levels: [{ image: 'a.png' }, { image: 'b.png' }] } };
    const { game, canvas, renderer } = setup({ pack: { id: 'p', name: 'P', towers }, images: new Map([['a.png', image], ['b.png', image]]), problems: [] });
    renderer.resize(800, 400);
    const tower = game.build('torre', 2, 0)!;
    tower.level = 1;
    renderer.render();
    expect(canvas.count('arc')).toBe(0);
    // Para el siguiente no hay dibujo: vuelven las marcas.
    tower.level = 2;
    renderer.render();
    expect(canvas.count('arc')).toBe(2);
  });

  it('una torre mejorada lleva una marca por mejora', () => {
    const { game, canvas, renderer } = setup();
    renderer.resize(800, 400);
    const tower = game.build('torre', 2, 0)!;
    renderer.render();
    expect(canvas.count('arc')).toBe(0);
    tower.level = 2;
    renderer.render();
    expect(canvas.count('arc')).toBe(2);
  });

  it('ajusta el lienzo al tamaño y a la densidad', () => {
    const { canvas, renderer } = setup();
    renderer.resize(800, 400, 2);
    expect([canvas.width, canvas.height]).toEqual([1600, 800]);
    expect(renderer.view).toMatchObject({ cell: 200, density: 2 });
  });

  it('actualiza la densidad aunque el lienzo mida lo mismo: el puntero depende de ella', () => {
    const { renderer } = setup();
    renderer.resize(800, 400, 2);
    renderer.resize(1600, 800, 1);
    expect(renderer.view?.density).toBe(1);
  });

  it('dibuja tantas torres y enemigos como hay, y una sola meta aunque la compartan dos caminos', () => {
    const { game, canvas, renderer } = setup();
    renderer.resize(800, 400);
    game.build('torre', 2, 0);
    game.build('torre', 4, 0);
    for (let i = 0; i < 3; i++) game.spawn('peon');
    renderer.render();
    const texts = canvas.texts();
    expect(texts.filter((text) => text === 'T')).toHaveLength(2);
    expect(texts.filter((text) => text === 'P')).toHaveLength(3);
    expect(texts.filter((text) => text === '★')).toHaveLength(1);
  });

  it('no cambia el estado de la partida', () => {
    const { game, renderer } = setup();
    renderer.resize(400, 800);
    game.build('torre', 2, 0);
    game.spawn('peon').health = 3;
    game.step(0.1);
    const { enemies, towers, projectiles, money, lives, time } = game;
    const before = structuredClone({ enemies, towers, projectiles, money, lives, time });
    renderer.render({ range: { x: 2.5, y: 0.5, range: 2 } });
    expect({ enemies, towers, projectiles, money: game.money, lives: game.lives, time: game.time }).toEqual(before);
  });

  it('pinta la barra de vida solo de los heridos', () => {
    const { game, canvas, renderer } = setup();
    renderer.resize(800, 400);
    game.spawn('peon');
    renderer.render();
    const without = canvas.count('fillRect');
    game.spawn('peon').health = 5;
    canvas.calls.length = 0;
    renderer.render();
    expect(canvas.count('fillRect')).toBe(without + 2);
  });

  it('el círculo de alcance mide lo que el alcance, en casillas', () => {
    const { canvas, renderer } = setup();
    renderer.resize(800, 400);
    renderer.render({ range: { x: 2.5, y: 0.5, range: 2 } });
    expect(canvas.calls.filter((call) => call.name === 'arc').map((call) => call.args.slice(0, 3))).toEqual([[250, 50, 200]]);
  });

  it('al colocar enseña las casillas libres y, sobre la elegida, la torre con su alcance', () => {
    const { game, canvas, renderer } = setup(undefined, twoEntrances);
    renderer.resize(800, 400);
    game.build('torre', 2, 0);
    const draw = (cell: [number, number] | null, valid = true) => {
      canvas.calls.length = 0;
      renderer.render({ placing: { towerId: 'torre', cell, valid } });
      return { towers: canvas.texts().filter((text) => text === 'T').length, ranges: canvas.count('arc'), cells: canvas.count('fillRect') };
    };
    // 32 casillas menos 17 de camino, 2 adornos y 1 torre.
    expect(draw(null)).toEqual({ towers: 1, ranges: 0, cells: 12 });
    expect(draw([4, 0])).toEqual({ towers: 2, ranges: 1, cells: 13 });
    // Si no vale, la casilla se marca pero no hay vista previa.
    expect(draw([3, 1], false)).toEqual({ towers: 1, ranges: 0, cells: 13 });
  });

  it('el fondo se pinta una vez y se rehace solo al cambiar de tamaño', () => {
    const { renderer, backgrounds } = setup();
    renderer.resize(800, 400);
    renderer.render();
    renderer.render();
    renderer.resize(800, 400);
    renderer.render();
    expect(backgrounds).toHaveLength(1);
    renderer.resize(400, 800);
    renderer.render();
    expect(backgrounds).toHaveLength(2);
  });

  describe('con un paquete de arte', () => {
    const image = (name: string) => ({ name, naturalWidth: 100, naturalHeight: 200 }) as unknown as HTMLImageElement;
    const files = ['torre', 'torreta', 'peon', 'arbol', 'castillo', 'flecha', 'hierba'];
    const art: LoadedArt = {
      problems: [],
      images: new Map(files.map((name) => [`${name}.png`, image(name)])),
      pack: {
        id: 'p',
        name: 'P',
        terrain: { ground: { image: 'hierba.png' } },
        towers: { torre: { image: 'torre.png', turret: { image: 'torreta.png', rotate: true } } },
        enemies: { peon: { image: 'peon.png', flip: true, shadow: true, anchor: [0.5, 1] } },
        projectiles: { '*': { image: 'flecha.png', rotate: true } },
        props: { arbol: { image: 'arbol.png' } },
        goal: { image: 'castillo.png' },
      },
    };
    /** Qué imágenes se han pintado en el lienzo, siguiendo cada copia escalada hasta su original. */
    const painted = (canvas: FakeCanvas) =>
      canvas.calls
        .filter(({ name }) => name === 'drawImage')
        .map(({ args }) => (args[0] as FakeCanvas).calls.find(({ name }) => name === 'drawImage')?.args[0])
        .flatMap((source) => (source && 'name' in (source as object) ? [(source as { name: string }).name] : []));

    it('cada cosa se pinta con su imagen y no queda ninguna forma', () => {
      const { game, canvas, renderer, backgrounds } = setup(art);
      renderer.resize(800, 400);
      game.build('torre', 2, 0);
      game.spawn('peon');
      renderer.render();
      expect(painted(canvas).filter((name) => name !== 'hierba').sort()).toEqual(['arbol', 'arbol', 'castillo', 'peon', 'torre', 'torreta']);
      expect(canvas.texts()).toEqual([]);
      expect(backgrounds[0]!.count('drawImage')).toBe(32);
    });

    it('la torreta gira hacia su objetivo y se queda ahí cuando lo pierde', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const tower = game.build('torre', 4, 0)!;
      const turn = () => {
        canvas.calls.length = 0;
        renderer.render();
        return canvas.calls.filter(({ name }) => name === 'rotate').map(({ args }) => args[0]);
      };
      // Sin haber apuntado nunca se queda como está dibujada.
      expect(turn()).toEqual([]);
      const enemy = game.spawn('peon');
      enemy.x = tower.x;
      enemy.y = tower.y + 1;
      tower.target = enemy;
      expect(turn()).toEqual([Math.PI / 2]);
      tower.target = null;
      expect(turn()).toEqual([Math.PI / 2]);
    });

    it('sin nadie a tiro, la torreta mira al enemigo que viene, si puede dispararle', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const tower = game.build('torre', 6, 0)!;
      const turn = () => {
        canvas.calls.length = 0;
        renderer.render();
        return canvas.calls.filter(({ name }) => name === 'rotate').map(({ args }) => args[0]);
      };
      const enemy = game.spawn('peon');
      let allowed = false;
      game.hooks.filter('canTarget', () => allowed);
      expect(turn()).toEqual([]);
      allowed = true;
      expect(turn()).toEqual([Math.atan2(enemy.y - tower.y, enemy.x - tower.x)]);
      expect(tower.target).toBeNull();
    });

    it('cambia de objetivo girando poco a poco, y en pausa se queda quieta', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const tower = game.build('torre', 4, 0)!;
      const enemy = game.spawn('peon');
      const aim = (dx: number, dy: number) => {
        Object.assign(enemy, { x: tower.x + dx, y: tower.y + dy });
        tower.target = enemy;
        canvas.calls.length = 0;
        renderer.render();
        return canvas.calls.find(({ name }) => name === 'rotate')?.args[0] as number;
      };
      expect(aim(0, 1)).toBeCloseTo(Math.PI / 2);
      expect(aim(-1, 0)).toBeCloseTo(Math.PI / 2);
      game.time += 0.05;
      const turning = aim(-1, 0);
      expect(turning).toBeGreaterThan(Math.PI / 2);
      expect(turning).toBeLessThan(Math.PI);
      game.time += 1;
      expect(Math.cos(aim(-1, 0))).toBeCloseTo(-1);
    });

    it('tras un rato sin objetivo, también gira poco a poco hacia el siguiente', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const tower = game.build('torre', 4, 0)!;
      const enemy = game.spawn('peon');
      const angle = () => {
        canvas.calls.length = 0;
        renderer.render();
        return canvas.calls.find(({ name }) => name === 'rotate')?.args[0] as number;
      };
      Object.assign(enemy, { x: tower.x, y: tower.y + 1 });
      tower.target = enemy;
      angle();
      tower.target = null;
      game.time += 5;
      angle();
      Object.assign(enemy, { x: tower.x - 1, y: tower.y });
      tower.target = enemy;
      game.time += 0.05;
      expect(angle()).toBeLessThan(Math.PI * 0.8);
    });

    it('al disparar, la torreta retrocede y vuelve a su sitio', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const tower = game.build('torre', 4, 0)!;
      const enemy = game.spawn('peon');
      Object.assign(enemy, { x: tower.x + 1, y: tower.y });
      tower.target = enemy;
      /** La torreta es lo único que gira: su sitio es el del `translate` anterior. */
      const place = () => {
        canvas.calls.length = 0;
        renderer.render();
        const at = canvas.calls.findIndex(({ name }) => name === 'rotate');
        const before = canvas.calls.slice(0, at === -1 ? undefined : at).filter(({ name }) => name === 'translate');
        return before.map(({ args }) => args[0] as number);
      };
      const still = place();
      game.hooks.emit('towerFired', tower, enemy);
      expect(Math.min(...place().map((x, i) => x - still[i]!))).toBeLessThan(-5);
      game.time += 1;
      expect(place()).toEqual(still);
    });

    it('con fotogramas de disparo, la pieza los recorre y no retrocede', () => {
      const turret = { image: 'torreta.png', angles: 5, frames: 3, shot: [0.2, 0.6] };
      const { game, canvas, renderer } = setup({ ...art, pack: { ...art.pack, towers: { torre: { image: 'torre.png', turret } } } });
      renderer.resize(800, 400);
      const tower = game.build('torre', 4, 0)!;
      const enemy = game.spawn('peon');
      Object.assign(enemy, { x: tower.x, y: tower.y + 1 });
      tower.target = enemy;
      const sources = () => {
        canvas.calls.length = 0;
        renderer.render();
        const copies = canvas.calls.filter(({ name }) => name === 'drawImage').map(({ args }) => args[0] as FakeCanvas);
        const cut = copies.map((copy) => copy.calls.find(({ name }) => name === 'drawImage')?.args ?? []);
        return cut.filter(([source]) => (source as { name?: string })?.name === 'torreta').map(([, x, y]) => [Math.round((x as number) / (100 / 3)), (y as number) / 40]);
      };
      const places = () => canvas.calls.filter(({ name }) => name === 'translate').map(({ args }) => args);
      expect(sources()).toEqual([[0, 4]]);
      const still = places();
      game.hooks.emit('towerFired', tower, enemy);
      expect(sources()).toEqual([[1, 4]]);
      expect(places()).toEqual(still);
      game.time += 0.3;
      expect(sources()).toEqual([[2, 4]]);
      game.time += 0.4;
      expect(sources()).toEqual([[0, 4]]);
    });

    it('sabe cuánto sobresale de su casilla la torre más alta, con su pieza', () => {
      const headroom = (torre: TowerArt) => setup({ ...art, pack: { ...art.pack, towers: { torre } } }).renderer.headroom;
      // Las imágenes de prueba son el doble de altas que de anchas.
      expect(headroom({ image: 'torre.png' })).toBeCloseTo(0.5);
      expect(headroom({ image: 'torre.png', anchor: [0.5, 1] })).toBeCloseTo(1.5);
      expect(headroom({ image: 'torre.png', turret: { image: 'torreta.png', offset: [0, -1] } })).toBeCloseTo(1.5);
      expect(headroom({ image: 'torre.png', size: 0.3 })).toBe(0);
      expect(setup().renderer.headroom).toBe(0);
    });

    it('con ese margen, el mapa baja lo que haga falta', () => {
      const { renderer } = setup(art);
      renderer.resize(800, 450, 1, renderer.headroom);
      expect(renderer.view).toMatchObject({ cell: 100, originY: 50 });
    });

    describe('un proyectil', () => {
      /** Dónde se pinta la flecha, y hacia dónde apunta, tras andar `advance` casillas hacia el objetivo, que está a `dx`, `dy`. */
      const arrow = (muzzle: { height: number; reach: number } | undefined, advance: number, [dx, dy]: [number, number] = [2, 0]) => {
        const towers = { torre: { image: 'torre.png', ...(muzzle && { muzzle }) } };
        const { game, canvas, renderer } = setup({ ...art, pack: { ...art.pack, towers } });
        renderer.resize(800, 400);
        const tower = game.build('torre', 4, 0)!;
        const target = { x: tower.x + dx, y: tower.y + dy };
        const step = advance / Math.hypot(dx, dy);
        game.projectiles.push({ id: 99, tower, attack: tower.stats.attack, x: tower.x + dx * step, y: tower.y + dy * step, target: null, targetX: target.x, targetY: target.y, done: false });
        renderer.render();
        const [x, y] = canvas.calls.filter(({ name }) => name === 'translate').at(-1)!.args as [number, number];
        const angle = (canvas.calls.filter(({ name }) => name === 'rotate').at(-1)?.args[0] as number | undefined) ?? 0;
        return { x: x / 100 - tower.x, y: y / 100 - tower.y, angle };
      };

      it('sin `muzzle` va del centro de la torre al del objetivo', () => {
        expect(arrow(undefined, 1)).toEqual({ x: 1, y: 0, angle: 0 });
      });

      it.each([
        ['arqueros', { height: 1.17, reach: 0.3 }],
        ['mago', { height: 1.38, reach: 0.4 }],
      ])('con el enemigo justo encima, el de «%s» no vuela al revés', (_, muzzle) => {
        for (const advance of [0, 0.5, 0.99]) {
          const { x, y, angle } = arrow(muzzle, advance, [0, -1]);
          expect(angle).toBeCloseTo(-Math.PI / 2);
          expect(x).toBeCloseTo(0);
          expect(y).toBeCloseTo(-1.35);
        }
      });

      it('con `muzzle` sale del arma, y apunta hacia donde baja', () => {
        const muzzle = { height: 1, reach: 0.5 };
        const start = arrow(muzzle, 0);
        expect(start.x).toBeCloseTo(0.5);
        expect(start.y).toBeCloseTo(-1);
        const near = arrow(muzzle, 1.999);
        expect(near.x).toBeCloseTo(2, 1);
        expect(Math.atan2(near.y - start.y, near.x - start.x)).toBeCloseTo(start.angle, 1);
        expect(start.angle).toBeGreaterThan(0.2);
      });
    });

    it('la miniatura de una torre lleva también su torreta, y sin dibujo no hay miniatura', () => {
      const { renderer } = setup(art);
      const icon = renderer.towerIcon('torre', 40) as unknown as FakeCanvas;
      expect(painted(icon)).toEqual(['torre', 'torreta']);
      expect(setup().renderer.towerIcon('torre', 40)).toBeNull();
    });

    it('enemyIcon es su dibujo de perfil, o nada si el paquete no lo tiene', () => {
      const { renderer } = setup(art);
      expect(painted(renderer.enemyIcon('peon', 30) as unknown as FakeCanvas)).toEqual(['peon']);
      expect(setup().renderer.enemyIcon('peon', 30)).toBeNull();
    });

    it('la barra de vida va por encima del dibujo, aunque sea alto', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const enemy = game.spawn('peon');
      enemy.health = 5;
      renderer.render();
      const bar = canvas.calls.find(({ name }) => name === 'fillRect')!;
      // Casillas de 100 px: el dibujo mide 200 de alto y se apoya en los pies.
      expect(bar.args[1] as number).toBeLessThan(enemy.y * 100 - 200);
    });

    it('un enemigo hacia la izquierda se pinta en espejo', () => {
      const { game, canvas, renderer } = setup(art);
      renderer.resize(800, 400);
      const enemy = game.spawn('peon');
      renderer.render();
      expect(canvas.count('scale')).toBe(0);
      enemy.dirX = -1;
      renderer.render();
      expect(canvas.count('scale')).toBe(1);
      Object.assign(enemy, { dirX: 0, dirY: 1 });
      renderer.render();
      expect(canvas.count('scale')).toBe(2);
    });

    describe('con un dibujo para cada dirección', () => {
      const peon = { image: 'peon.png', flip: true, up: { image: 'espalda.png', frames: 2 }, down: { image: 'frente.png' } };
      const views = (enemy: EnemyArt, files = ['peon', 'espalda', 'frente']): LoadedArt => ({
        problems: [],
        images: new Map(files.map((name) => [`${name}.png`, image(name)])),
        pack: { id: 'p', name: 'P', enemies: { peon: enemy } },
      });
      /** Lo que se pinta de un enemigo que avanza en cada dirección del mapa, una tras otra. */
      const walk = (loaded: LoadedArt, directions: [number, number][], [width, height] = [800, 400]) => {
        const { game, canvas, renderer } = setup(loaded);
        renderer.resize(width!, height!);
        const enemy = game.spawn('peon');
        return directions.map(([dirX, dirY]) => {
          Object.assign(enemy, { dirX, dirY });
          canvas.calls.length = 0;
          renderer.render();
          return [...painted(canvas), ...(canvas.count('scale') > 0 ? ['espejo'] : [])].join(' ');
        });
      };
      const [right, down, left, up]: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

      it('elige el de su dirección, y de frente o de espaldas nunca va en espejo', () => {
        expect(walk(views(peon), [right!, down!, left!, down!, up!])).toEqual(['peon', 'frente', 'peon espejo', 'frente', 'espalda']);
      });

      it('la dirección es la de la pantalla, también con la vista traspuesta', () => {
        expect(walk(views(peon), [right!, down!, left!, up!], [400, 800])).toEqual(['frente', 'peon', 'espalda', 'peon espejo']);
      });

      it('sin una vista, o sin su imagen, sigue de perfil hacia el último lado', () => {
        const { up: _, ...noBack } = peon;
        expect(walk(views(noBack), [left!, up!, down!])).toEqual(['peon espejo', 'peon espejo', 'frente']);
        expect(walk(views(peon, ['peon', 'espalda']), [left!, down!, up!])).toEqual(['peon espejo', 'peon espejo', 'espalda']);
      });

      it('anda con los fotogramas de la vista que toca', () => {
        const { game, canvas, renderer } = setup(views(peon));
        renderer.resize(800, 400);
        Object.assign(game.spawn('peon'), { dirX: 0, dirY: -1, traveled: 0.6 });
        renderer.render();
        const copy = canvas.calls.filter(({ name }) => name === 'drawImage').at(-1)!.args[0] as FakeCanvas;
        // El segundo de dos fotogramas, en una imagen de 100 de ancho.
        expect(copy.calls.find(({ name }) => name === 'drawImage')!.args.slice(1, 5)).toEqual([50, 0, 50, 200]);
      });
    });
  });

  it('antes de saber su tamaño no pinta nada', () => {
    const { canvas, renderer } = setup();
    renderer.render();
    expect(canvas.calls).toEqual([]);
  });
});

describe('la explosión de un ataque con área', () => {
  const SPLASH = 1.5;
  const scene = (areaDamage: boolean, { splash = SPLASH, blast = false } = {}) => {
    const def = { ...definition, mechanics: { areaDamage } };
    const game = new Game(def, 'uno');
    const canvas = new FakeCanvas();
    const image = { name: 'explosion', naturalWidth: 400, naturalHeight: 100 } as unknown as HTMLImageElement;
    const art: LoadedArt = {
      pack: { id: 'p', name: 'P', projectiles: { bala: { shape: 'circle', ...(blast && { blast: { image: 'explosion.png', frames: 4 } }) } } },
      images: new Map([['explosion.png', image]]),
      problems: [],
    };
    const renderer = new Renderer(canvas as unknown as HTMLCanvasElement, game, art, () => new FakeCanvas() as unknown as HTMLCanvasElement);
    renderer.resize(800, 400);
    const tower = game.build('torre', 4, 0)!;
    const attack = { damage: 1, projectile: 'bala', splash };
    game.hooks.emit('impact', { tower, attack, x: 3, y: 2, target: null });
    const draw = () => {
      canvas.calls.length = 0;
      renderer.render();
      return canvas.calls;
    };
    return { game, draw };
  };
  const rings = (calls: FakeCanvas['calls']) => calls.filter(({ name }) => name === 'arc').map(({ args }) => args.slice(0, 3));

  it('sin dibujo es un anillo que crece hasta el radio del área y desaparece', () => {
    const { game, draw } = scene(true);
    game.time += DURATION.blast * 0.5;
    const [[x, y, half]] = rings(draw()) as [[number, number, number]];
    expect([x, y]).toEqual([300, 200]);
    game.time += DURATION.blast * 0.499;
    const [[, , full]] = rings(draw()) as [[number, number, number]];
    expect(half).toBeLessThan(full);
    expect(full).toBeCloseTo(SPLASH * 100, 0);
    game.time += DURATION.blast;
    expect(rings(draw())).toEqual([]);
  });

  it('con dibujo mide el doble del radio, y en pausa no avanza', () => {
    const { game, draw } = scene(true, { blast: true });
    const image = () => {
      const { args } = draw().filter(({ name }) => name === 'drawImage').at(-1)!;
      const cut = (args[0] as FakeCanvas).calls.find(({ name }) => name === 'drawImage')!.args;
      return { box: args.slice(1), frame: (cut[1] as number) / 100 };
    };
    expect(image()).toEqual({ box: [-150, -150, 300, 300], frame: 0 });
    expect(image().frame).toBe(0);
    game.time += DURATION.blast * 0.6;
    expect(image().frame).toBe(2);
  });

  it('no sale con la mecánica apagada ni en un ataque sin área', () => {
    expect(rings(scene(false).draw())).toEqual([]);
    expect(rings(scene(true, { splash: 0 }).draw())).toEqual([]);
  });
});

describe('un mapa isométrico', () => {
  const scene = () => {
    const [level] = definition.levels;
    const def: GameDefinition = { ...definition, levels: [{ ...level!, map: { view: 'isometrica', cols: 5, rows: 9, paths: { a: [[0, 0], [1, 2]] } } }] };
    const game = new Game(def, 'uno');
    const canvas = new FakeCanvas();
    const renderer = new Renderer(canvas as unknown as HTMLCanvasElement, game, undefined, () => new FakeCanvas() as unknown as HTMLCanvasElement);
    renderer.resize(800, 500);
    return { game, canvas, renderer, view: renderer.view! };
  };
  const moves = (canvas: FakeCanvas) => canvas.calls.filter(({ name }) => name === 'translate').map(({ args }) => args);

  it('pone de pie cada torre y cada enemigo en su sitio, sin inclinarlos', () => {
    const { game, canvas, renderer, view } = scene();
    expect(view.frame).not.toBeNull();
    const tower = game.build('torre', ...toGrid(5, [2, 4]))!;
    renderer.render();
    const { x, y } = toScreen(view, tower.x, tower.y);
    expect(moves(canvas)).toContainEqual([x, y]);
    expect(canvas.count('transform')).toBe(0);
  });

  it('el alcance y las casillas se pintan inclinados, como el suelo', () => {
    const { canvas, renderer, view } = scene();
    renderer.render({ range: { x: 4.5, y: 0.5, range: 2 } });
    const [slant] = canvas.calls.filter(({ name }) => name === 'transform').map(({ args }) => args as number[]);
    const [a, b, c, d, e, f] = slant!;
    const [cx, cy, radius] = canvas.calls.find(({ name }) => name === 'arc')!.args as [number, number, number];
    const center = toScreen(view, 4.5, 0.5);
    expect(a! * cx + c! * cy + e!).toBeCloseTo(center.x);
    expect(b! * cx + d! * cy + f!).toBeCloseTo(center.y);
    // Un punto del borde, dos columnas más allá.
    const edge = toScreen(view, 6.5, 0.5);
    expect(a! * (cx + radius) + c! * cy + e!).toBeCloseTo(edge.x);
    renderer.render({ placing: { towerId: 'torre', cell: null, valid: false } });
    expect(canvas.count('transform')).toBe(2);
  });
});

describe('la textura del suelo', () => {
  const pieces = (span?: number) => {
    const hierba = { name: 'hierba', naturalWidth: 512, naturalHeight: 512 } as unknown as HTMLImageElement;
    const art: LoadedArt = {
      pack: { id: 'p', name: 'P', terrain: { ground: { image: 'hierba.png', ...(span && { span }) } } },
      images: new Map([['hierba.png', hierba]]),
      problems: [],
    };
    const { renderer, backgrounds } = setup(art);
    renderer.resize(800, 400);
    renderer.render();
    // [x, y, ancho, alto] del trozo, y dónde va.
    return backgrounds[0]!.calls.filter(({ name }) => name === 'drawImage').map(({ args }) => args.slice(1) as number[]);
  };

  it('que cubre varias casillas pinta en cada una su trozo, y se repite', () => {
    const cells = pieces(3);
    expect(cells).toHaveLength(8 * 4);
    expect(cells[0]).toEqual([0, 0, 100, 100, 0, 0, 100, 100]);
    expect(cells[1]).toEqual([100, 0, 100, 100, 100, 0, 100, 100]);
    expect(cells[3]).toEqual([0, 0, 100, 100, 300, 0, 100, 100]);
    expect(cells[8 * 2 + 4]).toEqual([100, 200, 100, 100, 400, 200, 100, 100]);
  });

  it('sin decir cuántas, cabe entera en cada casilla', () => {
    expect(new Set(pieces().map((cell) => String(cell.slice(0, 4))))).toEqual(new Set(['0,0,100,100']));
  });
});

it('un enemigo que aún está entrando no se ve fuera del mapa, y a los de dentro no se les recorta', () => {
  const { game, canvas, renderer } = setup();
  // Sobra sitio a los lados: el mapa va de 100 a 900.
  renderer.resize(1000, 400);
  const enemy = game.spawn('peon');
  renderer.render();
  expect(canvas.calls.filter(({ name }) => name === 'rect').map(({ args }) => [args[0], args[2]])).toEqual([[100, 800]]);
  expect(canvas.count('clip')).toBe(1);
  canvas.calls.length = 0;
  enemy.x = 4.5;
  renderer.render();
  expect(canvas.count('clip')).toBe(0);
});

it('uno que entra por arriba tampoco se ve fuera del mapa', () => {
  const { game, canvas, renderer } = setup();
  // Sobra sitio arriba y abajo: el mapa va de 100 a 500.
  renderer.resize(800, 600);
  Object.assign(game.spawn('peon'), { x: 2.5, y: -0.4 });
  renderer.render();
  expect(canvas.calls.filter(({ name }) => name === 'rect').map(({ args }) => args)).toEqual([[0, 100, 800, 400]]);
});

describe('los efectos de la partida', () => {
  const scene = (effects?: ArtEffects, attack: Partial<AttackDef> = {}, projectiles?: Record<string, ProjectileArt>) => {
    const def = structuredClone(definition);
    Object.assign(def.towers.torre!.attack, { projectile: 'bala', ...attack });
    const game = new Game(def, 'uno');
    const canvas = new FakeCanvas();
    const made: FakeCanvas[] = [];
    const pack = { id: 'p', name: 'P', ...(effects && { effects }), ...(projectiles && { projectiles }) };
    const renderer = new Renderer(canvas as unknown as HTMLCanvasElement, game, { pack, images: new Map(), problems: [] }, () => {
      made.push(new FakeCanvas());
      return made.at(-1) as unknown as HTMLCanvasElement;
    });
    renderer.resize(800, 400);
    const enemy = Object.assign(game.spawn('peon'), { x: 3.5, y: 1.5 });
    const tower = game.build('torre', 4, 0)!;
    const draw = (sinceEnd = 0) => {
      canvas.calls.length = 0;
      renderer.render({ sinceEnd });
      return structuredClone(canvas.calls.map(({ name, args }) => [name, args.filter((arg) => typeof arg === 'number')]));
    };
    const hit = () => game.hooks.emit('impact', { tower, attack: def.towers.torre!.attack, x: enemy.x, y: enemy.y, target: enemy });
    /** Los textos que ha llegado a pintar, cada uno en su lienzo. */
    const texts = () => made.flatMap((each) => each.texts());
    /** Dónde sale el último texto. */
    const textAt = () => draw().filter(([name]) => name === 'drawImage').at(-1)![1] as number[];
    return { game, renderer, enemy, draw, hit, texts, textAt };
  };

  it('una baja sube lo cobrado, y en pausa se queda quieta', () => {
    const { game, enemy, draw, texts, textAt } = scene();
    const quiet = draw();
    game.hooks.emit('enemyKilled', enemy, null, 7);
    const first = textAt();
    expect(texts()).toEqual(['+7']);
    expect(textAt()).toEqual(first);
    game.time += DURATION.kill / 2;
    expect(textAt()[1]).toBeLessThan(first[1]!);
    expect(texts()).toEqual(['+7']);
    game.time += DURATION.kill;
    expect(draw()).toEqual(quiet);
  });

  it('una vida perdida lo dice, también pegada al borde del mapa', () => {
    const { game, enemy, texts, textAt } = scene();
    Object.assign(enemy, { x: 8.5, y: -0.5 });
    game.hooks.emit('enemyLeaked', enemy);
    const [x, y, width] = textAt() as [number, number, number];
    expect(texts()).toContain('−1 ♥');
    expect(x + (width ?? 0)).toBeLessThanOrEqual(800);
    expect(y).toBeGreaterThanOrEqual(0);
  });

  it('un impacto destella un momento', () => {
    const { game, draw, hit } = scene();
    const quiet = draw();
    hit();
    expect(draw().length).toBeGreaterThan(quiet.length);
    game.time += DURATION.hit;
    expect(draw()).toEqual(quiet);
  });

  it('el estilo apaga los que no quiere', () => {
    const { game, enemy, draw, hit, texts } = scene({ hit: false, kill: false, leak: false, beam: false }, { delivery: 'instant' });
    const quiet = draw();
    hit();
    game.hooks.emit('enemyKilled', enemy, null, 7);
    game.hooks.emit('enemyLeaked', enemy);
    expect(draw()).toEqual(quiet);
    expect(texts()).toEqual([]);
  });

  it('un impacto directo pinta su rayo, aunque ya no esté la torre', () => {
    const { game, draw, hit } = scene({ hit: false }, { delivery: 'instant' });
    const quiet = draw().length;
    hit();
    expect(draw().length).toBeGreaterThan(quiet);
    game.time += DURATION.beam;
    expect(draw().length).toBe(quiet);
  });

  it('con la partida acabada siguen hasta su final, aunque su tiempo se haya parado', () => {
    const { game, enemy, draw } = scene();
    const quiet = draw(0);
    game.hooks.emit('enemyLeaked', enemy);
    game.phase = 'lost';
    const first = draw(0);
    expect(first).not.toEqual(quiet);
    const later = draw(DURATION.leak / 2);
    expect(later).not.toEqual(quiet);
    expect(later).not.toEqual(first);
    expect(draw(END_DELAY)).toEqual(quiet);
  });

  it('la ventana del final espera a que acabe el más largo', () => {
    expect(END_DELAY).toBeGreaterThanOrEqual(Math.max(...Object.values(DURATION)));
    expect(END_DELAY).toBeLessThan(2);
  });
});
