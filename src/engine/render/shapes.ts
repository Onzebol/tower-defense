import { toScreen, type View } from './view';

/** Las decisiones del dibujo que no necesitan un lienzo. */

/** Color estable de un id: así cada torre y cada enemigo se distingue sin arte. */
export function colorFor(id: string): string {
  // FNV-1a. La semilla está elegida para que los ids de «Almenas» queden en
  // tonos bien separados.
  let hash = 131519;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193);
  return `hsl(${(hash >>> 0) % 360} 60% 42%)`;
}

export function initial(name: string): string {
  return [...name.trim()][0]?.toUpperCase() ?? '?';
}

/** Copia ordenada para pintar: lo que está más abajo en pantalla tapa a lo de arriba. */
export function drawOrder<T extends { x: number; y: number }>(items: readonly T[], view: View): T[] {
  const height = (item: T) => toScreen(view, item.x, item.y).y;
  return [...items].sort((a, b) => height(a) - height(b));
}

export interface HealthBar {
  /** Parte de la vida que le queda, de 0 a 1. */
  fraction: number;
  color: string;
}

/** La barra de vida de un enemigo, o `null` si está intacto. */
export function healthBar(enemy: { health: number; def: { health: number } }): HealthBar | null {
  const fraction = enemy.health / enemy.def.health;
  if (fraction >= 1) return null;
  return { fraction, color: fraction > 0.5 ? '#5fd35f' : fraction > 0.25 ? '#f0c33c' : '#e8523f' };
}
