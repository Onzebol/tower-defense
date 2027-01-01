import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { afterWin, campaignSteps, ChosenDifficulty, isOpen, pendingLevel, Progress, starTotal, type ProgressStore } from '../../src/engine/ui/progress';

const game = (ids: string[], campaign = true): GameDefinition =>
  ({ id: 'juego', name: 'Juego', campaign, levels: ids.map((id) => ({ id, name: id.toUpperCase() })) }) as unknown as GameDefinition;

const abc = game(['a', 'b', 'c']);
const states = (def: GameDefinition, beaten: string[], free = false) => campaignSteps(def, new Set(beaten), free).map(({ state }) => state);

const memoryStore = (data: Record<string, string> = {}): ProgressStore & { data: Record<string, string> } => ({
  data,
  getItem: (key) => data[key] ?? null,
  setItem: (key, value) => void (data[key] = value),
});

describe('la campaña', () => {
  it('al empezar solo está abierto el primero, y cada victoria abre el siguiente', () => {
    expect(states(abc, [])).toEqual(['open', 'closed', 'closed']);
    expect(states(abc, ['a'])).toEqual(['beaten', 'open', 'closed']);
    expect(states(abc, ['a', 'b', 'c'])).toEqual(['beaten', 'beaten', 'beaten']);
  });

  it('un nivel superado se puede repetir aunque se añada otro antes', () => {
    expect(states(game(['a', 'nuevo', 'b', 'c']), ['a', 'b'])).toEqual(['beaten', 'open', 'beaten', 'open']);
  });

  it('sin campaña, o con todo abierto para probar, no hay niveles cerrados', () => {
    expect(states(game(['a', 'b'], false), [])).toEqual(['open', 'open']);
    expect(states(abc, ['a'], true)).toEqual(['beaten', 'open', 'open']);
    expect(isOpen(abc, new Set(), 'c')).toBe(false);
    expect(isOpen(abc, new Set(), 'c', true)).toBe(true);
  });

  it('toca el primero sin superar, y ninguno cuando están todos', () => {
    expect(pendingLevel(abc, new Set())?.id).toBe('a');
    expect(pendingLevel(abc, new Set(['a']))?.id).toBe('b');
    expect(pendingLevel(abc, new Set(['a', 'b', 'c']))).toBeUndefined();
  });

  it('al ganar viene el siguiente, y tras el último se acaba la campaña', () => {
    expect(afterWin(abc, new Set(['a']), 'a')).toMatchObject({ next: { id: 'b' }, complete: false });
    expect(afterWin(abc, new Set(['a', 'b', 'c']), 'c')).toEqual({ next: undefined, complete: true });
    // Ganar el último con otros pendientes, con todo abierto, no la completa.
    expect(afterWin(abc, new Set(['c']), 'c')).toEqual({ next: undefined, complete: false });
    expect(afterWin(game(['a'], false), new Set(['a']), 'a').complete).toBe(false);
  });
});

describe('las estrellas de cada dificultad', () => {
  it('van aparte, y la campaña es la misma', () => {
    const store = memoryStore();
    const progress = new Progress(() => store);
    progress.win('juego', 'a', 3, 'facil');
    progress.win('juego', 'b', 2);
    for (const each of [progress, new Progress(() => store)]) {
      expect([...each.of('juego')].sort()).toEqual(['a', 'b']);
      expect([...each.starsOf('juego', 'facil')]).toEqual([['a', 3]]);
      expect([...each.starsOf('juego')]).toEqual([['b', 2]]);
      expect([...each.starsOf('juego', 'dificil')]).toEqual([]);
    }
  });

  it('ganar en una no toca la marca de las demás, aunque lo haga otra pestaña', () => {
    const store = memoryStore();
    const [one, two] = [new Progress(() => store), new Progress(() => store)];
    one.win('juego', 'a', 1);
    two.win('juego', 'a', 3, 'facil');
    one.win('juego', 'a', 2, 'dificil');
    const saved = new Progress(() => store);
    expect(['', 'facil', 'dificil'].map((id) => saved.starsOf('juego', id).get('a'))).toEqual([1, 3, 2]);
  });

  it('lo guardado antes de que las hubiera es de la de por defecto', () => {
    for (const old of ['{"version":1,"beaten":["a"]}', '{"version":1,"beaten":["a"],"stars":{"a":1}}']) {
      const progress = new Progress(() => memoryStore({ 'tower-defense/progreso/juego': old }));
      expect([...progress.starsOf('juego')]).toEqual([['a', 1]]);
      expect([...progress.starsOf('juego', 'facil')]).toEqual([]);
    }
  });

  it.each(['7', '[]', '{"facil":3}', '{"facil":{"a":"x","b":0}}'])('si lo guardado de las demás es %s, no cuenta', (difficulties) => {
    const saved = `{"version":1,"beaten":["a"],"stars":{"a":2},"difficulties":${difficulties}}`;
    const progress = new Progress(() => memoryStore({ 'tower-defense/progreso/juego': saved }));
    expect([...progress.starsOf('juego', 'facil')]).toEqual([]);
    expect(progress.starsOf('juego').get('a')).toBe(2);
  });

  it('sin almacén se recuerdan mientras la página está abierta', () => {
    const progress = new Progress(() => { throw new Error('prohibido'); });
    progress.win('juego', 'a', 3, 'facil');
    expect(progress.starsOf('juego', 'facil').get('a')).toBe(3);
    expect(progress.of('juego').has('a')).toBe(true);
  });
});

