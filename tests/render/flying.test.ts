import { describe, expect, it } from 'vitest';
import { Game } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import type { ArtPack, LoadedArt } from '../../src/engine/render/art';
import { Renderer } from '../../src/engine/render/renderer';

/** Casillas de 100 px. El murciélago y la torre tienen dibujo; mide una casilla y se apoya en su centro. */
const CELL = 100;

const definition = (flying: boolean): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 1000, startingLives: 10 },
  mechanics: { flying, areaDamage: true },
  towers: { torre: { name: 'Torre', cost: 50, range: 9, cooldown: 1, attack: { damage: 1, splash: 1, projectileSpeed: 1 } } },
  enemies: {
    ave: { name: 'Ave', health: 10, speed: 1, reward: 5, flying: true },
    peon: { name: 'Peón', health: 10, speed: 1, reward: 5 },
  },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 8, rows: 4, paths: { a: [[-1, 1], [7, 1]] } }, waves: [{ groups: [{ enemy: 'ave', count: 1 }] }] },
  ],
});

interface Drawn { image: unknown; x: number; y: number; alpha: number }

/** Apunta dónde queda el centro de cada imagen, con las traslaciones y la opacidad del momento. */
function recorder() {
  const drawn: Drawn[] = [];
  const bars: number[] = [];
  const canvas = (main: boolean) => {
    const self = { width: 0, height: 0 };
    let state = { x: 0, y: 0, globalAlpha: 1 };
    const stack: (typeof state)[] = [];
    const methods: Record<string, (...args: never[]) => unknown> = {
      save: () => stack.push({ ...state }),
      restore: () => (state = stack.pop() ?? state),
      translate: (x: number, y: number) => ((state.x += x), (state.y += y)),
      drawImage: (image: { source?: unknown }, x: number, y: number, width = 0, height = 0) => {
        if (main) drawn.push({ image, x: state.x + x + width / 2, y: state.y + y + height / 2, alpha: state.globalAlpha });
      },
      fillRect: (_x: number, y: number) => main && bars.push(y),
    };
    const context = new Proxy({} as Record<string, unknown>, {
      get: (values, name: string) => (name === 'globalAlpha' ? state.globalAlpha : (methods[name] ?? values[name] ?? (() => undefined))),
      set: (values, name: string, value) => (name === 'globalAlpha' ? (state.globalAlpha = value as number) : (values[name] = value), true),
    });
    return Object.assign(self, { getContext: () => context }) as unknown as HTMLCanvasElement;
  };
  return { drawn, bars, canvas };
}

function setup(flying: boolean, enemyArt: object = {}, muzzle?: { height: number; reach: number }) {
  const image = (name: string) => ({ name, naturalWidth: 10, naturalHeight: 10 }) as unknown as HTMLImageElement;
  const pack: ArtPack = {
    id: 'p',
    name: 'P',
    enemies: { ave: { image: 'ave.png', ...enemyArt }, peon: { image: 'peon.png' } },
    towers: { torre: { image: 'torre.png', ...(muzzle && { muzzle }) } },
    projectiles: { '*': { image: 'bala.png' } },
  };
  const names = ['ave.png', 'peon.png', 'torre.png', 'bala.png'];
  const art: LoadedArt = { pack, images: new Map(names.map((name) => [name, image(name)])), problems: [] };
  const { drawn, bars, canvas } = recorder();
  const game = new Game(definition(flying), 'uno');
  const renderer = new Renderer(canvas(true), game, art, () => canvas(false));
  renderer.resize(8 * CELL, 4 * CELL);
  const put = (id: string, x: number, y = 1.5) => Object.assign(game.spawn(id), { x, y, traveled: x + 0.5 });
  /** Lo que se pinta en un fotograma, sin el fondo. */
  const frame = () => {
    drawn.length = bars.length = 0;
    renderer.render();
    return drawn.slice(1);
  };
  return { game, put, frame, bars };
}

