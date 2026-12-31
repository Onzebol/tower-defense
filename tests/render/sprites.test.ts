import { describe, expect, it } from 'vitest';
import type { LoadedArt, SpriteDef } from '../../src/engine/render/art';
import { bobOffset, orient, placeImage, SpritePainter, type Fallback } from '../../src/engine/render/sprites';

const LEFT = Math.PI;

describe('placeImage', () => {
  it('el ancho es `size` casillas y el alto sale de la proporción', () => {
    expect(placeImage({ size: 1 }, 128, 160, 64)).toEqual({ x: -32, y: -40, width: 64, height: 80 });
    expect(placeImage({}, 100, 100, 50)).toMatchObject({ width: 50, height: 50 });
    expect(placeImage({ size: 2.5 }, 100, 50, 40)).toMatchObject({ width: 100, height: 50 });
  });

  it('con `frame`, la proporción es la del recorte', () => {
    expect(placeImage({ frame: [10, 20, 30, 60] }, 500, 100, 40)).toMatchObject({ width: 40, height: 80 });
  });

  it('con `frames`, mide lo que un fotograma de la tira', () => {
    expect(placeImage({ frames: 4 }, 400, 200, 50)).toMatchObject({ width: 50, height: 100 });
  });

  it('`anchor` es el punto que cae sobre la posición', () => {
    const { x, y } = placeImage({ anchor: [0.5, 0.8] }, 128, 160, 64);
    expect([x, y]).toEqual([-32, -64]);
  });
});

describe('orient', () => {
  it('`flip` voltea solo al ir hacia la izquierda', () => {
    expect(orient({ flip: true }, { left: true })).toEqual({ angle: 0, mirror: true });
    expect(orient({ flip: true }, { left: false })).toEqual({ angle: 0, mirror: false });
    expect(orient({}, { left: true }).mirror).toBe(false);
  });

  it('si el dibujo ya mira a la izquierda, se voltea al revés', () => {
    expect(orient({ flip: true, facing: 180 }, { left: true }).mirror).toBe(false);
    expect(orient({ flip: true, facing: 180 }, { left: false }).mirror).toBe(true);
  });

  it('`rotate` gira la dirección menos `facing`', () => {
    expect(orient({ rotate: true }, { angle: LEFT }).angle).toBeCloseTo(Math.PI);
    expect(orient({ rotate: true, facing: -90 }, { angle: 0 }).angle).toBeCloseTo(Math.PI / 2);
    expect(orient({ facing: -90 }, { angle: LEFT }).angle).toBe(0);
    // Sin dirección se queda como está dibujado.
    expect(orient({ rotate: true, facing: -90 }, {}).angle).toBe(0);
  });
});

it('bobOffset sube y baja con lo andado, y nunca hunde el dibujo', () => {
  expect(bobOffset({}, 3.3)).toBe(0);
  expect(bobOffset({ bob: 0.1 }, 0)).toBeCloseTo(0);
  const offsets = Array.from({ length: 50 }, (_, i) => bobOffset({ bob: 0.1 }, i * 0.037));
  expect(Math.min(...offsets)).toBeGreaterThanOrEqual(-0.1);
  expect(Math.min(...offsets)).toBeLessThan(-0.09);
  expect(Math.max(...offsets)).toBeLessThanOrEqual(0);
});

/** Contexto de mentira: apunta las llamadas en orden. */
function fakeCanvas() {
  const calls: [name: string, ...args: unknown[]][] = [];
  const values: Record<string, unknown> = {};
  const context = new Proxy(values, {
    get: (_, name: string) => (name in values ? values[name] : (...args: unknown[]) => void calls.push([name, ...args])),
    set: (_, name: string, value) => ((values[name] = value), true),
  });
  const canvas = { width: 0, height: 0, getContext: () => context };
  return { canvas, calls, context: context as unknown as CanvasRenderingContext2D };
}

function setup() {
  const image = { naturalWidth: 128, naturalHeight: 160 } as HTMLImageElement;
  const art: LoadedArt = { pack: { id: 'p', name: 'P' }, images: new Map([['a.png', image], ['b.png', image]]), problems: [] };
  const created: ReturnType<typeof fakeCanvas>[] = [];
  const painter = new SpritePainter(art, () => {
    created.push(fakeCanvas());
    return created[created.length - 1]!.canvas as unknown as HTMLCanvasElement;
  });
  const screen = fakeCanvas();
  const only = (name: string) => screen.calls.filter((call) => call[0] === name);
  const draw = (sprite: SpriteDef | undefined, cell = 64, extra = {}) =>
    painter.draw(screen.context, sprite, fallback, { x: 100, y: 50, cell, ...extra });
  return { painter, screen, created, only, draw, image };
}

const fallback: Fallback = { shape: 'square', color: '#abc', size: 0.76, label: 'P' };

