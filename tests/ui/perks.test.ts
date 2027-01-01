import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateArt, type ArtPack } from '../../src/engine/render/art';
import { createSay } from '../../src/engine/strings';
import { OwnedPerks, perkRows, starsEarned } from '../../src/engine/ui/perks';
import { Progress, type ProgressStore } from '../../src/engine/ui/progress';
import { withTexts } from '../../src/engine/ui/texts';

const def = {
  id: 'juego',
  name: 'Juego',
  stars: [0.5, 0.9],
  difficulties: [{ id: 'facil', name: 'Fácil' }, { id: 'normal', name: 'Normal', default: true }],
  towers: { arco: { name: 'Arco' } },
  enemies: {},
  levels: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
  perks: [
    { id: 'acero', name: 'Acero', costs: [1, 3], each: { towerDamage: 0.05 } },
    { id: 'libro', name: 'Libro', costs: [2], each: { spellCooldown: -0.1, startingMoney: 0.1 } },
  ],
} as unknown as GameDefinition;
const say = createSay();
const memoryStore = (data: Record<string, string> = {}): ProgressStore & { data: Record<string, string> } => ({
  data,
  getItem: (key) => data[key] ?? null,
  setItem: (key, value) => void (data[key] = value),
});

describe('las estrellas para gastar', () => {
  it('son las de todas las dificultades que hay', () => {
    const progress = new Progress(() => memoryStore());
    progress.win('juego', 'a', 3);
    progress.win('juego', 'b', 1);
    progress.win('juego', 'a', 2, 'facil');
    progress.win('juego', 'a', 3, 'retirada');
    expect(starsEarned(def, progress)).toEqual({ won: 6, total: 12 });
    const { difficulties, ...plain } = def;
    expect(difficulties).toBeDefined();
    expect(starsEarned(plain as GameDefinition, progress)).toEqual({ won: 4, total: 6 });
  });
});

describe('las mejoras compradas', () => {
  it('se recuerdan, y deshacer también', () => {
    const store = memoryStore();
    new OwnedPerks(() => store).set('juego', { acero: 2 });
    const again = new OwnedPerks(() => store);
    expect(again.of('juego')).toEqual({ acero: 2 });
    expect(again.of('otro')).toEqual({});
    again.set('juego', { acero: 1 });
    expect(new OwnedPerks(() => store).of('juego')).toEqual({ acero: 1 });
  });

  it('sin poder guardar, o con lo guardado estropeado, se sigue', () => {
    const closed = new OwnedPerks(() => {
      throw new Error('prohibido');
    });
    closed.set('juego', { acero: 1 });
    expect(closed.of('juego')).toEqual({ acero: 1 });
    for (const text of ['{', '3', 'null', '[1]']) {
      expect(new OwnedPerks(() => memoryStore({ 'tower-defense/mejoras/juego': text })).of('juego')).toEqual({});
    }
  });
});

describe('las filas de la pantalla', () => {
  it('dicen lo que hace ahora, lo que hará y si se puede pagar', () => {
    const [acero, libro] = perkRows(def, { acero: 1 }, 3, say);
    expect(acero).toMatchObject({ id: 'acero', level: 1, levels: 2, cost: 3, canBuy: false, now: '+5 % de daño', next: '+10 % de daño' });
    expect(libro).toMatchObject({ level: 0, cost: 2, canBuy: true, now: null, next: '+10 % de dinero inicial, −10 % de recarga de los hechizos' });
  });

  it('completa, no hay nada más que comprar', () => {
    expect(perkRows(def, { acero: 2 }, 12, say)[0]).toMatchObject({ cost: null, canBuy: false, next: null, now: '+10 % de daño' });
  });
});

describe('sus nombres en un estilo', () => {
  const pack = (perks: unknown): ArtPack => ({ id: 'p', name: 'P', texts: { perks } }) as ArtPack;
  it('cambian sin tocar lo que hacen, y se comprueban', () => {
    expect(withTexts(def, pack({ acero: { name: 'Láser' } })).perks![0]).toEqual({ ...def.perks![0], name: 'Láser' });
    const found = validateArt(pack({ acero: { name: 3 }, rara: { name: 'X' } }), { ...def, towers: {}, levels: [] }).map(({ where }) => where);
    expect(found).toEqual(['texts.perks.acero.name', 'texts.perks.rara']);
  });
});
