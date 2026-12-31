import { expect, it } from 'vitest';
import { ScreenAwake } from '../../src/engine/ui/awake';

/** Un navegador de mentira que cuenta los permisos pedidos y los que siguen vivos. */
function fakeLock(fail = false) {
  const state = { requests: 0, held: 0, dropAll: () => {} };
  const request = async () => {
    state.requests++;
    if (fail) throw new Error('batería baja');
    state.held++;
    const listeners: (() => void)[] = [];
    let alive = true;
    const drop = () => {
      if (!alive) return;
      alive = false;
      state.held--;
      for (const listener of listeners) listener();
    };
    state.dropAll = drop;
    return { release: async () => drop(), addEventListener: (_: 'release', listener: () => void) => void listeners.push(listener) };
  };
  return { state, request };
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

it('mantiene la pantalla encendida mientras se pide, con un solo permiso', async () => {
  const { state, request } = fakeLock();
  const awake = new ScreenAwake(request);
  for (let i = 0; i < 5; i++) awake.set(true);
  await settle();
  awake.set(true);
  expect(state).toMatchObject({ requests: 1, held: 1 });
  awake.set(false);
  await settle();
  expect(state.held).toBe(0);
});

it('si deja de hacer falta antes de que llegue el permiso, lo suelta', async () => {
  const { state, request } = fakeLock();
  const awake = new ScreenAwake(request);
  awake.set(true);
  awake.set(false);
  await settle();
  expect(state).toMatchObject({ requests: 1, held: 0 });
});

it('pausar y seguir muy deprisa no deja un permiso colgado', async () => {
  const { state, request } = fakeLock();
  const awake = new ScreenAwake(request);
  awake.set(true);
  awake.set(false);
  awake.set(true);
  await settle();
  expect(state).toMatchObject({ requests: 1, held: 1 });
});

it('lo vuelve a pedir si el navegador lo quita, como al cambiar de aplicación', async () => {
  const { state, request } = fakeLock();
  const awake = new ScreenAwake(request);
  awake.set(true);
  await settle();
  state.dropAll();
  awake.set(true);
  await settle();
  expect(state).toMatchObject({ requests: 2, held: 1 });
});

it('si el navegador se niega, no insiste en cada fotograma', async () => {
  const { state, request } = fakeLock(true);
  const awake = new ScreenAwake(request);
  for (let i = 0; i < 5; i++) {
    awake.set(true);
    await settle();
  }
  expect(state.requests).toBe(1);
  awake.set(false);
  awake.set(true);
  expect(state.requests).toBe(2);
});

it('sin soporte no hace nada', () => {
  expect(() => new ScreenAwake(undefined).set(true)).not.toThrow();
});
