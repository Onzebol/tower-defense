import { describe, expect, it } from 'vitest';
import { Game, type Hit } from '../../src/engine/core/game';
import type { AttackDef, GameDefinition } from '../../src/engine/core/types';
import { addEffect, DURATION, effectsFor, fallingOver, progressOf, type Effect } from '../../src/engine/render/effects';

const definition: GameDefinition = {
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  towers: { torre: { name: 'Torre', cost: 0, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 10, speed: 1, reward: 5 }, jefe: { name: 'Jefe', health: 10, speed: 1, reward: 5, damage: 3 } },
  levels: [{ id: 'uno', name: 'Uno', map: { cols: 5, rows: 2, paths: { a: [[0, 0], [4, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] }],
};
const game = new Game(definition, 'uno');
const tower = game.build('torre', 2, 1)!;
const hit = (attack: Partial<AttackDef> = {}, target: Hit['target'] = game.spawn('peon')): Hit => ({ tower, attack: { damage: 1, projectile: 'bala', ...attack }, x: 1.5, y: 0.5, target });
const impact = (attack?: Partial<AttackDef>, area = true, target?: Hit['target']) => effectsFor({ type: 'impact', hit: hit(attack, target), area });

describe('effectsFor', () => {
  it('un impacto con área es una explosión con su radio, y nada más', () => {
    expect(impact({ splash: 1.5 })).toEqual([{ kind: 'blast', x: 1.5, y: 0.5, radius: 1.5, projectile: 'bala' }]);
  });

  it('sin área, o con la mecánica apagada, es un destello', () => {
    const flash = [{ kind: 'hit', x: 1.5, y: 0.5, projectile: 'bala' }];
    expect(impact()).toEqual(flash);
    expect(impact({ splash: 1.5 }, false)).toEqual(flash);
  });

  it('un disparo que no alcanza a nadie no destella, pero su explosión se ve', () => {
    expect(impact({}, true, null)).toEqual([]);
    expect(impact({ splash: 1 }, true, null)).toHaveLength(1);
  });

  it('un ataque de impacto directo pinta además su rayo', () => {
    expect(impact({ delivery: 'instant' }).map(({ kind }) => kind)).toEqual(['beam', 'hit']);
    expect(impact({ delivery: 'instant', splash: 1 }).map(({ kind }) => kind)).toEqual(['beam', 'blast']);
  });

  it('un golpe a una zona ocupa su radio, aunque no alcance a nadie ni haya daño en área', () => {
    const strike: Hit = { tower: null, attack: { damage: 1, projectile: 'lluvia' }, x: 3, y: 1, target: null, radius: 2 };
    expect(effectsFor({ type: 'impact', hit: strike, area: false })).toEqual([{ kind: 'strike', x: 3, y: 1, radius: 2, projectile: 'lluvia' }]);
  });

  it('lo que cae lo hace dentro de la zona, llega al suelo y se desvanece', () => {
    const at = (progress: number) => fallingOver(9, progress, 1);
    for (const progress of [0, 0.3, 0.6, 1]) {
      expect(at(progress)).toHaveLength(9);
      for (const { x, y } of at(progress)) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1);
    }
    expect(at(0).every(({ height, alpha }) => height === 1 && alpha === 1)).toBe(true);
    expect(at(0.6).every(({ height }) => height === 0)).toBe(true);
    expect(at(1).every(({ alpha }) => alpha === 0)).toBe(true);
  });

  it('una baja enseña lo cobrado, y sin recompensa nada', () => {
    const enemy = Object.assign(game.spawn('peon'), { x: 3, y: 0.5 });
    expect(effectsFor({ type: 'kill', enemy, reward: 7 })).toEqual([{ kind: 'kill', x: 3, y: 0.5, amount: 7 }]);
    expect(effectsFor({ type: 'kill', enemy, reward: 0 })).toEqual([]);
  });

  it('quien llega a la meta enseña las vidas que quita', () => {
    const amounts = ['peon', 'jefe'].map((id) => effectsFor({ type: 'leak', enemy: game.spawn(id) }));
    expect(amounts).toMatchObject([[{ kind: 'leak', amount: 1 }], [{ kind: 'leak', amount: 3 }]]);
  });

  it('quien llega sin quitar vidas no enseña nada', () => {
    const enemy = game.spawn('peon');
    expect(effectsFor({ type: 'leak', enemy: { ...enemy, def: { ...enemy.def, damage: 0 } } })).toEqual([]);
  });
});

describe('addEffect', () => {
  const kill = (x: number, start: number, amount = 5) => ({ kind: 'kill' as const, x, y: 0, amount, start });
  const added = (...effects: Parameters<typeof addEffect>[1][]) => {
    const list: Parameters<typeof addEffect>[1][] = [];
    for (const effect of effects) addEffect(list, effect);
    return list;
  };

  it('las bajas de un mismo golpe suman en una cifra, en medio de todas', () => {
    expect(added(kill(1, 3), kill(2, 3, 11), kill(1.5, 3))).toEqual([kill(1.5, 3, 21)]);
  });

  it('la que llega enseguida suma sin mover la cifra', () => {
    expect(added(kill(1, 3), kill(2, 3.1))).toEqual([kill(1, 3, 10)]);
  });

  it('no suman si están lejos, si ha pasado un rato o si son cosas distintas', () => {
    expect(added(kill(1, 3), kill(5, 3))).toHaveLength(2);
    expect(added(kill(1, 3), kill(1, 3.5))).toHaveLength(2);
    expect(added(kill(1, 3), { ...kill(1, 3), kind: 'leak' })).toHaveLength(2);
    expect(added({ kind: 'hit', x: 1, y: 0, projectile: undefined, start: 3 }, { kind: 'hit', x: 1, y: 0, projectile: undefined, start: 3 })).toHaveLength(2);
  });

  it('las vidas salen siempre en la meta: suman con más margen', () => {
    const leak = (start: number, amount: number) => ({ ...kill(1, start, amount), kind: 'leak' as const });
    expect(added(leak(3, 1), leak(3.5, 3))).toEqual([leak(3, 4)]);
    expect(added(leak(3, 1), leak(4, 3))).toHaveLength(2);
  });

  it('no cambia los efectos que recibe', () => {
    const first = kill(1, 3);
    added(first, kill(2, 3));
    expect(first).toEqual(kill(1, 3));
  });
});

describe('progressOf', () => {
  it.each(Object.keys(DURATION) as Effect['kind'][])('«%s» va de 0 a 1 con el tiempo de la partida, y acaba', (kind) => {
    const at = (time: number) => progressOf(kind, 10, 10 + time);
    expect(at(0)).toBe(0);
    expect(at(DURATION[kind] / 2)).toBeCloseTo(0.5);
    expect(at(DURATION[kind] + 1e-9)).toBeNull();
  });
});
