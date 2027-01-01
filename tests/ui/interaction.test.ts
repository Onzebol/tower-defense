import { describe, expect, it } from 'vitest';
import type { BuildCheck } from '../../src/engine/core/game';
import type { Cell } from '../../src/engine/core/types';
import { IDLE, interact, type Interaction, type UserInput } from '../../src/engine/ui/interaction';

/** Solo se puede construir en la fila 0. */
const canBuild = (_tower: string, _col: number, row: number): BuildCheck =>
  row === 0 ? { ok: true } : { ok: false, reason: 'path' };
const send = (state: Interaction, input: UserInput) => interact(state, input, canBuild);

const placing: Interaction = { mode: 'placing', towerId: 'arco', cell: null };
const confirming: Interaction = { mode: 'confirming', towerId: 'arco', cell: [1, 0] };
const press = (cell: Cell | null, pointer: 'mouse' | 'touch'): UserInput => ({ type: 'press', cell, pointer });

describe('apuntar un hechizo', () => {
  const aiming: Interaction = { mode: 'aiming', spellId: 'rayo', at: null };
  const here = { x: 3.2, y: 1.7 };

  it('su botón empieza a apuntar, y volver a pulsarlo cancela', () => {
    for (const state of [IDLE, placing, confirming, { mode: 'selected', tower: 1 } as const, { ...aiming, spellId: 'otro' }]) {
      expect(send(state, { type: 'aim', spellId: 'rayo' })).toEqual({ state: aiming });
    }
    expect(send({ ...aiming, at: here }, { type: 'aim', spellId: 'rayo' })).toEqual({ state: IDLE });
    expect(send(aiming, { type: 'cancel' })).toEqual({ state: IDLE });
    expect(send(aiming, { type: 'choose', towerId: 'arco' })).toEqual({ state: placing });
  });

  it('el área sigue al puntero, y al pulsar se lanza justo ahí, con ratón y con dedo', () => {
    expect(send(aiming, { type: 'point', cell: [3, 1], at: here })).toEqual({ state: { ...aiming, at: here } });
    expect(send({ ...aiming, at: here }, { type: 'point', cell: null, at: null })).toEqual({ state: aiming });
    for (const pointer of ['mouse', 'touch'] as const) {
      expect(send(aiming, { type: 'press', cell: [3, 1], at: here, pointer, tower: 4 })).toEqual({ state: IDLE, cast: { spellId: 'rayo', ...here } });
    }
  });

  it('fuera del mapa no se lanza, y se sigue apuntando', () => {
    expect(send({ ...aiming, at: here }, { type: 'press', cell: null, at: null, pointer: 'touch' })).toEqual({ state: aiming });
    expect(send(aiming, { type: 'wave' })).toEqual({ state: aiming });
  });
});

