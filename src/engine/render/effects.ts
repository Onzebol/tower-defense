import type { Enemy, Hit, Tower } from '../core/game';
import type { Point } from '../core/map';
import { BLAST_TIME } from './motion';

/** Lo que se pinta un momento cuando pasa algo. Aquí se decide qué y cuánto dura; el pintor, cómo. */

/** Algo que ha pasado en la partida. */
export type Moment =
  /** `area`: el juego tiene encendido el daño en área. */
  | { type: 'impact'; hit: Hit; area: boolean }
  | { type: 'kill'; enemy: Enemy; reward: number }
  | { type: 'leak'; enemy: Enemy };

/** Un efecto, en casillas del mapa. */
export type Effect = Point &
  (
    | { kind: 'blast'; radius: number; projectile: string | undefined }
    /** Un impacto sin área. */
    | { kind: 'hit'; projectile: string | undefined }
    /** De la torre a donde ha dado, si el ataque no tiene proyectil. */
    | { kind: 'beam'; tower: Tower }
    /** Lo que se cobra por una baja. */
    | { kind: 'kill'; amount: number }
    /** Las vidas que quita quien llega a la meta. */
    | { kind: 'leak'; amount: number }
  );

/** Segundos de partida que se ve cada uno. */
export const DURATION: Record<Effect['kind'], number> = { blast: BLAST_TIME, hit: 0.18, beam: 0.14, kill: 0.9, leak: 1.3 };

/** Segundos desde que acaba la partida hasta que se dice cómo: da tiempo a que terminen los efectos y a ver el mapa. */
export const END_DELAY = 1.4;

export function effectsFor(moment: Moment): Effect[] {
  if (moment.type !== 'impact') {
    const { type: kind, enemy } = moment;
    const amount = moment.type === 'kill' ? moment.reward : (enemy.def.damage ?? 1);
    return amount > 0 ? [{ kind, x: enemy.x, y: enemy.y, amount }] : [];
  }
  const { x, y, tower, target, attack } = moment.hit;
  const { projectile, splash, delivery } = attack;
  const effects: Effect[] = [];
  if (delivery === 'instant' && tower) effects.push({ kind: 'beam', x, y, tower });
  if (moment.area && splash) effects.push({ kind: 'blast', x, y, radius: splash, projectile });
  else if (target) effects.push({ kind: 'hit', x, y, projectile });
  return effects;
}

/** Las cifras que salen tan juntas, en segundos y en casillas, son una sola. */
const TOGETHER = { time: { kill: 0.15, leak: 0.7 }, distance: 2 } as const;

/** Añade un efecto a los que hay. Una cifra pegada a otra igual se le suma: varias bajas de golpe no se leerían. */
export function addEffect<T extends Effect & { start: number }>(effects: T[], effect: T): void {
  const { x, y, start } = effect;
  if (effect.kind !== 'kill' && effect.kind !== 'leak') {
    effects.push(effect);
    return;
  }
  const time = TOGETHER.time[effect.kind];
  const i = effects.findIndex((other) => other.kind === effect.kind && start - other.start < time && Math.hypot(other.x - x, other.y - y) < TOGETHER.distance);
  const near = effects[i];
  if (!near || !('amount' in near)) {
    effects.push(effect);
    return;
  }
  // Las del mismo golpe la centran; después ya no se mueve.
  const middle = near.start === start ? { x: (near.x + x) / 2, y: (near.y + y) / 2 } : {};
  effects[i] = { ...near, ...middle, amount: near.amount + effect.amount };
}

/** Por dónde va un efecto que empezó en `start`, de 0 a 1, o `null` si ya ha acabado. */
export function progressOf(kind: Effect['kind'], start: number, time: number): number | null {
  const progress = (time - start) / DURATION[kind];
  return progress >= 1 ? null : progress;
}
