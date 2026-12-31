import { formatNumber } from '../core/format';
import type { BuildReason, Game } from '../core/game';
import type { WaveDef } from '../core/types';
import type { Say, StringKey } from '../strings';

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

export function waveButton(game: Game, say: Say): WaveButton {
  const total = game.level.waves.length;
  const next = game.nextWave;
  if (game.phase === 'build' && next) {
    const bonus = game.earlyBonus;
    const seconds = game.countdown === null ? '' : say('countdown', { seconds: Math.ceil(game.countdown) });
    return {
      label: bonus > 0 ? say('launchBonus', { bonus: formatNumber(bonus) }) : say('launch'),
      title: say('waveTitle', { wave: game.wave + 1, total }),
      countdown: seconds,
      content: '',
      enemies: waveEnemies(game, next),
      enabled: true,
    };
  }
  const title = say('waveTitle', { wave: game.wave, total });
  if (game.finished) {
    return { label: say(game.phase === 'won' ? 'wonShort' : 'lostShort'), title, countdown: '', content: '', enemies: [], enabled: false };
  }
  const enemies = next ? waveEnemies(game, next) : [];
  return { label: say('running'), title, countdown: '', content: say(next ? 'next' : 'lastWave'), enemies, enabled: false };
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
export function endScreen(game: Game, say: Say): { title: string; detail: string } | null {
  if (!game.finished) return null;
  const total = game.level.waves.length;
  if (game.phase === 'lost') return { title: say('lost'), detail: say('lostDetail', { wave: game.wave, total }) };
  const lives = game.lives === 1 ? say('oneLife') : say('manyLives', { lives: game.lives });
  const waves = total === 1 ? say('onlyWave') : say('allWaves', { waves: total });
  return { title: say('won'), detail: say('wonDetail', { waves, lives }) };
}

const REFUSALS: Record<BuildReason, StringKey> = {
  finished: 'refusedFinished',
  'unknown-tower': 'refusedTower',
  outside: 'refusedOutside',
  path: 'refusedPath',
  terrain: 'refusedTerrain',
  occupied: 'refusedOccupied',
  money: 'refusedMoney',
};

/** El motivo de `canBuild` para el jugador. Una mecánica escribe el suyo ya como texto. */
export function refusalText(reason: string, say: Say): string {
  return Object.hasOwn(REFUSALS, reason) ? say(REFUSALS[reason as BuildReason]) : reason;
}
