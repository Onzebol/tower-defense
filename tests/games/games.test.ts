import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bestCell, greedy, passive, playLevel } from '../../src/engine/core/bot';
import { Game, STEP } from '../../src/engine/core/game';
import { GameMap } from '../../src/engine/core/map';
import type { GameDefinition } from '../../src/engine/core/types';
import { packFiles, validateArt, type ArtPack, type SpriteDef } from '../../src/engine/render/art';
import { contrast, DEFAULT_COLORS, uiVariables } from '../../src/engine/ui/skin';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import { validateGame } from '../../src/engine/core/validate';

const folder = new URL('../../public/games/', import.meta.url);
const load = (id: string): GameDefinition => JSON.parse(readFileSync(new URL(`${id}/game.json`, folder), 'utf8'));
const ids = readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);

it.each(ids)('el game.json de «%s» pasa la validación y su id es el de la carpeta', (id) => {
  const def = load(id);
  expect(validateGame(def, [mechanicsCheck()])).toEqual([]);
  expect(def.id).toBe(id);
});

it('el índice, que es lo que lee el menú, tiene todos los juegos de la carpeta', () => {
  const index = JSON.parse(readFileSync(new URL('index.json', folder), 'utf8'));
  expect(index.games.map((game: { id: string }) => game.id).sort()).toEqual([...ids].sort());
});

const index: { games: { id: string; art?: string[] }[] } = JSON.parse(readFileSync(new URL('index.json', folder), 'utf8'));
const packs = index.games.flatMap(({ id, art = [] }) => art.map((pack) => [id, pack] as const));
const loadPack = (game: string, pack: string): ArtPack =>
  JSON.parse(readFileSync(new URL(`${game}/art/${pack}/art.json`, folder), 'utf8'));

it.each(packs)('el paquete de arte de «%s» «%s» es válido y tiene todas sus imágenes', (game, id) => {
  const pack = loadPack(game, id);
  expect(validateArt(pack, load(game))).toEqual([]);
  expect(pack.id).toBe(id);
  const missing = [...packFiles(pack)].filter((file) => !existsSync(new URL(`${game}/art/${id}/${file}`, folder)));
  expect(missing).toEqual([]);
});

it.each(packs)('en «%s» «%s» se leen bien los textos y los botones', (game, id) => {
  const colors = { ...DEFAULT_COLORS, ...uiVariables(loadPack(game, id)) } as Record<string, string>;
  const color = (name: string, reserve: string) => colors[`--${name}`] ?? reserve;
  const text = color('text', DEFAULT_COLORS.text);
  for (const [name, reserve] of [['panel', DEFAULT_COLORS.panel], ['raised', '#313a4a'], ['selected', '#48546a'], ['accent-fill', '#6b4a10'], ['good-fill', '#2c5a34']] as const) {
    expect(contrast(text, color(name, reserve)), name).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(color('highlight', DEFAULT_COLORS.highlight), color('raised', '#313a4a')), 'precio').toBeGreaterThanOrEqual(4.5);
});

it('en «Almenas», el paquete «dibujos» tiene todas las torres y la meta', () => {
  const pack = loadPack('almenas', 'dibujos');
  expect(Object.keys(pack.towers ?? {}).sort()).toEqual(Object.keys(load('almenas').towers).sort());
  expect(pack.goal?.image).toBeDefined();
});

it('en «Almenas», el paquete «dibujos» tiene a todos los enemigos andando', () => {
  const { enemies = {} } = loadPack('almenas', 'dibujos');
  expect(Object.keys(enemies).sort()).toEqual(Object.keys(load('almenas').enemies).sort());
  for (const sprite of Object.values(enemies)) expect(sprite.frames).toBeGreaterThan(1);
});

it('en «Almenas», los enemigos andan también de frente y de espaldas, al mismo paso y con la misma altura', () => {
  const { enemies = {} } = loadPack('almenas', 'dibujos');
  /** Alto en casillas. El ancho y el alto de un PNG están en su cabecera. */
  const height = ({ image, size = 1, frames = 1 }: SpriteDef) => {
    const png = readFileSync(new URL(`almenas/art/dibujos/${image}`, folder));
    return (size * png.readUInt32BE(20)) / (png.readUInt32BE(16) / frames);
  };
  for (const [id, side] of Object.entries(enemies)) {
    for (const key of ['up', 'down'] as const) {
      const view = side[key];
      expect(view, `${id}.${key}`).toMatchObject({ frames: side.frames, stride: side.stride });
      expect(Math.abs(height(view!) / height(side) - 1), `alto de ${id}.${key}`).toBeLessThan(0.1);
    }
  }
});

it.each(Object.keys(load('almenas').towers))('en «Almenas», la torre «%s» tiene 8 direcciones y animación de disparo', (id) => {
  const turret = loadPack('almenas', 'dibujos').towers?.[id]?.turret;
  expect(turret).toMatchObject({ angles: 5, frames: 3 });
  expect(turret?.shot).toHaveLength(2);
});

it.each(load('almenas').levels)('en «$name» no hay adornos en el camino', ({ map: def }) => {
  const map = new GameMap(def);
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const cell = map.cell(col, row);
      expect(cell?.path && cell.prop, `${col},${row}`).toBeFalsy();
    }
  }
});