describe('interact', () => {
  it('elegir una torre en la barra pasa a «colocando»; elegir otra la cambia', () => {
    expect(send(IDLE, { type: 'choose', towerId: 'arco' })).toEqual({ state: placing });
    expect(send(confirming, { type: 'choose', towerId: 'mago' }).state).toEqual({ ...placing, towerId: 'mago' });
  });

  it('pulsar la oleada enseña sus enemigos y volver a pulsarla los quita; colocando una torre no hace nada', () => {
    const wave: Interaction = { mode: 'wave' };
    expect(send(IDLE, { type: 'wave' })).toEqual({ state: wave });
    expect(send({ mode: 'selected', tower: 1 }, { type: 'wave' })).toEqual({ state: wave });
    expect(send(wave, { type: 'wave' })).toEqual({ state: IDLE });
    expect(send(wave, press([3, 1], 'touch'))).toEqual({ state: IDLE });
    expect(send(wave, { type: 'choose', towerId: 'arco' })).toEqual({ state: placing });
    expect(send(confirming, { type: 'wave' })).toEqual({ state: confirming });
  });

  it('volver a elegir la misma torre cancela', () => {
    for (const state of [placing, confirming]) {
      expect(send(state, { type: 'choose', towerId: 'arco' })).toEqual({ state: IDLE });
    }
  });

  it('con ratón, la vista previa sigue al cursor y un clic en una casilla válida construye', () => {
    const { state } = send(placing, { type: 'point', cell: [3, 0] });
    expect(state).toEqual({ ...placing, cell: [3, 0] });
    expect(send(state, press([3, 0], 'mouse'))).toEqual({ state: IDLE, build: { towerId: 'arco', cell: [3, 0] } });
    expect(send(state, { type: 'point', cell: null }).state).toEqual(placing);
  });

  it('con el dedo, el primer toque pide confirmar sin construir y el segundo construye', () => {
    const first = send(placing, press([1, 0], 'touch'));
    expect(first).toEqual({ state: confirming });
    const built = { state: IDLE, build: { towerId: 'arco', cell: [1, 0] } };
    expect(send(first.state, { type: 'confirm' })).toEqual(built);
    expect(send(first.state, press([1, 0], 'touch'))).toEqual(built);
  });

  it('tocar otra casilla mientras se confirma mueve la elección', () => {
    expect(send(confirming, press([2, 0], 'touch'))).toEqual({ state: { ...confirming, cell: [2, 0] } });
  });

  it('una casilla inválida no construye y devuelve el motivo', () => {
    for (const pointer of ['mouse', 'touch'] as const) {
      for (const state of [placing, confirming]) {
        expect(send(state, press([1, 1], pointer))).toEqual({ state, refused: 'path' });
      }
    }
  });

  it('confirmar vuelve a comprobar: la casilla puede haber dejado de valer', () => {
    const noMoney = interact(confirming, { type: 'confirm' }, () => ({ ok: false, reason: 'money' }));
    expect(noMoney).toEqual({ state: confirming, refused: 'money' });
  });

  it('cancelar vuelve al estado inicial', () => {
    for (const state of [IDLE, placing, confirming]) expect(send(state, { type: 'cancel' })).toEqual({ state: IDLE });
  });

  it('lo que no viene al caso no cambia nada', () => {
    expect(send(IDLE, press([1, 0], 'mouse'))).toEqual({ state: IDLE });
    expect(send(IDLE, { type: 'point', cell: [1, 0] })).toEqual({ state: IDLE });
    expect(send(placing, { type: 'confirm' })).toEqual({ state: placing });
    expect(send(placing, press(null, 'touch'))).toEqual({ state: placing });
    expect(send(confirming, { type: 'point', cell: [2, 0] })).toEqual({ state: confirming });
  });
});

describe('la torre elegida', () => {
  const selected: Interaction = { mode: 'selected', tower: 7 };
  const touch = (tower?: number): UserInput => ({ type: 'press', cell: [1, 0], pointer: 'touch', ...(tower !== undefined && { tower }) });

  it('tocar una torre la elige; tocar otra la cambia, y tocar la misma o fuera la suelta', () => {
    expect(send(IDLE, touch(7))).toEqual({ state: selected });
    expect(send(selected, touch(8))).toEqual({ state: { mode: 'selected', tower: 8 } });
    for (const input of [touch(7), touch(), press(null, 'mouse'), { type: 'cancel' } as const]) {
      expect(send(selected, input)).toEqual({ state: IDLE });
    }
  });

  it('elegir una de la barra la suelta, y mover el ratón no', () => {
    expect(send(selected, { type: 'choose', towerId: 'arco' })).toEqual({ state: placing });
    expect(send(selected, { type: 'point', cell: [2, 0] })).toEqual({ state: selected });
  });

  it('mientras se construye, tocar una torre no la elige', () => {
    expect(send(placing, { ...touch(7), cell: [1, 1] } as UserInput)).toEqual({ state: placing, refused: 'path' });
  });
});
