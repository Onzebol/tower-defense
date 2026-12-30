import { describe, expect, it } from 'vitest';
import { Game } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import { Renderer } from '../../src/engine/render/renderer';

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
        paths: { a: [[-1, 1], [7, 1]], b: [[0, 3], [7, 3], [7, 1]] },
      },
      waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
    },
  ],
};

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

function setup() {
  const game = new Game(definition, 'uno');
  const canvas = new FakeCanvas();
  const backgrounds: FakeCanvas[] = [];
  const createCanvas = () => {
    const created = new FakeCanvas();
    backgrounds.push(created);
    return created as unknown as HTMLCanvasElement;
  };
  const renderer = new Renderer(canvas as unknown as HTMLCanvasElement, game, createCanvas);
  return { game, canvas, renderer, backgrounds };
}

describe('Renderer', () => {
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
    const { game, canvas, renderer } = setup();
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

  it('antes de saber su tamaño no pinta nada', () => {
    const { canvas, renderer } = setup();
    renderer.render();
    expect(canvas.calls).toEqual([]);
  });
});