it('en «Almenas», todos los adornos de los mapas tienen dibujo', () => {
  const { props = {} } = loadPack('almenas', 'dibujos');
  const used = load('almenas').levels.flatMap(({ map }) => Object.values(map.legend ?? {}).flatMap(({ prop }) => prop ?? []));
  expect(new Set(used).size).toBeGreaterThan(0);
  for (const id of new Set(used)) {
    expect(props[id]?.image, id).toBeDefined();
    // En la fila de arriba no hay sitio por encima de la casilla: lo que sobresalga se corta.
    const { image, size = 1, anchor = [0.5, 0.5] } = props[id]!;
    const png = readFileSync(new URL(`almenas/art/dibujos/${image}`, folder));
    const height = (size * png.readUInt32BE(20)) / png.readUInt32BE(16);
    expect(height * anchor[1], `lo que ${id} sube desde el centro`).toBeLessThan(0.53);
  }
});

it('en «Almenas», todos los proyectiles tienen dibujo y salen del arma', () => {
  const { projectiles = {}, towers = {} } = loadPack('almenas', 'dibujos');
  for (const [id, { attack }] of Object.entries(load('almenas').towers)) {
    expect(projectiles[attack.projectile!]?.image, id).toBeDefined();
    expect(towers[id]?.muzzle, id).toBeDefined();
    if (attack.splash) expect(projectiles[attack.projectile!]?.blast?.image, id).toBeDefined();
  }
});

describe('Almenas: la dificultad sube poco a poco', () => {
  const def = load('almenas');
  const play = (level: string, change: Partial<GameDefinition> = {}, strategy = greedy()) =>
    playLevel({ ...def, ...change }, level, strategy);
  /** El mismo juego con la vida de los enemigos multiplicada. */
  const harder = (factor: number): Partial<GameDefinition> => ({
    enemies: Object.fromEntries(
      Object.entries(def.enemies).map(([id, enemy]) => [id, { ...enemy, health: enemy.health * factor }]),
    ),
  });
  const halfMoney = { rules: { ...def.rules, startingMoney: def.rules.startingMoney / 2 } };
  const levels = def.levels.map(({ id }) => id);

  it('los niveles van en este orden', () => {
    expect(levels).toEqual(['la-aldea', 'la-colina', 'el-bosque', 'camino-real']);
  });

  it.each(def.levels)('«$name»: sin construir nada se pierde', ({ id }) => {
    expect(play(id, {}, passive).phase).toBe('lost');
  });

  // Cada nivel aguanta menos que el anterior: con el factor que uno supera, el siguiente se pierde.
  it.each([
    ['la-aldea', 3, 3.6],
    ['la-colina', 1.7, 3],
    ['el-bosque', 1.3, 1.7],
    ['camino-real', 1, 1.3],
  ])('«%s»: el bot gana con la vida de los enemigos ×%d y pierde con ×%d', (id, wins, loses) => {
    expect(play(id, harder(wins)).phase).toBe('won');
    expect(play(id, harder(loses)).phase).toBe('lost');
  });

  it('el primero perdona: se gana sin perder vidas, y también con la mitad del dinero', () => {
    expect(play('la-aldea')).toMatchObject({ phase: 'won', lives: def.rules.startingLives });
    expect(play('la-aldea', halfMoney).phase).toBe('won');
  });

  it('el último exige: con la mitad del dinero se pierde', () => {
    expect(play('camino-real', halfMoney).phase).toBe('lost');
  });

  it.each(def.levels)('«$name»: ninguna oleada llega al doble de vida que la mayor de las anteriores', ({ waves }) => {
    const totals = waves.map(({ groups }) =>
      groups.reduce((sum, { enemy, count }) => sum + count * def.enemies[enemy]!.health, 0),
    );
    for (let i = 1; i < totals.length; i++) {
      expect(totals[i]! / Math.max(...totals.slice(0, i)), `oleada ${i + 1}`).toBeLessThan(2);
    }
  });

  it('ninguna oleada estrena más de un tipo de enemigo', () => {
    const seen = new Set<string>();
    for (const { groups } of def.levels.flatMap(({ waves }) => waves)) {
      const before = seen.size;
      for (const { enemy } of groups) seen.add(enemy);
      expect(seen.size - before).toBeLessThanOrEqual(1);
    }
  });
});

describe('Almenas: la bombarda', () => {
  /** A cuántos alcanza cada disparo en una oleada, con una sola bombarda y enemigos que no mueren. */
  const victimsPerShot = (levelId: string, wave: number): number => {
    const def = load('almenas');
    for (const enemy of Object.values(def.enemies)) enemy.health = 1e9;
    const level = def.levels.find(({ id }) => id === levelId)!;
    level.waves = [level.waves[wave - 1]!];
    const game = new Game({ ...def, rules: { ...def.rules, startingLives: 1e6 } }, levelId);
    game.build('bombarda', ...bestCell(game, 'bombarda')!);
    let [shots, hits] = [0, 0];
    game.hooks.on('impact', () => void shots++);
    game.hooks.on('hit', () => void hits++);
    game.startNextWave();
    while (!game.finished) game.step(STEP);
    return hits / shots;
  };

  it('contra los primeros, que van sueltos, da a pocos; contra un pelotón, a muchos', () => {
    expect(victimsPerShot('la-aldea', 1)).toBeLessThan(2);
    expect(victimsPerShot('camino-real', 6)).toBeGreaterThan(4);
  });
});
