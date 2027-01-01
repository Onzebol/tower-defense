import { describe, expect, it } from 'vitest';
import { gridSize, rowLength, toGrid } from '../../src/engine/core/isometric';
import type { Cell } from '../../src/engine/core/types';
import { cellAt, fitView, fromScreen, screenDirection, toScreen, type Viewport } from '../../src/engine/render/view';

const fit = (width: number, height: number, extra: Partial<Viewport> = {}) =>
  fitView({ width, height, cols: 16, rows: 9, ...extra });

describe('fitView', () => {
  it('un mapa de 16×9 en 1280×720 da casillas de 80 px, sin trasponer', () => {
    expect(fit(1280, 720)).toMatchObject({ cell: 80, originX: 0, originY: 0, transposed: false });
  });

  it('centra el mapa en el espacio que sobra', () => {
    expect(fit(1480, 720)).toMatchObject({ cell: 80, originX: 100, originY: 0 });
    expect(fit(1280, 800)).toMatchObject({ cell: 80, originX: 0, originY: 40 });
  });

  it('en 390×688 se traspone y da casillas de 43 px', () => {
    // Traspuesto mide 9×16 casillas: 387×688 px.
    expect(fit(390, 688)).toMatchObject({ cell: 43, originX: 1, originY: 0, transposed: true });
  });

  it('un mapa cuadrado nunca se traspone', () => {
    for (const [width, height] of [[390, 844], [844, 390], [500, 500]] as const) {
      expect(fit(width, height, { cols: 10, rows: 10 }).transposed).toBe(false);
    }
  });

  it('un mapa más alto que ancho se traspone en una pantalla ancha', () => {
    expect(fit(1280, 720, { cols: 9, rows: 16 })).toMatchObject({ cell: 80, transposed: true });
  });

  it('el origen y el tamaño de casilla son enteros y el mapa cabe', () => {
    for (let width = 300; width < 1400; width += 37.3) {
      for (const height of [311.5, 640, 844, 1003]) {
        for (const density of [1, 1.25, 2]) {
          const view = fit(width, height, { density });
          for (const value of [view.cell, view.originX, view.originY]) expect(Number.isInteger(value)).toBe(true);
          const end = toScreen(view, 16, 9);
          expect(end.x).toBeLessThanOrEqual(view.width);
          expect(end.y).toBeLessThanOrEqual(view.height);
          expect(Math.min(view.originX, view.originY)).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('deja encima del mapa el margen que se le pide', () => {
    // 720 px para 9 filas y una más de margen.
    expect(fit(1280, 720, { headroom: 1 })).toMatchObject({ cell: 72, originX: 64, originY: 72 });
    expect(fit(390, 688, { headroom: 1 })).toMatchObject({ cell: 40, originY: 40, transposed: true });
  });

  it('si ya sobra alto, el margen no encoge ni descentra el mapa', () => {
    expect(fit(1280, 920, { headroom: 1 })).toEqual(fit(1280, 920));
  });

  it('con margen, el mapa y lo que sobresale caben siempre', () => {
    for (let height = 300; height < 1000; height += 41.7) {
      for (const width of [390, 844, 1280]) {
        const view = fit(width, height, { headroom: 1.26, density: 1.5 });
        const [across, down] = view.transposed ? [9, 16] : [16, 9];
        expect(view.originY).toBeGreaterThanOrEqual(1.26 * view.cell);
        expect(view.originY + down * view.cell).toBeLessThanOrEqual(view.height);
        expect(view.originX + across * view.cell).toBeLessThanOrEqual(view.width);
      }
    }
  });

  it('mide en píxeles del lienzo, con la densidad limitada a 2', () => {
    const double = fit(1280, 720, { density: 2 });
    expect(double).toMatchObject({ cell: 160, density: 2, width: 2560, height: 1440 });
    expect(fit(1280, 720, { density: 3 })).toEqual(double);
  });

  it('sin sitio donde dibujar no da casillas de tamaño 0', () => {
    const view = fit(0, 0);
    expect(view.cell).toBe(1);
    expect(cellAt(view, 5000, 5000)).toBeNull();
  });
});

describe('toScreen y cellAt', () => {
  const wide = fit(1290, 740);
  const tall = fit(390, 700);

  it('la trasposición intercambia los ejes', () => {
    expect(toScreen(wide, 2, 1)).toEqual({ x: 5 + 160, y: 10 + 80 });
    expect(toScreen(tall, 2, 1)).toEqual({ x: 1 + 43, y: 6 + 86 });
  });

  it('fromScreen deshace toScreen en cualquier punto, también en isométrica', () => {
    for (const frame of [undefined, { across: 9, down: 19 }]) {
      const size = frame ? gridSize(frame) : 6;
      const view = fitView({ width: 700, height: 500, cols: size, rows: size, ...(frame && { frame }) });
      const { x, y } = toScreen(view, 2.3, 1.8);
      const back = fromScreen(view, x, y);
      expect([back.x, back.y].map((n) => Number(n.toFixed(6)))).toEqual([2.3, 1.8]);
    }
  });

  it('cellAt deshace toScreen en todas las casillas', () => {
    expect([wide.transposed, tall.transposed]).toEqual([false, true]);
    for (const view of [wide, tall]) {
      for (let col = 0; col < 16; col++) {
        for (let row = 0; row < 9; row++) {
          const center = toScreen(view, col + 0.5, row + 0.5);
          expect(cellAt(view, center.x, center.y)).toEqual([col, row]);
        }
      }
    }
  });

  it('un punto en el margen da null, y los bordes son exactos', () => {
    expect(cellAt(wide, 4, 100)).toBeNull();
    expect(cellAt(wide, 100, 9)).toBeNull();
    expect(cellAt(wide, 5, 10)).toEqual([0, 0]);
    expect(cellAt(wide, 1284, 729)).toEqual([15, 8]);
    expect(cellAt(wide, 1285, 729)).toBeNull();
    expect(cellAt(wide, 1284, 730)).toBeNull();
    expect(cellAt(tall, 1 + 387, 100)).toBeNull();
    expect(cellAt(tall, 100, 6 + 688)).toBeNull();
  });
});

describe('vista isométrica', () => {
  const frame = { across: 9, down: 19 };
  const size = gridSize(frame);
  const iso = (width: number, height: number, extra: Partial<Viewport> = {}) => fitView({ width, height, cols: size, rows: size, frame, ...extra });
  const cells: Cell[] = [];
  for (let row = 0; row < frame.down; row++) for (let col = 0; col < rowLength(frame.across, row); col++) cells.push([col, row]);

  it('las casillas son rombos el doble de anchos que altos: las columnas bajan a la derecha y las filas a la izquierda', () => {
    const { colAxis, rowAxis } = iso(1280, 720);
    expect(colAxis.x / colAxis.y).toBeCloseTo(2);
    expect(rowAxis.x / rowAxis.y).toBeCloseTo(-2);
    expect(rowAxis.y).toBeCloseTo(colAxis.y);
  });

  it('las casillas enteras llenan un rectángulo, centrado y con su margen arriba', () => {
    for (const [width, height] of [[1280, 720], [844, 390], [390, 688]] as const) {
      for (const headroom of [0, 1.26]) {
        const view = iso(width, height, { headroom });
        const { x, y, width: across, height: down } = view.area;
        expect(x).toBeGreaterThanOrEqual(-1e-6);
        expect(x * 2 + across).toBeCloseTo(width);
        expect(y + down).toBeLessThanOrEqual(height + 1e-6);
        const corners = cells.flatMap((cell) => {
          const [col, row] = toGrid(frame.across, cell);
          return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => toScreen(view, col + dx!, row + dy!));
        });
        expect(Math.min(...corners.map((point) => point.x))).toBeCloseTo(x);
        expect(Math.max(...corners.map((point) => point.x))).toBeCloseTo(x + across);
        expect(Math.min(...corners.map((point) => point.y))).toBeCloseTo(y);
        expect(Math.max(...corners.map((point) => point.y))).toBeCloseTo(y + down);
        // El margen se cuenta desde media casilla sobre el centro, como en la vista rectangular.
        const [col, row] = toGrid(frame.across, [0, 0]);
        if (headroom > 0) expect(toScreen(view, col + 0.5, row + 0.5).y).toBeGreaterThanOrEqual((headroom + 0.5) * view.cell - 1e-6);
      }
    }
  });

  it('cellAt deshace toScreen en todas las casillas, y en las medias de los bordes da null', () => {
    const view = iso(1280, 720, { density: 1.5, headroom: 1 });
    for (const cell of cells) {
      const [col, row] = toGrid(frame.across, cell);
      for (const [dx, dy] of [[0.5, 0.5], [0.05, 0.05], [0.95, 0.05], [0.95, 0.95]] as const) {
        const { x, y } = toScreen(view, col + dx, row + dy);
        expect(cellAt(view, x, y)).toEqual([col, row]);
      }
    }
    const { x, y, width, height } = view.area;
    for (const [px, py] of [[x + 2, y + 2], [x + width - 2, y + 2], [x + width / 2 + view.colAxis.x, y + 1], [x + 2, y + height - 2]] as const) {
      expect(cellAt(view, px, py)).toBeNull();
    }
  });

  it('las direcciones salen en diagonal', () => {
    const view = iso(1280, 720);
    const [right, down] = [screenDirection(view, 1, 0), screenDirection(view, 0, 1)];
    expect(right.y / right.x).toBeCloseTo(0.5);
    expect(down.y / down.x).toBeCloseTo(-0.5);
    expect(down.y).toBeGreaterThan(0);
  });
});
