import { describe, expect, it } from 'vitest';
import { appActions, isApple } from '../../src/pwa/app';

const state = { update: false, prompt: false, apple: false, installed: false };

describe('appActions', () => {
  it('sin nada que ofrecer, no enseña nada', () => {
    expect(appActions(state)).toEqual([]);
    expect(appActions({ ...state, prompt: true, apple: true, installed: true })).toEqual([]);
  });

  it('ofrece instalar con un botón donde se puede, y en iPhone explica cómo', () => {
    expect(appActions({ ...state, prompt: true })).toEqual(['install']);
    expect(appActions({ ...state, apple: true })).toEqual(['install-help']);
  });

  it('la versión nueva se ofrece siempre, y primero', () => {
    expect(appActions({ ...state, update: true, prompt: true })).toEqual(['update', 'install']);
    expect(appActions({ ...state, update: true, installed: true })).toEqual(['update']);
  });
});

it('reconoce un iPhone y un iPad, que se presenta como un Mac con pantalla táctil', () => {
  expect(isApple('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
  expect(isApple('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
  expect(isApple('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
  expect(isApple('Mozilla/5.0 (Linux; Android 15)', 5)).toBe(false);
});
