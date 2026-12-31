import { describe, expect, it } from 'vitest';
import type { ArtPack } from '../../src/engine/render/art';
import { artChoices, chooseArt, enemyView, facesLeft, projectileSprite, terrainArt, towerSprite } from '../../src/engine/render/look';
import { fitView, screenDirection } from '../../src/engine/render/view';

const pack: ArtPack = {
  id: 'p',
  name: 'P',
  terrain: { agua: { color: '#00f' } },
  towers: { arco: { image: 'a.png', levels: [{ image: 'a0.png' }, { image: 'a1.png' }] }, mago: { image: 'm.png' } },
  projectiles: { flecha: { image: 'f.png' } },
};

it('towerSprite da el aspecto del nivel si existe, y si no el principal', () => {
  expect(towerSprite(pack, 'arco', 1)?.image).toBe('a1.png');
  expect(towerSprite(pack, 'arco', 5)?.image).toBe('a.png');
  expect(towerSprite(pack, 'mago', 1)?.image).toBe('m.png');
  expect(towerSprite(pack, 'otra', 0)).toBeUndefined();
});

it('terrainArt usa el terreno, después el comodín y por último el de reserva', () => {
  expect(terrainArt(pack, 'agua')).toEqual({ color: '#00f' });
  const reserve = terrainArt(pack, 'ground');
  expect(reserve.colors).toHaveLength(2);
  expect(terrainArt(pack, 'lava').color).toMatch(/^hsl/);
  const wild: ArtPack = { ...pack, terrain: { ...pack.terrain, '*': { color: '#111' } } };
  expect(terrainArt(wild, 'lava')).toEqual({ color: '#111' });
  expect(terrainArt(wild, 'agua')).toEqual({ color: '#00f' });
});

it('projectileSprite usa la clave, después el comodín y por último nada', () => {
  expect(projectileSprite(pack, 'flecha')?.image).toBe('f.png');
  expect(projectileSprite(pack, 'bala')).toBeUndefined();
  expect(projectileSprite(pack, undefined)).toBeUndefined();
  const wild: ArtPack = { ...pack, projectiles: { ...pack.projectiles, '*': { shape: 'circle' } } };
  expect(projectileSprite(wild, 'bala')).toEqual({ shape: 'circle' });
  expect(projectileSprite(wild, undefined)).toEqual({ shape: 'circle' });
});

describe('hacia dónde mira un enemigo', () => {
  it('en vertical conserva la última dirección horizontal', () => {
    expect(facesLeft(-1, false)).toBe(true);
    expect(facesLeft(0, true)).toBe(true);
    expect(facesLeft(1, true)).toBe(false);
    expect(facesLeft(0, false)).toBe(false);
  });

  it('se decide en pantalla: con la vista traspuesta, subir en el mapa es ir a la izquierda', () => {
    const wide = fitView({ width: 800, height: 400, cols: 8, rows: 4 });
    const tall = fitView({ width: 400, height: 800, cols: 8, rows: 4 });
    expect(screenDirection(wide, 0, -1)).toEqual({ x: 0, y: -1 });
    expect(screenDirection(tall, 0, -1)).toEqual({ x: -1, y: 0 });
    expect(facesLeft(screenDirection(tall, 0, -1).x, false)).toBe(true);
    expect(facesLeft(screenDirection(tall, -1, 0).x, false)).toBe(false);
  });
});

describe('qué vista de un enemigo se pinta', () => {
  it('de espaldas al subir, de frente al bajar y de perfil a los lados', () => {
    expect(enemyView({ x: 0, y: -1 })).toBe('up');
    expect(enemyView({ x: 0, y: 1 })).toBe('down');
    expect(enemyView({ x: 1, y: 0 })).toBe('side');
    expect(enemyView({ x: -1, y: 0 })).toBe('side');
  });

  it('en diagonal manda el eje mayor y, si empatan o está quieto, el perfil', () => {
    expect(enemyView({ x: 0.3, y: 0.9 })).toBe('down');
    expect(enemyView({ x: -0.9, y: -0.3 })).toBe('side');
    expect(enemyView({ x: 0.7, y: -0.7 })).toBe('side');
    expect(enemyView({ x: 0, y: 0 })).toBe('side');
  });
});

describe('chooseArt', () => {
  it('sin pedir nada, el primero del juego; sin paquetes, las formas', () => {
    expect(chooseArt(['dibujos', 'militar'], null)).toEqual({ id: 'dibujos', missing: false });
    expect(chooseArt([], null)).toEqual({ id: 'formas', missing: false });
  });

  it('respeta el que se pide, también las formas', () => {
    expect(chooseArt(['dibujos', 'militar'], 'militar')).toEqual({ id: 'militar', missing: false });
    expect(chooseArt(['dibujos'], 'formas')).toEqual({ id: 'formas', missing: false });
  });

  it('uno que no existe cae al primero, y lo dice', () => {
    expect(chooseArt(['dibujos'], 'x')).toEqual({ id: 'dibujos', missing: true });
    expect(chooseArt([], 'x')).toEqual({ id: 'formas', missing: true });
  });

  it('las formas siempre se pueden elegir', () => {
    expect(artChoices(['dibujos'])).toEqual(['dibujos', 'formas']);
  });
});
