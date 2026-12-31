import { formatNumber } from '../core/format';
import type { BuildReason, Game } from '../core/game';
import type { WaveDef } from '../core/types';

/** Lo que enseña la interfaz de partida, sin saber cómo se pinta. */

export interface WaveEnemy {
  id: string;
  name: string;
  count: number;
}

export interface WaveButton {
  label: string;
  title: string;
  /** «sale en 10 s», o vacío si la oleada no va a salir sola. */
  countdown: string;
  /** Lo que se dice de ella, además de sus enemigos. */
  content: string;
  /** Los que trae la siguiente, sumando los grupos del mismo. */
  enemies: WaveEnemy[];
  enabled: boolean;
}

export function waveButton(game: Game): WaveButton {
  const total = game.level.waves.length;
  const next = game.nextWave;
  if (game.phase === 'build' && next) {
    const bonus = game.earlyBonus;
    const seconds = game.countdown === null ? '' : `sale en ${Math.ceil(game.countdown)} s`;
    return {
      label: bonus > 0 ? `Lanzar · +${formatNumber(bonus)}` : 'Lanzar',
      title: `Oleada ${game.wave + 1} de ${total}`,
      countdown: seconds,
      content: '',
      enemies: waveEnemies(game, next),
      enabled: true,
    };
  }
  const title = `Oleada ${game.wave} de ${total}`;
  if (game.finished) {
    return { label: game.phase === 'won' ? 'Victoria' : 'Derrota', title, countdown: '', content: '', enemies: [], enabled: false };
  }
  const enemies = next ? waveEnemies(game, next) : [];
  return { label: 'En curso', title, countdown: '', content: next ? 'Después:' : 'Es la última', enemies, enabled: false };
}

function waveEnemies(game: Game, wave: WaveDef): WaveEnemy[] {
  const counts = new Map<string, number>();
  for (const { enemy, count } of wave.groups) counts.set(enemy, (counts.get(enemy) ?? 0) + count);
  return [...counts].map(([id, count]) => ({ id, name: game.def.enemies[id]?.name ?? id, count }));
}

export interface BuildButton {
  id: string;
  name: string;
  cost: number;
  affordable: boolean;
}

export function buildBar(game: Game): BuildButton[] {
  return Object.entries(game.def.towers).map(([id, { name, cost }]) => ({
    id,
    name,
    cost,
    affordable: cost <= game.money,
  }));
}

/** Cómo ha acabado la partida, o `null` si sigue. */
export function endScreen(game: Game): { title: string; detail: string } | null {
  if (!game.finished) return null;
  const total = game.level.waves.length;
  if (game.phase === 'lost') return { title: 'Derrota', detail: `Han pasado en la oleada ${game.wave} de ${total}.` };
  const lives = `${game.lives} ${game.lives === 1 ? 'vida' : 'vidas'}`;
  const waves = total === 1 ? 'la única oleada' : `las ${total} oleadas`;
  return { title: '¡Victoria!', detail: `Has superado ${waves} con ${lives}.` };
}

const REFUSALS: Record<BuildReason, string> = {
  finished: 'La partida ha terminado.',
  'unknown-tower': 'Esa torre no existe.',
  outside: 'Eso queda fuera del mapa.',
  path: 'No se puede construir en el camino.',
  terrain: 'En esa casilla no se puede construir.',
  occupied: 'Ya hay una torre en esa casilla.',
  money: 'No tienes dinero suficiente.',
};

/** El motivo de `canBuild` para el jugador. Una mecánica escribe el suyo ya como texto. */
export function refusalText(reason: string): string {
  return Object.hasOwn(REFUSALS, reason) ? REFUSALS[reason as BuildReason] : reason;
}
