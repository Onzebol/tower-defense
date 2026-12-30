import type { SpriteDef } from './art';

/** El movimiento de los dibujos. Todo sale de la partida, así que en pausa se para. */

/** Radianes por segundo a los que gira una torreta. */
export const TURN_SPEED = 14;
/** Segundos que dura el retroceso de un disparo. */
const RECOIL_TIME = 0.22;

/** El fotograma de quien ha andado `traveled` casillas. Va con lo andado, y no con el reloj, para que los pies no patinen. */
export function walkFrame({ frames = 1, stride = 1 }: Pick<SpriteDef, 'frames' | 'stride'>, traveled: number): number {
  return Math.floor((traveled / stride) * frames) % frames;
}

/** Gira de `from` hacia `to` por el lado corto, como mucho `step` radianes. */
export function turnToward(from: number, to: number, step: number): number {
  const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return Math.abs(turn) <= step ? to : from + Math.sign(turn) * step;
}

/** Fuerza del retroceso, de 1 a 0, a los `since` segundos del disparo. */
export function recoilAt(since: number | undefined): number {
  return since === undefined ? 0 : Math.max(0, 1 - since / RECOIL_TIME);
}
