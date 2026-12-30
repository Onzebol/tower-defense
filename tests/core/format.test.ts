import { describe, expect, it } from 'vitest';
import { formatNumber } from '../../src/engine/core/format';

describe('formatNumber', () => {
  it('deja los enteros como están', () => {
    expect(formatNumber(2)).toBe('2');
  });

  it('separa los decimales con coma', () => {
    expect(formatNumber(0.6)).toBe('0,6');
  });

  it('redondea a un decimal', () => {
    expect(formatNumber(1.667)).toBe('1,7');
  });

  it('no deja un «,0» colgando', () => {
    expect(formatNumber(2.04)).toBe('2');
  });
});
