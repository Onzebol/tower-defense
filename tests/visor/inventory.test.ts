import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { imageFiles, SHAPES_PACK, type ArtPack } from '../../src/engine/render/art';
import { imageUses, labelOf, missingArt } from '../../src/visor/inventory';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../public/games/almenas/${path}`, import.meta.url), 'utf8'));
const almenas: GameDefinition = read('game.json');
const dibujos: ArtPack = read('art/dibujos/art.json');

describe('imageUses', () => {
  it('no se deja ninguna imagen del paquete', () => {
    expect(new Set(imageUses(dibujos).map(({ file }) => file))).toEqual(imageFiles(dibujos));
  });

  it('dice dónde se usa cada una y cuántos fotogramas tiene', () => {
    const pack: ArtPack = {
      id: 'p',
      name: 'P',
      path: { image: 'tierra.png' },
      towers: { arco: { image: 'a.png', turret: { image: 't.png', frames: 3, angles: 5 }, levels: [{ image: 'a.png' }] } },
      enemies: { peon: { image: 'p.png', frames: 4, up: { image: 'e.png', frames: 2 } } },
    };
    expect(imageUses(pack)).toEqual([
      { file: 'tierra.png', where: 'path', frames: 1, angles: 1 },
      { file: 'a.png', where: 'towers.arco', frames: 1, angles: 1 },
      { file: 't.png', where: 'towers.arco.turret', frames: 3, angles: 5 },
      { file: 'a.png', where: 'towers.arco.levels.0', frames: 1, angles: 1 },
      { file: 'p.png', where: 'enemies.peon', frames: 4, angles: 1 },
      { file: 'e.png', where: 'enemies.peon.up', frames: 2, angles: 1 },
    ]);
  });
});

describe('missingArt', () => {
  it('sin arte, falta todo: torres, enemigos, proyectiles, adornos y meta', () => {
    const missing = missingArt(almenas, SHAPES_PACK);
    expect(missing).toEqual(expect.arrayContaining(['towers.mago', 'enemies.peon', 'projectiles.flecha', 'goal']));
    expect(missing.some((where) => where.startsWith('props.'))).toBe(true);
    // Si no hay enemigo, no se reclaman además sus vistas.
    expect(missing).not.toContain('enemies.peon.up');
  });

  it('de un enemigo dibujado señala las vistas que faltan, y `*` vale para los proyectiles', () => {
    const pack: ArtPack = { ...SHAPES_PACK, enemies: { peon: { image: 'p.png', up: { image: 'e.png' } } }, projectiles: { '*': { image: 'f.png' } } };
    const missing = missingArt(almenas, pack);
    expect(missing).toContain('enemies.peon.down');
    expect(missing).not.toContain('enemies.peon.up');
    expect(missing.filter((where) => where.startsWith('projectiles.'))).toEqual([]);
  });
});

it('labelOf lo dice con los nombres del juego', () => {
  expect(labelOf('enemies.peon', almenas)).toBe('Lancero, de perfil');
  expect(labelOf('enemies.peon.up', almenas)).toBe('Lancero, de espaldas');
  expect(labelOf('towers.ballesta.turret', almenas)).toBe('Ballesta, pieza que apunta');
  expect(labelOf('towers.mago', almenas)).toBe('Mago');
  expect(labelOf('projectiles.flecha', almenas)).toBe('Proyectil «flecha»');
  expect(labelOf('projectiles.bala.blast', almenas)).toBe('Explosión de «bala»');
  expect(labelOf('props.arbol', almenas)).toBe('Adorno «arbol»');
  expect(labelOf('goal', almenas)).toBe('Meta');
  expect(labelOf('towers.mago.levels.1', almenas)).toBe('Mago, mejora 1');
  expect(labelOf('terrain.ground', almenas)).toBe('terrain.ground');
});
