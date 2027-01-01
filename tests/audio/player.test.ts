import { describe, expect, it } from 'vitest';
import { Muted } from '../../src/engine/audio/player';

describe('el silencio', () => {
  const store = (data: Record<string, string> = {}) => ({ data, getItem: (key: string) => data[key] ?? null, setItem: (key: string, value: string) => void (data[key] = value) });

  it('de entrada suena, y lo elegido se recuerda', () => {
    const saved = store();
    const muted = new Muted(() => saved);
    expect(muted.value).toBe(false);
    muted.value = true;
    expect(new Muted(() => saved).value).toBe(true);
    muted.value = false;
    expect(new Muted(() => saved).value).toBe(false);
  });

  it('sin poder guardar, vale mientras dure la página', () => {
    const muted = new Muted(() => {
      throw new Error('prohibido');
    });
    muted.value = true;
    expect(muted.value).toBe(true);
  });
});
