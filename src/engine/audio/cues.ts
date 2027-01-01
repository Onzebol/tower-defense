import type { Game } from '../core/game';
import type { Cue } from './sounds';

/** Avisa de lo que tiene que sonar en una partida. Devuelve la función que deja de escuchar. */
export function listenCues(game: Game, play: (cue: Cue) => void): () => void {
  const area = game.has('areaDamage');
  const levels = new Map<number, number>();
  const { hooks } = game;
  const stops = [
    hooks.on('towerBuilt', () => play({ kind: 'build' })),
    hooks.on('towerChanged', ({ id, level = 0 }) => {
      // También cambia cuando la recalcula otra mecánica: solo suena si ha subido.
      if (level > (levels.get(id) ?? 0)) play({ kind: 'upgrade' });
      levels.set(id, level);
    }),
    hooks.on('towerRemoved', () => play({ kind: 'sell' })),
    hooks.on('towerFired', ({ stats }) => play({ kind: 'shot', projectile: stats.attack.projectile })),
    hooks.on('impact', ({ attack, radius }) => {
      // Un golpe suelto no suena: ya ha sonado su disparo.
      if (radius !== undefined || (area && attack.splash)) play({ kind: 'blast', projectile: attack.projectile });
    }),
    hooks.on('enemyKilled', () => play({ kind: 'kill' })),
    hooks.on('enemyLeaked', () => play({ kind: 'leak' })),
    hooks.on('waveStarted', () => play({ kind: 'wave' })),
    hooks.on('enemySpawned', ({ defId }) => {
      if (game.bosses?.has(defId)) play({ kind: 'boss' });
    }),
    hooks.on('waveCleared', () => {
      // Tras la última suena la victoria.
      if (game.nextWave) play({ kind: 'clear' });
    }),
    hooks.on('gameWon', () => play({ kind: 'won' })),
    hooks.on('gameLost', () => play({ kind: 'lost' })),
  ];
  return () => stops.forEach((stop) => stop());
}