describe('la dificultad elegida', () => {
  const def = { ...abc, difficulties: [{ id: 'facil', name: 'F' }, { id: 'normal', name: 'N', default: true }] };

  it('se recuerda por juego, y al principio es la de por defecto', () => {
    const store = memoryStore();
    const chosen = new ChosenDifficulty(() => store);
    expect(chosen.of(def)?.id).toBe('normal');
    chosen.set('juego', 'facil');
    expect(chosen.of(def)?.id).toBe('facil');
    expect(new ChosenDifficulty(() => store).of(def)?.id).toBe('facil');
    expect(chosen.of({ ...def, id: 'otro' })?.id).toBe('normal');
  });

  it('si ya no existe, o el juego no tiene, no se usa', () => {
    const chosen = new ChosenDifficulty(() => memoryStore({ 'tower-defense/dificultad/juego': 'quitada' }));
    expect(chosen.of(def)?.id).toBe('normal');
    expect(chosen.of(abc)).toBeUndefined();
  });

  it('sin almacén se recuerda mientras la página está abierta', () => {
    const chosen = new ChosenDifficulty(() => { throw new Error('prohibido'); });
    expect(chosen.of(def)?.id).toBe('normal');
    chosen.set('juego', 'facil');
    expect(chosen.of(def)?.id).toBe('facil');
  });
});

describe('el total de estrellas', () => {
  it('suma las de los niveles que hay, sin pasar del máximo de cada uno', () => {
    const def = { ...abc, stars: [0.5, 0.9] };
    expect(starTotal(def, new Map())).toEqual({ won: 0, total: 9 });
    expect(starTotal(def, new Map([['a', 3], ['b', 1], ['viejo', 3]]))).toEqual({ won: 4, total: 9 });
    expect(starTotal({ ...abc, stars: [1] }, new Map([['a', 3]]))).toEqual({ won: 2, total: 6 });
  });
});

describe('el progreso guardado', () => {
  it('se recuerda al volver a abrir, y cada juego lleva el suyo', () => {
    const store = memoryStore();
    new Progress(() => store).win('juego', 'a');
    const later = new Progress(() => store);
    expect([...later.of('juego')]).toEqual(['a']);
    expect([...later.of('otro')]).toEqual([]);
    expect(Object.keys(store.data)).toEqual(['tower-defense/progreso/juego']);
  });

  it('dos pestañas suman lo que superan', () => {
    const store = memoryStore();
    const [one, two] = [new Progress(() => store), new Progress(() => store)];
    one.of('juego');
    two.win('juego', 'a');
    one.win('juego', 'b');
    expect([...new Progress(() => store).of('juego')].sort()).toEqual(['a', 'b']);
  });

  it('guarda la mejor marca de estrellas: repetir un nivel no la baja', () => {
    const store = memoryStore();
    const progress = new Progress(() => store);
    progress.win('juego', 'a', 2);
    progress.win('juego', 'a', 1);
    progress.win('juego', 'b', 1);
    progress.win('juego', 'b', 3);
    expect([...new Progress(() => store).starsOf('juego')]).toEqual([['a', 2], ['b', 3]]);
    expect([...new Progress(() => store).of('juego')]).toEqual(['a', 'b']);
  });

  it('dos pestañas se quedan con la mejor marca de las dos', () => {
    const store = memoryStore();
    const [one, two] = [new Progress(() => store), new Progress(() => store)];
    one.win('juego', 'a', 1);
    two.win('juego', 'a', 3);
    one.win('juego', 'a', 2);
    expect(one.starsOf('juego').get('a')).toBe(3);
    expect(new Progress(() => store).starsOf('juego').get('a')).toBe(3);
  });

  it('lo superado antes de que hubiera estrellas se conserva y cuenta con una', () => {
    const store = memoryStore({ 'tower-defense/progreso/juego': '{"version":1,"beaten":["a","b"]}' });
    const progress = new Progress(() => store);
    expect([...progress.starsOf('juego')]).toEqual([['a', 1], ['b', 1]]);
    progress.win('juego', 'b', 2);
    expect([...new Progress(() => store).starsOf('juego')]).toEqual([['a', 1], ['b', 2]]);
  });

  it.each(['7', '[]', '{"a":"3"}', '{"a":-2}', '{"a":1.5}'])('si las estrellas guardadas son %s, queda una', (stars) => {
    const saved = `{"version":1,"beaten":["a"],"stars":${stars}}`;
    expect([...new Progress(() => memoryStore({ 'tower-defense/progreso/juego': saved })).starsOf('juego')]).toEqual([['a', 1]]);
  });

  it.each(['{', 'null', '[]', '7', '{"version":2,"beaten":["a"]}', '{"version":1}', '{"version":1,"beaten":"a"}'])('si lo guardado es %s, se empieza de cero', (saved) => {
    expect([...new Progress(() => memoryStore({ 'tower-defense/progreso/juego': saved })).of('juego')]).toEqual([]);
  });

  it('se ignora lo que no sea un id, y los niveles que ya no existen no cambian nada', () => {
    const beaten = new Progress(() => memoryStore({ 'tower-defense/progreso/juego': '{"version":1,"beaten":["a",3,null,"viejo"]}' })).of('juego');
    expect([...beaten]).toEqual(['a', 'viejo']);
    expect(states(abc, [...beaten])).toEqual(['beaten', 'open', 'closed']);
  });

  it.each([
    ['no hay almacén', () => { throw new Error('bloqueado'); }],
    ['no deja leer ni escribir', () => ({ getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('lleno'); } })],
  ] as [string, () => ProgressStore][])('si %s, se avanza igual mientras no se cierre', (_, open) => {
    const progress = new Progress(open);
    progress.win('juego', 'a');
    expect(isOpen(abc, progress.of('juego'), 'b')).toBe(true);
  });
});
