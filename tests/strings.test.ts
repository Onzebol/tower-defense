import { describe, expect, it } from 'vitest';
import { Checker } from '../src/engine/core/validate';
import { checkStrings, createSay, STRINGS } from '../src/engine/strings';

describe('los textos de la interfaz', () => {
  it('sin cambios, salen los de siempre, con sus datos puestos', () => {
    const say = createSay();
    expect(say('money')).toBe('Dinero');
    expect(say('waveTitle', { wave: 2, total: 9 })).toBe('Oleada 2 de 9');
  });

  it('manda el último que lo cambia: el estilo sobre la aplicación, y esta sobre los de siempre', () => {
    const say = createSay({ money: 'Oro', lives: 'Almas' }, { money: 'Créditos' });
    expect([say('money'), say('lives'), say('wave')]).toEqual(['Créditos', 'Almas', 'Oleada']);
    expect(createSay(undefined, { waveTitle: '{total}/{wave}' })('waveTitle', { wave: 2, total: 9 })).toBe('9/2');
  });

  it('avisa de un texto que no existe, de uno que no es texto y de un dato que ese texto no tiene', () => {
    const check = new Checker();
    checkStrings({ dinero: 'x', money: 3, waveTitle: 'Asalto {ola}', launch: 'Ya' }, 'texts', check);
    expect(check.problems.map(({ level, where }) => [level, where])).toEqual([
      ['note', 'texts.dinero'],
      ['error', 'texts.money'],
      ['note', 'texts.waveTitle'],
    ]);
  });

  it('ninguno está vacío', () => {
    for (const [key, text] of Object.entries(STRINGS)) expect(text, key).not.toBe('');
  });
});
