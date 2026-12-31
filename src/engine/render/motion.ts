import type { Muzzle, SpriteDef } from './art';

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

/** Hacia dónde queda una pieza que aún no ha apuntado: en diagonal, hacia quien mira. */
const RESTING = Math.PI / 4;

/**
 * Qué dibujo toca para apuntar hacia `angle`, en radianes de pantalla. Hay
 * `angles` repartidos de arriba a abajo por la derecha; la izquierda es su espejo.
 */
export function angleView(angles: number, angle = RESTING): { row: number; mirror: boolean } {
  // De 0, arriba, a π, abajo, sin contar el lado.
  const fromUp = Math.acos(Math.min(1, Math.max(-1, -Math.sin(angle))));
  const row = Math.round((fromUp / Math.PI) * (angles - 1));
  return { row, mirror: Math.cos(angle) < 0 && row > 0 && row < angles - 1 };
}

/**
 * El fotograma de una torre a los `since` segundos de disparar. El 0 es el de
 * reposo; los demás acaban en los tiempos de `shot`, que se encogen si la
 * recarga es más corta.
 */
export function shotFrame({ shot }: Pick<SpriteDef, 'shot'>, since: number | undefined, cooldown: number): number {
  const total = shot?.at(-1);
  if (!shot || total === undefined || since === undefined) return 0;
  const pace = Math.min(1, cooldown / total);
  return shot.findIndex((end) => since < end * pace) + 1;
}

/** Lo que se acorta en vertical lo que un arma sobresale, por la vista de tres cuartos. */
const FORESHORTEN = 0.6;
/** Altura del cuerpo de un enemigo a la que llegan los disparos, en casillas. */
export const BODY = 0.35;

/**
 * Lo que un proyectil se aparta, en casillas, de su sitio en el suelo.
 * `direction` es hacia dónde dispara en pantalla (vector unitario) y
 * `progress` va de 0, al salir de la boca del arma, a 1, al llegar.
 */
export function flightOffset({ height, reach }: Muzzle, direction: { x: number; y: number }, progress: number): { x: number; y: number } {
  const left = 1 - Math.min(1, Math.max(0, progress));
  return {
    x: direction.x * reach * left,
    y: (direction.y * reach * FORESHORTEN - height) * left - BODY * (1 - left),
  };
}

/** Segundos que se ve una explosión. */
export const BLAST_TIME = 0.45;

/** El fotograma de una explosión a los `since` segundos, o `null` si ya ha acabado. */
export function blastFrame({ frames = 1 }: Pick<SpriteDef, 'frames'>, since: number): number | null {
  return since >= BLAST_TIME ? null : Math.floor((since / BLAST_TIME) * frames);
}

/** Fuerza del retroceso, de 1 a 0, a los `since` segundos del disparo. */
export function recoilAt(since: number | undefined): number {
  return since === undefined ? 0 : Math.max(0, 1 - since / RECOIL_TIME);
}
