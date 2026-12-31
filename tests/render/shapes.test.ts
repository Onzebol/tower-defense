import { describe, expect, it } from 'vitest';
import { colorFor, drawOrder, healthBar, initial } from '../../src/engine/render/shapes';
import { fitView } from '../../src/engine/render/view';

describe('colorFor', () => {
  const ids = ['arqueros', 'ballesta', 'mago', 'peon', 'jinete', 'caballero'];

  it('da siempre el mismo color para el mismo id', () => {
    for (const id of ids) expect(colorFor(id)).toBe(colorFor(id));
  });

  it('da colores que se distinguen a la vista para los ids del juego de ejemplo', () => {
    const hues = ids.map((id) => Number(/^hsl\((\d+) /.exec(colorFor(id))![1])).sort((a, b) => a - b);
    const gaps = hues.map((hue, i) => (hues[i + 1] ?? hues[0]! + 360) - hue);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(20);
  });
});

it('initial da la primera letra en mayúscula', () => {
  expect(initial('peón')).toBe('P');
  expect(initial(' ñu')).toBe('Ñ');
  expect(initial('')).toBe('?');
});

describe('drawOrder', () => {
  const a = { x: 5, y: 1 };
  const b = { x: 1, y: 2 };
  const c = { x: 3, y: 3 };

  it('ordena por posición vertical en pantalla, también con la vista traspuesta', () => {
    const wide = fitView({ width: 800, height: 400, cols: 8, rows: 4 });
    const tall = fitView({ width: 400, height: 800, cols: 8, rows: 4 });
    expect(tall.transposed).toBe(true);
    expect(drawOrder([c, a, b], wide)).toEqual([a, b, c]);
    expect(drawOrder([c, a, b], tall)).toEqual([b, c, a]);
  });

  it('en isométrica, tapa quien está más cerca de la esquina de abajo', () => {
    const view = fitView({ width: 800, height: 400, cols: 8, rows: 8, frame: { across: 5, down: 7 } });
    const [far, middle, near] = [{ x: 1, y: 1 }, { x: 0.5, y: 2.5 }, { x: 5, y: 0.5 }];
    expect(drawOrder([near, far, middle], view)).toEqual([far, middle, near]);
  });

  it('no cambia la lista que recibe', () => {
    const list = [c, a];
    drawOrder(list, fitView({ width: 800, height: 400, cols: 8, rows: 4 }));
    expect(list).toEqual([c, a]);
  });
});

describe('healthBar', () => {
  const bar = (health: number) => healthBar({ health, def: { health: 100 } });

  it('con la vida completa no hay barra', () => {
    expect(bar(100)).toBeNull();
  });

  it('da la fracción y un color por tramos', () => {
    expect([99, 50, 25, 10].map((health) => bar(health)?.fraction)).toEqual([0.99, 0.5, 0.25, 0.1]);
    const [high, middle, low] = [bar(51), bar(50), bar(25)].map((b) => b?.color);
    expect(new Set([high, middle, low]).size).toBe(3);
    expect(bar(99)?.color).toBe(high);
    expect(bar(26)?.color).toBe(middle);
    expect(bar(1)?.color).toBe(low);
  });
});
