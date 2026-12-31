import { describe, expect, it } from 'vitest';
import { fitView } from '../../src/engine/render/view';
import { layoutFor, SIDES } from '../../src/engine/ui/layout';

describe('layoutFor', () => {
  it('vertical en el móvil de pie', () => {
    expect(layoutFor(390, 844)).toBe('portrait');
    expect(layoutFor(720, 1000)).toBe('portrait');
  });

  it('horizontal compacta en el móvil tumbado: sobra ancho y falta alto', () => {
    expect(layoutFor(844, 390)).toBe('compact');
    expect(layoutFor(667, 375)).toBe('compact');
    expect(layoutFor(932, 499)).toBe('compact');
  });

  it('horizontal amplia en tableta y escritorio', () => {
    expect(layoutFor(1280, 720)).toBe('wide');
    expect(layoutFor(768, 1024)).toBe('wide');
    expect(layoutFor(932, 500)).toBe('wide');
  });

  it('casi cuadrada y pequeña, como un plegable, va en vertical', () => {
    expect(layoutFor(480, 480)).toBe('portrait');
  });
});

it('con las barras a los lados, a un mapa de 16×9 en 844×390 lo limita el alto y no el ancho', () => {
  const space = { width: 844 - SIDES.left - SIDES.right, height: 390, cols: 16, rows: 9 };
  expect(fitView(space)).toMatchObject({ cell: 41, transposed: false });
  // Con el margen para que no se corte el mago, la torre más alta de «Almenas».
  expect(fitView({ ...space, headroom: 1.26 })).toMatchObject({ cell: 38, transposed: false });
});