/** Altura sobre el suelo del dibujo que esté más arriba, en casillas. */
const above = (drawn: Drawn[], groundY: number) => groundY - Math.min(...drawn.map(({ y }) => y)) / CELL;

describe('dibujo de un enemigo volador', () => {
  it('con la mecánica apagada se pinta en el suelo y sin sombra', () => {
    const { put, frame } = setup(false, { altitude: 0.8 });
    put('ave', 4.5);
    const drawn = frame();
    expect(drawn).toHaveLength(1);
    expect(above(drawn, 1.5)).toBeCloseTo(0);
  });

  it('se pinta elevado, con la sombra en el suelo', () => {
    const { put, frame } = setup(true, { altitude: 0.8 });
    put('ave', 4.5);
    const [shadow, body, ...rest] = frame();
    expect(rest).toEqual([]);
    expect(body!.y).toBeCloseTo((1.5 - 0.8) * CELL);
    expect(shadow!.x).toBeCloseTo(4.5 * CELL, -2);
    expect(shadow!.y).toBeGreaterThan(1.2 * CELL);
  });

  it('sin `altitude` también vuela, y uno de tierra no', () => {
    const { put, frame } = setup(true);
    put('ave', 4.5);
    expect(above(frame(), 1.5)).toBeGreaterThan(0.3);
    const other = setup(true);
    other.put('peon', 4.5);
    expect(above(other.frame(), 1.5)).toBeCloseTo(0);
  });

  it('pasa por encima de torres y enemigos que están más abajo, y su sombra por debajo', () => {
    const { game, put, frame } = setup(true, { altitude: 0.8 });
    put('ave', 4.5);
    put('peon', 4.5, 1.6);
    game.build('torre', 4, 2);
    const drawn = frame();
    expect(drawn).toHaveLength(4);
    expect(drawn.at(-1)!.y).toBeCloseTo(0.7 * CELL);
    expect(drawn[0]!.y).toBeGreaterThan(1.2 * CELL);
  });

  it('la barra de vida sube con él', () => {
    const bar = (altitude: number) => {
      const { put, frame, bars } = setup(true, { altitude });
      put('ave', 4.5).health = 5;
      frame();
      return bars[0]!;
    };
    expect(bar(0.2) - bar(0.9)).toBeCloseTo(0.7 * CELL);
  });

  it('entra poco a poco en vez de aparecer de golpe', () => {
    const { put, frame } = setup(true);
    const enemy = put('ave', 0.2);
    const alpha = (traveled: number) => {
      enemy.traveled = traveled;
      return frame().at(-1)!.alpha;
    };
    expect(alpha(0.2)).toBeGreaterThan(0);
    expect(alpha(0.2)).toBeLessThan(alpha(0.5));
    expect(alpha(3)).toBe(1);
  });

  it.each([
    ['sin arma dibujada, a su sitio', undefined, 0.7],
    ['con ella, al cuerpo, como con los de tierra', { height: 1, reach: 0.3 }, 0.35],
  ])('el proyectil sube con él, también si muere antes: %s', (_, muzzle, height) => {
    const { game, put, frame } = setup(true, { altitude: 0.8 }, muzzle);
    const enemy = put('ave', 6.5);
    game.build('torre', 2, 2);
    game.hooks.filter('enemySpeed', () => 0);
    game.step(1 / 60);
    const [shot] = game.projectiles;
    Object.assign(shot!, { x: 6.499, y: 1.5 });
    const isShot = ({ image, x, y }: Drawn) => image === bala && Math.abs(x - 6.5 * CELL) < 1 && Math.abs(y - height * CELL) < 1;
    const bala = frame().at(-1)!.image;
    expect(frame().filter(isShot)).toHaveLength(1);
    shot!.target = null;
    enemy.alive = false;
    game.enemies.length = 0;
    expect(frame().filter(isShot)).toHaveLength(1);
  });
});