describe('SpritePainter', () => {
  it('pinta la imagen escalada en su sitio', () => {
    const { draw, only, created, image } = setup();
    draw({ image: 'a.png', anchor: [0.5, 0.8] });
    expect(only('translate')).toEqual([['translate', 100, 50]]);
    expect(only('drawImage')).toEqual([['drawImage', created[0]!.canvas, -32, -64, 64, 80]]);
    expect(created[0]!.canvas).toMatchObject({ width: 64, height: 80 });
    expect(created[0]!.calls).toContainEqual(['drawImage', image, 0, 0, 128, 160, 0, 0, 64, 80]);
  });

  it('reutiliza la imagen escalada al mismo tamaño, y crea otra si cambia', () => {
    const { draw, created, painter } = setup();
    const sprite = { image: 'a.png', flip: true };
    draw(sprite);
    draw(sprite, 64, { left: true });
    expect(created).toHaveLength(1);
    draw(sprite, 80);
    draw({ image: 'a.png', frame: [0, 0, 64, 80] });
    draw({ image: 'b.png' });
    expect(created).toHaveLength(4);
    painter.clear();
    draw(sprite, 80);
    expect(created).toHaveLength(5);
  });

  it('pinta cada sombra una vez y luego la copia, centrada', () => {
    const { painter, screen, only, created } = setup();
    painter.drawShadow(screen.context, 100, 50, 20);
    painter.drawShadow(screen.context, 200, 50, 20);
    expect(created).toHaveLength(1);
    expect(only('drawImage')).toEqual([['drawImage', created[0]!.canvas, 80, 42], ['drawImage', created[0]!.canvas, 180, 42]]);
  });

  it('voltea y gira el lienzo, no la imagen', () => {
    const { draw, only } = setup();
    draw({ image: 'a.png', flip: true }, 64, { left: true });
    expect(only('scale')).toEqual([['scale', -1, 1]]);
    draw({ image: 'a.png', rotate: true }, 64, { angle: 1 });
    expect(only('rotate')).toEqual([['rotate', 1]]);
  });

  it('recorta de la tira el fotograma que toca', () => {
    const { draw, created, image } = setup();
    draw({ image: 'a.png', frames: 4 }, 64, { step: 2 });
    expect(created[0]!.calls.find(([name]) => name === 'drawImage')?.slice(0, 6)).toEqual(['drawImage', image, 64, 0, 32, 160]);
  });

  it('con `angles`, cada fila es un ángulo: elige la suya y voltea las de la izquierda, sin girar el lienzo', () => {
    const { draw, created, only, image } = setup();
    const sprite = { image: 'a.png', angles: 5, frames: 2, rotate: true };
    const source = (i: number) => created[i]!.calls.find(([name]) => name === 'drawImage')?.slice(1, 6);
    draw(sprite, 64, { angle: 0, step: 1 });
    expect(source(0)).toEqual([image, 64, 64, 64, 32]);
    expect(only('scale')).toHaveLength(0);
    draw(sprite, 64, { angle: (3 * Math.PI) / 4 });
    expect(source(1)).toEqual([image, 0, 96, 64, 32]);
    expect(only('scale')).toEqual([['scale', -1, 1]]);
    // Sin haber apuntado, en diagonal hacia quien mira.
    draw(sprite);
    expect(created).toHaveLength(2);
    expect(only('rotate')).toHaveLength(0);
    expect(only('drawImage')[0]!.slice(2)).toEqual([-32, -16, 64, 32]);
  });

  it('`offset` mueve la pieza sin que el giro cambie su sitio', () => {
    const { draw, only } = setup();
    draw({ image: 'a.png', rotate: true, offset: [0.5, -0.25] }, 64, { angle: 1 });
    expect(only('translate')).toEqual([['translate', 132, 34]]);
  });

  it('pinta `over` encima, con la misma colocación', () => {
    const { draw, only } = setup();
    draw({ image: 'a.png', rotate: true, over: { image: 'b.png', size: 0.5 } }, 64, { angle: 1 });
    expect(only('drawImage').map((call) => call[4])).toEqual([64, 32]);
    expect(only('rotate')).toHaveLength(1);
    expect(only('save')).toHaveLength(1);
  });

  it('sin dibujo, o si su imagen no se cargó, pinta la forma de reserva con su inicial', () => {
    for (const sprite of [undefined, { image: 'perdida.png', size: 3 }]) {
      const { draw, only, screen } = setup();
      draw(sprite);
      expect(only('drawImage')).toHaveLength(0);
      expect(only('roundRect')[0]![3]).toBeCloseTo(0.76 * 64);
      expect(only('fillText').map((call) => call[1])).toEqual(['P']);
      expect(screen.calls.at(-1)).toEqual(['restore']);
    }
  });

  it('una forma del paquete lleva su color y su tamaño, sin inicial', () => {
    const { draw, only } = setup();
    draw({ image: 'perdida.png', shape: 'circle', size: 0.5, color: '#f00' });
    expect(only('arc')).toEqual([['arc', 0, 0, 16, 0, Math.PI * 2]]);
    expect(only('fillText')).toHaveLength(0);
  });

  it('la miniatura cuenta también con la pieza de encima', () => {
    const { painter, created } = setup();
    // La torre va de -1,25 a 0 de alto y la pieza, de -2,25 a -1: en total, 2,25.
    const over = { image: 'a.png', anchor: [0.5, 1] as [number, number], offset: [0, -1] as [number, number] };
    painter.icon({ image: 'a.png', anchor: [0.5, 1], over }, fallback, 90);
    expect(created[0]!.calls.find(([name]) => name === 'translate')).toEqual(['translate', 45, 90]);
    expect(created[0]!.calls.find(([name]) => name === 'drawImage')?.slice(4)).toEqual([40, 50]);
  });

  it('la miniatura encaja el dibujo entero en un cuadrado', () => {
    const { painter, created } = setup();
    const icon = painter.icon({ image: 'a.png', anchor: [0.5, 0.8] }, fallback, 100);
    expect(icon).toMatchObject({ width: 100, height: 100 });
    // El más alto manda: 100 de alto y 80 de ancho, centrado.
    const calls = created[0]!.calls;
    expect(calls.find(([name]) => name === 'translate')).toEqual(['translate', 50, 80]);
    expect(calls.find(([name]) => name === 'drawImage')?.slice(2)).toEqual([-40, -80, 80, 100]);
  });
});
