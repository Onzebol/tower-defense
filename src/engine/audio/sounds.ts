import { Checker, isObject } from '../core/validate';

/** Qué suena con cada cosa que pasa. Los sonidos son datos: cada estilo cambia los que quiera. */

export const WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise'] as const;

/** Una capa de un sonido. Empieza de golpe y se apaga poco a poco. */
export interface SoundLayer {
  /** Por defecto, `sine`. Con `noise`, el tono es la parte del ruido que se oye. */
  wave?: (typeof WAVES)[number];
  /** El tono al empezar, en hercios. */
  from: number;
  /** Y al acabar. Sin él no cambia. */
  to?: number;
  /** Segundos que dura. */
  time: number;
  /** De 0 a 1. Por defecto, 0,5. */
  volume?: number;
  /** Segundos que espera antes de sonar. */
  delay?: number;
}

/** Las capas suenan juntas. Una lista vacía es silencio. */
export type Sound = readonly SoundLayer[];

/** Lo que no depende de ningún proyectil. */
export const EVENTS = ['kill', 'leak', 'wave', 'boss', 'clear', 'build', 'upgrade', 'sell', 'won', 'lost'] as const;
type EventKind = (typeof EVENTS)[number];

/** Algo que tiene que sonar. */
export type Cue = { kind: 'shot' | 'blast'; projectile: string | undefined } | { kind: EventKind };

export interface ArtSounds extends Partial<Record<EventKind, Sound>> {
  /** Los disparos, por la clave `attack.projectile`. `*` vale para los no listados. */
  shots?: Record<string, Sound>;
  /** Las explosiones y los hechizos, igual. */
  blasts?: Record<string, Sound>;
}

/** Los de un estilo que no dice nada. */
export const DEFAULT_SOUNDS = {
  shots: { '*': [{ wave: 'triangle', from: 700, to: 260, time: 0.1, volume: 0.3 }] },
  blasts: { '*': [{ wave: 'noise', from: 700, to: 120, time: 0.35, volume: 0.6 }, { from: 120, to: 45, time: 0.3, volume: 0.5 }] },
  kill: [{ wave: 'triangle', from: 420, to: 160, time: 0.12, volume: 0.3 }],
  leak: [{ wave: 'sawtooth', from: 260, to: 110, time: 0.4, volume: 0.4 }, { from: 110, to: 55, time: 0.45, volume: 0.6 }],
  wave: [{ wave: 'triangle', from: 294, time: 0.22, volume: 0.45 }, { wave: 'triangle', from: 440, time: 0.45, volume: 0.45, delay: 0.16 }],
  boss: [{ wave: 'sawtooth', from: 98, time: 0.9, volume: 0.35 }, { wave: 'sawtooth', from: 147, time: 0.9, volume: 0.22, delay: 0.08 }, { from: 49, time: 1.1, volume: 0.6 }],
  clear: [{ wave: 'triangle', from: 523, time: 0.2, volume: 0.35 }, { wave: 'triangle', from: 784, time: 0.4, volume: 0.35, delay: 0.12 }],
  build: [{ wave: 'noise', from: 500, to: 200, time: 0.08, volume: 0.6 }, { from: 190, to: 90, time: 0.14, volume: 0.6 }],
  upgrade: [{ wave: 'triangle', from: 440, time: 0.12, volume: 0.35 }, { wave: 'triangle', from: 659, time: 0.14, volume: 0.35, delay: 0.08 }, { wave: 'triangle', from: 880, time: 0.3, volume: 0.35, delay: 0.16 }],
  sell: [{ from: 1319, time: 0.1, volume: 0.25 }, { from: 988, time: 0.22, volume: 0.25, delay: 0.07 }],
  won: [
    { wave: 'triangle', from: 523, time: 0.25, volume: 0.4 },
    { wave: 'triangle', from: 659, time: 0.25, volume: 0.4, delay: 0.15 },
    { wave: 'triangle', from: 784, time: 0.3, volume: 0.4, delay: 0.3 },
    { wave: 'triangle', from: 1047, time: 0.9, volume: 0.45, delay: 0.45 },
    { from: 262, time: 1.1, volume: 0.4, delay: 0.45 },
  ],
  lost: [
    { wave: 'triangle', from: 392, time: 0.35, volume: 0.4 },
    { wave: 'triangle', from: 311, time: 0.35, volume: 0.4, delay: 0.28 },
    { wave: 'triangle', from: 196, to: 185, time: 1.1, volume: 0.5, delay: 0.56 },
  ],
} as const satisfies ArtSounds;

