import { describe, expect, it } from 'vitest';
import { starResult } from '../../src/engine/core/stars';

const won = (lives: number, starting = 20, limits = [0.5, 0.9]) => starResult(limits, lives, starting).won;

describe('starResult', () => {
  it('ganar da una estrella, y cada límite alcanzado, otra', () => {
    expect([1, 9, 10, 17, 18, 20].map((lives) => won(lives))).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('los límites son parte de las vidas iniciales de ese nivel', () => {
    expect([4, 5, 8, 9].map((lives) => won(lives, 10))).toEqual([1, 2, 2, 3]);
    expect([2, 3, 4, 5].map((lives) => won(lives, 5))).toEqual([1, 2, 2, 3]);
    expect(won(1, 1)).toBe(3);
  });

  it('un límite exacto no se pierde por el redondeo', () => {
    // 100 × 0,29 da 28,999999999999996 y 100 × 0,07, 7,000000000000001.
    expect(won(29, 100, [0.29])).toBe(2);
    expect(won(7, 100, [0.07])).toBe(2);
    expect(starResult([0.07], 6, 100).next).toEqual({ stars: 2, lives: 7 });
  });

  it('puede haber más o menos de tres', () => {
    expect(starResult([0.25, 0.5, 0.75, 1], 20, 20)).toEqual({ won: 5, total: 5 });
    expect(starResult([1], 19, 20)).toEqual({ won: 1, total: 2, next: { stars: 2, lives: 20 } });
  });

  it('dice con cuántas vidas se consigue la siguiente', () => {
    expect(starResult([0.5, 0.9], 3, 20).next).toEqual({ stars: 2, lives: 10 });
    expect(starResult([0.5, 0.9], 12, 20).next).toEqual({ stars: 3, lives: 18 });
    expect(starResult([0.5, 0.9], 12, 20).total).toBe(3);
    // Con pocas vidas, dos límites caen en la misma: se dice la mayor.
    expect(starResult([0.5, 0.6], 0, 2).next).toEqual({ stars: 2, lives: 1 });
    expect(starResult([0.6, 0.9], 1, 2).next).toEqual({ stars: 3, lives: 2 });
  });
});
