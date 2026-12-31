import { describe, expect, it } from 'vitest';
import type { Mechanic } from '../../src/engine/core/mechanics';
import type { MechanicSetting } from '../../src/engine/core/types';
import { mechanicsChoice, mechanicsJson, showsMechanics, toggle } from '../../src/engine/ui/mechanicsChoice';

const mechanic = (id: string): Mechanic => ({ id, name: id.toUpperCase(), description: `Lo que hace ${id}.`, defaults: { nivel: 1 }, install: () => {} });
const catalog = ['bono', 'venta', 'vuelo'].map(mechanic);
const game = (mechanics?: Record<string, MechanicSetting>) => ({ ...(mechanics && { mechanics }) });
const choice = (mechanics?: Record<string, MechanicSetting>, on: string[] = [], off: string[] = []) => mechanicsChoice(game(mechanics), catalog, { on, off });
const marked = ({ list }: ReturnType<typeof choice>) => list.filter(({ on }) => on).map(({ id }) => id);

describe('mechanicsChoice', () => {
  it('sin cambios, lo que dice el juego, con nombre y descripción', () => {
    const own = choice({ venta: true, bono: { nivel: 3 }, vuelo: false });
    expect(marked(own)).toEqual(['bono', 'venta']);
    expect(own.list[0]).toEqual({ id: 'bono', name: 'BONO', description: 'Lo que hace bono.', on: true });
    expect(own).toMatchObject({ on: [], off: [], overrides: {}, changed: false, unknown: [] });
    expect(marked(choice())).toEqual([]);
  });

  it('`on` enciende una apagada con su configuración por defecto', () => {
    const own = choice({ venta: true }, ['vuelo']);
    expect(marked(own)).toEqual(['venta', 'vuelo']);
    expect(own).toMatchObject({ on: ['vuelo'], overrides: { vuelo: true }, changed: true });
  });

  it('`off` apaga una encendida, y manda sobre `on`', () => {
    expect(choice({ venta: true }, [], ['venta'])).toMatchObject({ off: ['venta'], overrides: { venta: false }, changed: true });
    expect(marked(choice({ venta: true }, ['venta'], ['venta']))).toEqual([]);
  });

  it('pedir lo que el juego ya hace no es un cambio', () => {
    expect(choice({ bono: { nivel: 3 } }, ['bono'], ['venta'])).toMatchObject({ on: [], off: [], overrides: {}, changed: false });
  });

  it('un id desconocido se ignora y se dice, una vez', () => {
    const own = choice({}, ['raro', 'toString'], ['raro']);
    expect(own).toMatchObject({ changed: false, overrides: {}, unknown: ['raro', 'toString'] });
  });
});

describe('toggle', () => {
  it('cambia una y volver a pulsarla lo deshace', () => {
    const def = game({ venta: true });
    const off = toggle(def, catalog, { on: [], off: [] }, 'venta');
    expect(off).toEqual({ on: [], off: ['venta'] });
    expect(toggle(def, catalog, off, 'venta')).toEqual({ on: [], off: [] });
    expect(toggle(def, catalog, off, 'vuelo')).toEqual({ on: ['vuelo'], off: ['venta'] });
  });
});

describe('mechanicsJson', () => {
  it('da las encendidas listas para `game.json`, con la configuración que tuvieran', () => {
    const def = game({ bono: { nivel: 3 }, venta: true });
    expect(JSON.parse(`{${mechanicsJson(def, catalog, { on: ['vuelo'], off: ['venta'] })}}`)).toEqual({ mechanics: { bono: { nivel: 3 }, vuelo: true } });
  });
});

describe('showsMechanics', () => {
  it('sale salvo que el juego la oculte, y con `libre` siempre', () => {
    expect(showsMechanics({}, false)).toBe(true);
    expect(showsMechanics({ mechanicsMenu: false }, false)).toBe(false);
    expect(showsMechanics({ mechanicsMenu: false }, true)).toBe(true);
  });
});
