import { describe, expect, it } from 'vitest';
import { DEFAULT_SOUNDS, EVENTS, soundFor, type Cue } from '../../src/engine/audio/sounds';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateArt, type ArtPack } from '../../src/engine/render/art';

const pack = (sounds?: unknown): ArtPack => ({ id: 'p', name: 'P', ...(sounds !== undefined && { sounds }) }) as ArtPack;
const beep = [{ from: 440, time: 0.1 }];
const shot = (projectile?: string): Cue => ({ kind: 'shot', projectile });

describe('qué sonido toca', () => {
  it('sin decir nada, el estilo usa los del motor, y los hay para todo', () => {
    expect(soundFor(pack(), shot('flecha'))).toBe(DEFAULT_SOUNDS.shots['*']);
    expect(soundFor(pack(), { kind: 'blast', projectile: undefined })).toBe(DEFAULT_SOUNDS.blasts['*']);
    for (const event of EVENTS) expect(soundFor(pack(), { kind: event })).toBe(DEFAULT_SOUNDS[event]);
  });

  it('el del proyectil manda, luego el de todos los del estilo, y luego el del motor', () => {
    const own = pack({ shots: { flecha: beep, '*': [] } });
    expect(soundFor(own, shot('flecha'))).toBe(beep);
    expect(soundFor(own, shot('bala'))).toEqual([]);
    expect(soundFor(own, shot())).toEqual([]);
    expect(soundFor(pack({ shots: { flecha: beep } }), shot('toString'))).toBe(DEFAULT_SOUNDS.shots['*']);
  });

  it('un suceso se cambia, y con una lista vacía se calla', () => {
    expect(soundFor(pack({ kill: beep }), { kind: 'kill' })).toBe(beep);
    expect(soundFor(pack({ kill: [] }), { kind: 'kill' })).toEqual([]);
  });
});

describe('los sonidos en los datos de un estilo', () => {
  const game = { towers: { a: { attack: { projectile: 'flecha' } } }, enemies: {}, levels: [] } as unknown as GameDefinition;
  const problems = (sounds: unknown) => validateArt(pack(sounds), game).map(({ level, where }) => [level, where]);

  it('acepta los correctos, y los del motor lo son', () => {
    expect(problems({ shots: { flecha: beep, '*': [] }, blasts: { '*': [{ wave: 'noise', from: 900, to: 90, time: 0.4, volume: 0.5, delay: 0.1 }] }, won: beep })).toEqual([]);
    expect(problems(DEFAULT_SOUNDS)).toEqual([]);
  });

  it.each([
    ['no es un objeto', [], 'sounds'],
    ['no es una lista', { kill: {} }, 'sounds.kill'],
    ['onda que no existe', { kill: [{ wave: 'pito', from: 1, time: 1 }] }, 'sounds.kill[0].wave'],
    ['sin tono', { kill: [{ time: 1 }] }, 'sounds.kill[0].from'],
    ['tono 0', { kill: [{ from: 1, to: 0, time: 1 }] }, 'sounds.kill[0].to'],
    ['sin duración', { shots: { flecha: [{ from: 1 }] } }, 'sounds.shots.flecha[0].time'],
    ['eterno', { kill: [{ from: 1, time: 60 }] }, 'sounds.kill[0].time'],
    ['demasiado fuerte', { kill: [{ from: 1, time: 1, volume: 2 }] }, 'sounds.kill[0].volume'],
    ['retraso negativo', { kill: [{ from: 1, time: 1, delay: -1 }] }, 'sounds.kill[0].delay'],
  ])('rechaza: %s', (_, sounds, where) => {
    expect(problems(sounds)).toEqual([['error', where]]);
  });

  it('avisa de lo que no se usa', () => {
    expect(problems({ shots: { rayo: beep }, explosion: beep })).toEqual([['note', 'sounds.shots.rayo'], ['note', 'sounds.explosion']]);
  });
});
