import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import type { ArtPack } from '../../src/engine/render/art';
import { contrast, DEFAULT_COLORS, mix, SKIN_VARIABLES, uiVariables } from '../../src/engine/ui/skin';
import { displayName, withTexts } from '../../src/engine/ui/texts';

const pack = (ui: ArtPack['ui']): ArtPack => ({ id: 'neon', name: 'Neón', ...(ui && { ui }) });

describe('uiVariables', () => {
  it('sin nada definido no toca nada: valen los valores por defecto', () => {
    expect(uiVariables(pack(undefined))).toEqual({});
    expect(uiVariables(pack({}))).toEqual({});
  });

  it('un color cambia el suyo y los que salen de él, y ningún otro', () => {
    const accent = uiVariables(pack({ colors: { accent: '#00FFFF' } }));
    expect(accent['--accent']).toBe('#00ffff');
    expect(accent['--accent-fill']).toBe(mix('#00ffff', DEFAULT_COLORS.panel, 0.4));
    expect(Object.keys(accent).every((name) => name.startsWith('--accent'))).toBe(true);
    expect(uiVariables(pack({ colors: { border: '#123' } }))).toEqual({ '--border': '#112233' });
  });

  it('un panel claro arrastra a todos los fondos', () => {
    const { '--panel': panel, '--raised': raised, '--accent-fill': fill } = uiVariables(pack({ colors: { panel: '#ffffff', text: '#101010' } }));
    expect(panel).toBe('#ffffff');
    for (const color of [raised, fill]) expect(contrast('#101010', color!)).toBeGreaterThan(4.5);
  });

  it('un color mal escrito se salta', () => {
    expect(uiVariables(pack({ colors: { panel: 'rjo', text: '#12' } }))).toEqual({});
  });

  it('tipografía, fichero de letra y esquinas', () => {
    expect(uiVariables(pack({ font: 'Georgia, serif', radius: 0 }))).toEqual({ '--font': 'Georgia, serif', '--radius': '0px' });
    expect(uiVariables(pack({ fontFile: 'letra.woff2' }))).toEqual({ '--font': '"estilo-neon", system-ui, sans-serif' });
  });

  it('todas las que da están en la lista de las que se quitan al cambiar de juego', () => {
    const colors = Object.fromEntries(Object.keys(DEFAULT_COLORS).map((key) => [key, '#abcdef']));
    for (const name of Object.keys(uiVariables(pack({ colors, font: 'x', radius: 1 })))) expect(SKIN_VARIABLES).toContain(name);
  });
});

it('contrast mide de 1 a 21', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
  expect(contrast('#777777', '#777777')).toBe(1);
});

describe('los nombres del estilo', () => {
  const game: GameDefinition = {
    id: 'g',
    name: 'Castillos',
    description: 'Con arqueros.',
    rules: { startingMoney: 1, startingLives: 1 },
    towers: { arco: { name: 'Arqueros', cost: 1, range: 1, cooldown: 1, attack: { damage: 1 } } },
    enemies: { peon: { name: 'Lancero', health: 1, speed: 1, reward: 1 } },
    levels: [{ id: 'uno', name: 'La aldea', map: { cols: 2, rows: 1, paths: { p: [[0, 0], [1, 0]] } }, waves: [] }],
  };
  const texts = { name: 'Estación', towers: { arco: { name: 'Láser' } }, levels: { uno: { name: 'Hangar', description: 'Oscuro.' } } };
  const neon: ArtPack = { id: 'neon', name: 'Neón', texts };

  it('displayName usa el del estilo y, si no hay, el del juego', () => {
    expect(displayName(game, neon, 'towers', 'arco')).toBe('Láser');
    expect(displayName(game, neon, 'enemies', 'peon')).toBe('Lancero');
    expect(displayName(game, neon, 'levels', 'uno')).toBe('Hangar');
    expect(displayName(game, neon, 'enemies', 'otro')).toBe('otro');
  });

  it('withTexts da el mismo juego con otros nombres, sin tocar el original ni las reglas', () => {
    const before = structuredClone(game);
    const dressed = withTexts(game, neon);
    expect(dressed).toMatchObject({ name: 'Estación', description: 'Con arqueros.', towers: { arco: { name: 'Láser', cost: 1 } } });
    expect(dressed.levels[0]).toMatchObject({ id: 'uno', name: 'Hangar', description: 'Oscuro.' });
    expect(dressed.enemies).toEqual(game.enemies);
    expect(game).toEqual(before);
    expect(withTexts(game, { id: 'x', name: 'X' })).toEqual(game);
  });
});

it('los colores de base son los mismos en skin.ts y en skin.css', () => {
  const css = readFileSync(new URL('../../src/engine/ui/skin.css', import.meta.url), 'utf8');
  for (const [key, color] of Object.entries(DEFAULT_COLORS)) expect(css).toContain(`--${key}: ${color};`);
  for (const name of SKIN_VARIABLES) expect(css).toContain(`${name}: `);
});
