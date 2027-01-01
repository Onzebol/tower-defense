import type { BuildCheck, Tower } from '../core/game';
import type { Point } from '../core/map';
import type { Cell } from '../core/types';

/** Qué está haciendo el jugador con las torres. */
export type Interaction =
  | { mode: 'idle' }
  /** Mira la ficha de una torre construida. */
  | { mode: 'selected'; tower: Tower['id'] }
  /** Mira qué enemigos trae la oleada que viene. */
  | { mode: 'wave' }
  /** Ha elegido torre. `cell` es la casilla bajo el ratón; con el dedo no hay. */
  | { mode: 'placing'; towerId: string; cell: Cell | null }
  /** Con el dedo: ha elegido casilla y falta confirmar. */
  | { mode: 'confirming'; towerId: string; cell: Cell }
  /** Va a lanzar un hechizo. `at` es el punto del mapa bajo el puntero. */
  | { mode: 'aiming'; spellId: string; at: Point | null };

export type UserInput =
  | { type: 'choose'; towerId: string }
  | { type: 'aim'; spellId: string }
  /** El ratón se mueve sobre el mapa, o sale de él. `at` es el punto exacto. */
  | { type: 'point'; cell: Cell | null; at?: Point | null }
  /** `tower`: la torre que hay ahí. */
  | { type: 'press'; cell: Cell | null; at?: Point | null; pointer: 'mouse' | 'touch'; tower?: Tower['id'] | undefined }
  /** Pulsa los enemigos de la oleada. */
  | { type: 'wave' }
  | { type: 'confirm' }
  | { type: 'cancel' };

export interface Outcome {
  state: Interaction;
  /** Hay que construir esto. */
  build?: { towerId: string; cell: Cell };
  /** Hay que lanzar este hechizo aquí. */
  cast?: { spellId: string; x: number; y: number };
  /** Por qué no se puede: el motivo de `canBuild`. */
  refused?: string;
}

export const IDLE: Interaction = { mode: 'idle' };

/** Lo que pasa con cada gesto. No toca la partida: dice qué construir. */
export function interact(
  state: Interaction,
  input: UserInput,
  canBuild: (towerId: string, col: number, row: number) => BuildCheck,
): Outcome {
  if (input.type === 'cancel') return { state: IDLE };
  if (input.type === 'choose') {
    const same = (state.mode === 'placing' || state.mode === 'confirming') && state.towerId === input.towerId;
    return { state: same ? IDLE : { mode: 'placing', towerId: input.towerId, cell: null } };
  }
  if (input.type === 'aim') {
    const same = state.mode === 'aiming' && state.spellId === input.spellId;
    return { state: same ? IDLE : { mode: 'aiming', spellId: input.spellId, at: null } };
  }
  if (state.mode === 'aiming') {
    if (input.type !== 'point' && input.type !== 'press') return { state };
    const at = input.at ?? null;
    // Sin confirmar: un hechizo se lanza con prisa.
    if (input.type === 'press' && at) return { state: IDLE, cast: { spellId: state.spellId, x: at.x, y: at.y } };
    return { state: { ...state, at } };
  }
  const looking = state.mode === 'idle' || state.mode === 'selected' || state.mode === 'wave';
  // Mientras se coloca una torre, ese hueco enseña sus cifras.
  if (input.type === 'wave') return { state: !looking ? state : state.mode === 'wave' ? IDLE : { mode: 'wave' } };
  if (looking) {
    if (input.type !== 'press') return { state };
    const same = state.mode === 'selected' && state.tower === input.tower;
    return { state: input.tower === undefined || same ? IDLE : { mode: 'selected', tower: input.tower } };
  }

  const { towerId } = state;
  if (input.type === 'point') {
    return { state: state.mode === 'placing' ? { ...state, cell: input.cell } : state };
  }
  const cell = input.type === 'press' ? input.cell : state.mode === 'confirming' ? state.cell : null;
  if (!cell) return { state };

  const check = canBuild(towerId, ...cell);
  if (!check.ok) return { state, refused: check.reason };
  const chosenBefore = state.mode === 'confirming' && state.cell[0] === cell[0] && state.cell[1] === cell[1];
  if (input.type === 'press' && input.pointer === 'touch' && !chosenBefore) {
    return { state: { mode: 'confirming', towerId, cell } };
  }
  return { state: IDLE, build: { towerId, cell } };
}
