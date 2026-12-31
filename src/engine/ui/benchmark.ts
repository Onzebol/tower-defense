import { Game, type Tower } from '../core/game';
import type { GameDefinition } from '../core/types';

/** Una partida cargada a propósito, para medir en un móvil si el dibujo va fluido. */

const TOWERS = 30;
const ENEMIES = 200;

/** El nivel con 30 torres y una oleada de 200 enemigos que no mueren ni llegan enseguida. */
export function heavyGame(def: GameDefinition, levelId: string): Game {
  const kinds = Object.keys(def.enemies);
  const groups = kinds.map((enemy, i) => ({
    enemy,
    count: Math.floor(ENEMIES / kinds.length) + (i < ENEMIES % kinds.length ? 1 : 0),
    interval: 0.1,
  }));
  const heavy: GameDefinition = {
    ...def,
    enemies: Object.fromEntries(Object.entries(def.enemies).map(([id, enemy]) => [id, { ...enemy, health: 1e9, speed: 0.8 }])),
    levels: def.levels.map((level) => (level.id === levelId ? { ...level, startingMoney: 1e6, startingLives: 1e6, waves: [{ groups }] } : level)),
  };
  const game = new Game(heavy, levelId);
  const { cols, rows } = game.map;
  const ids = Object.keys(game.def.towers);
  const built: Tower[] = [];
  // De tres en tres casillas, y luego los huecos: así quedan repartidas por el mapa.
  for (let i = 0; i < cols * rows * 3 && built.length < TOWERS; i++) {
    const cell = ((i % (cols * rows)) * 3 + Math.floor((i * 3) / (cols * rows))) % (cols * rows);
    const tower = game.build(ids[built.length % ids.length]!, cell % cols, Math.floor(cell / cols));
    if (tower) built.push(tower);
  }
  // Cada impacto cuenta como una baja para el dibujo: nadie muere, pero sus textos también se miden.
  game.hooks.on('hit', ({ tower }, victim) => game.hooks.emit('enemyKilled', victim, tower, victim.def.reward));
  game.startNextWave();
  return game;
}

/** Apunta lo que tarda cada fotograma. */
export class FrameMeter {
  private readonly times: number[] = [];

  add(ms: number): void {
    this.times.push(ms);
  }

  /** La media, y el tiempo a partir del que está el 5 % más lento, en milisegundos. */
  result(): { fps: number; slow: number } | null {
    const { length } = this.times;
    if (length === 0) return null;
    const sorted = [...this.times].sort((a, b) => a - b);
    const total = sorted.reduce((sum, ms) => sum + ms, 0);
    return { fps: Math.round((1000 * length) / total), slow: Math.round(sorted[Math.floor(length * 0.95)]!) };
  }
}