/** El sonido de algo en un estilo: el suyo, o el del motor. */
export function soundFor({ sounds = {} }: { sounds?: ArtSounds }, cue: Cue): Sound {
  if (!('projectile' in cue)) return sounds[cue.kind] ?? DEFAULT_SOUNDS[cue.kind];
  const key = cue.kind === 'shot' ? 'shots' : 'blasts';
  const own = sounds[key] ?? {};
  if (cue.projectile !== undefined && Object.hasOwn(own, cue.projectile)) return own[cue.projectile]!;
  return own['*'] ?? DEFAULT_SOUNDS[key]['*'];
}

/** Lo que dura entero, en segundos. */
export const lengthOf = (sound: Sound): number => Math.max(0, ...sound.map(({ time, delay = 0 }) => time + delay));

/** Segundos que tienen que pasar para repetir el mismo sonido de la batalla. */
const GAP = 0.07;

/** Con muchas torres, decide qué se deja sonar: el resto se pierde, y no se nota. */
export class Crowd {
  /** Cuántos sonidos de la batalla caben a la vez. */
  static readonly MAX = 8;

  private readonly last = new Map<string, number>();
  private ends: number[] = [];

  /** `now` es la hora en segundos, y `time`, lo que va a durar. Los avisos pasan siempre. */
  admit(cue: Cue, now: number, time: number): boolean {
    if (cue.kind !== 'shot' && cue.kind !== 'blast' && cue.kind !== 'kill') return true;
    const key = 'projectile' in cue ? `${cue.kind}/${cue.projectile}` : cue.kind;
    this.ends = this.ends.filter((end) => end > now);
    if (this.ends.length >= Crowd.MAX || now - (this.last.get(key) ?? -Infinity) < GAP) return false;
    this.last.set(key, now);
    this.ends.push(now + time);
    return true;
  }
}

/** Comprueba los `sounds` de un estilo. `projectiles` son los que tiene el juego. */
export function checkSounds(sounds: unknown, projectiles: readonly (string | undefined)[], check: Checker): void {
  if (sounds === undefined || !check.object(sounds, 'sounds')) return;
  for (const [key, value] of Object.entries(sounds)) {
    const where = `sounds.${key}`;
    if (key === 'shots' || key === 'blasts') {
      if (!check.object(value, where)) continue;
      for (const [id, sound] of Object.entries(value)) {
        if (!projectiles.includes(id)) check.note(`${where}.${id}`, 'no se usa: el juego no tiene ese id.');
        checkSound(sound, `${where}.${id}`, check);
      }
    } else if (EVENTS.some((event) => event === key)) checkSound(value, where, check);
    else check.note(where, `no se usa. Puede ser: shots, blasts, ${EVENTS.join(', ')}.`);
  }
}

/** Más largo estorbaría: no es un sonido de juego. */
const MAX_TIME = 5;

function checkSound(sound: unknown, where: string, check: Checker): void {
  if (!Array.isArray(sound)) {
    check.expected(where, sound, 'una lista de capas, o vacía para que no suene');
    return;
  }
  sound.forEach((layer: unknown, i) => {
    const at = `${where}[${i}]`;
    if (!check.object(layer, at) || !isObject(layer)) return;
    if (layer.wave !== undefined && !WAVES.some((wave) => wave === layer.wave)) check.expected(`${at}.wave`, layer.wave, `una de estas: ${WAVES.join(', ')}`);
    check.number(layer, 'from', at, { above: 0 });
    check.number(layer, 'to', at, { above: 0, optional: true });
    const time = check.number(layer, 'time', at, { above: 0 });
    if (time !== undefined && time > MAX_TIME) check.error(`${at}.time`, `no puede pasar de ${MAX_TIME} segundos.`);
    const volume = check.number(layer, 'volume', at, { min: 0, optional: true });
    if (volume !== undefined && volume > 1) check.error(`${at}.volume`, 'no puede pasar de 1.');
    check.number(layer, 'delay', at, { min: 0, optional: true });
  });
}
