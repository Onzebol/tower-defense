import { describe, expect, it } from 'vitest';
import { Game } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import { createSay } from '../../src/engine/strings';
import { endScreen, waveButton, waveCount, wavePanel } from '../../src/engine/ui/hud';
import { endlessOpen, Records, type ProgressStore } from '../../src/engine/ui/progress';

const say = createSay();
const play = (endless: boolean) =>
  new Game({
    id: 'g',
    name: 'G',
    rules: { startingMoney: 1, startingLives: 1 },
    towers: { t: { name: 'T', cost: 1, range: 1, cooldown: 1, attack: { damage: 1 } } },
    enemies: { peon: { name: 'Peón', health: 20, speed: 1, reward: 1 } },
    levels: [{ id: 'n', name: 'N', ...(endless && { endless: true }), map: { cols: 2, rows: 1, paths: { p: [[0, 0], [1, 0]] } }, waves: [1, 2, 3].map((strength) => ({ strength, groups: [{ enemy: 'peon', count: 1 }] })) }],
  } as GameDefinition, 'n');

describe('los marcadores en infinito', () => {
  it('no enseñan un total', () => {
    const [endless, normal] = [play(true), play(false)];
    for (const game of [endless, normal]) game.startNextWave();
    expect([waveCount(endless), waveCount(normal)]).toEqual(['1', '1/3']);
    expect([waveButton(endless, say).title, waveButton(normal, say).title]).toEqual(['Oleada 1', 'Oleada 1 de 3']);
    expect(wavePanel(endless, say)!.title).toBe('Oleada 2');
  });

  it('la ficha de la oleada que viene cuenta con su fuerza', () => {
    const game = play(true);
    game.startNextWave();
    expect(wavePanel(game, say)!.enemies[0]!.lines[0]!.value).toBe('40');
  });

  it('y con la de su grupo, si la tiene', () => {
    const game = play(true);
    game.level.waves[0]!.groups[0]!.strength = 5;
    expect(wavePanel(game, say)!.enemies[0]!.lines[0]!.value).toBe('100');
  });

  it('el final dice a cuál se ha llegado, y si es récord', () => {
    const game = play(true);
    game.startNextWave();
    game.phase = 'lost';
    expect(endScreen(game, say, 0)).toEqual({ title: 'Has llegado a la oleada 1', detail: '¡Nuevo récord!' });
    expect(endScreen(game, say, 1)!.detail).toBe('Tu récord es la oleada 1.');
    expect(endScreen(game, say, 7)!.detail).toBe('Tu récord es la oleada 7.');
    // Aunque alguien agotara las oleadas, no es una victoria.
    game.phase = 'won';
    expect(endScreen(game, say, 0)!.title).toBe('Has llegado a la oleada 1');
    // Con las mecánicas cambiadas no hay récord.
    expect(endScreen(game, say)!.detail).toBe('Con las mecánicas cambiadas no cuenta para el récord.');
  });
});

describe('cuándo se puede jugar', () => {
  const def = (campaign: boolean, endless = true) => ({ campaign, ...(endless && { endless: { budget: 1 } }) }) as GameDefinition;

  it('en los mapas superados; con todo abierto o sin campaña, en todos', () => {
    const beaten = new Set(['a']);
    expect([endlessOpen(def(true), beaten, 'a'), endlessOpen(def(true), beaten, 'b')]).toEqual([true, false]);
    expect(endlessOpen(def(true), beaten, 'b', true)).toBe(true);
    expect(endlessOpen(def(false), new Set(), 'b')).toBe(true);
    expect(endlessOpen(def(true, false), beaten, 'a', true)).toBe(false);
  });
});

describe('los récords', () => {
  const memoryStore = (data: Record<string, string> = {}): ProgressStore => ({ getItem: (key) => data[key] ?? null, setItem: (key, value) => void (data[key] = value) });

  it('guardan lo mejor de cada mapa y dificultad, y se recuerdan', () => {
    const store = memoryStore();
    const records = new Records(() => store);
    expect(records.of('g', 'a')).toBe(0);
    for (const wave of [3, 9, 5]) records.reach('g', 'a', wave);
    records.reach('g', 'a', 4, 'dificil');
    records.reach('g', 'b', 2);
    const again = new Records(() => store);
    expect([again.of('g', 'a'), again.of('g', 'a', 'dificil'), again.of('g', 'b'), again.of('otro', 'a'), again.of('g', 'toString')]).toEqual([9, 4, 2, 0, 0]);
  });

  it('sin poder guardar, o con lo guardado estropeado, se sigue', () => {
    const closed = new Records(() => {
      throw new Error('prohibido');
    });
    closed.reach('g', 'a', 6);
    expect(closed.of('g', 'a')).toBe(6);
    for (const text of ['{', '3', '{"":4}', '{"":{"a":"x"}}']) expect(new Records(() => memoryStore({ 'tower-defense/infinito/g': text })).of('g', 'a')).toBe(0);
  });
});
