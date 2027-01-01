import type { WaveDef } from './types';

/** Un enemigo que tiene que salir. */
export interface Spawn {
  /** Segundos desde el inicio de la oleada. */
  at: number;
  enemy: string;
  path: string;
  /** Por cuánto se multiplica su vida. */
  strength?: number | undefined;
}

/**
 * Convierte los grupos de una oleada en una cola ordenada por tiempo. Si dos
 * enemigos coinciden, sale antes el del grupo escrito primero.
 */
export function scheduleWave(wave: WaveDef, defaultPath: string): Spawn[] {
  return wave.groups
    .flatMap(({ enemy, count, interval = 1, delay = 0, path = defaultPath, strength = wave.strength }) =>
      Array.from({ length: count }, (_, i) => ({ at: delay + i * interval, enemy, path, strength })),
    )
    .sort((a, b) => a.at - b.at);
}
