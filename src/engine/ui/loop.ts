import { STEP } from '../core/game';

/** Tope de tiempo real por fotograma: tras un parón, la partida sigue donde estaba. */
const MAX_ELAPSED = 0.1;
const ROUNDING = 1e-9;

/** Reparte el tiempo real en pasos fijos: la partida va igual en cualquier pantalla. */
export class StepLoop {
  private pending = 0;

  /** Pasos que tocan tras `elapsed` segundos reales. */
  steps(elapsed: number, { speed, paused }: { speed: number; paused: boolean }): number {
    if (paused) return 0;
    this.pending += Math.min(elapsed, MAX_ELAPSED) * speed;
    const steps = Math.floor(this.pending / STEP + ROUNDING);
    this.pending = Math.max(0, this.pending - steps * STEP);
    return steps;
  }
}
