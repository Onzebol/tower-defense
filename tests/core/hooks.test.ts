import { describe, expect, it } from 'vitest';
import { Hooks } from '../../src/engine/core/hooks';

interface Events {
  hit: [enemy: string, damage: number];
  won: [];
}
interface Filters {
  damage: [value: number, enemy: string];
  speed: [value: number];
}
const create = () => new Hooks<Events, Filters>();

describe('eventos', () => {
  it('emit sin oyentes no falla', () => {
    expect(() => create().emit('won')).not.toThrow();
  });

  it('los oyentes reciben los datos, en el orden en que se registraron', () => {
    const hooks = create();
    const calls: unknown[] = [];
    hooks.on('hit', (enemy, damage) => calls.push(['a', enemy, damage]));
    hooks.on('hit', (enemy, damage) => calls.push(['b', enemy, damage]));
    hooks.on('won', () => calls.push('otro evento'));
    hooks.emit('hit', 'peon', 5);
    expect(calls).toEqual([['a', 'peon', 5], ['b', 'peon', 5]]);
  });

  it('la función que devuelve on da de baja al oyente', () => {
    const hooks = create();
    let calls = 0;
    const off = hooks.on('won', () => calls++);
    hooks.emit('won');
    off();
    hooks.emit('won');
    expect(calls).toBe(1);
  });

  it('cada baja quita solo su registro, aunque se repita la función o la baja', () => {
    const hooks = create();
    let calls = 0;
    const listener = () => void calls++;
    const off = hooks.on('won', listener);
    hooks.on('won', listener);
    off();
    off();
    hooks.emit('won');
    expect(calls).toBe(1);
  });

  it('darse de baja durante un emit no hace que se salte a otro oyente', () => {
    const hooks = create();
    const calls: string[] = [];
    const off = hooks.on('won', () => {
      calls.push('a');
      off();
    });
    hooks.on('won', () => calls.push('b'));
    hooks.emit('won');
    hooks.emit('won');
    expect(calls).toEqual(['a', 'b', 'b']);
  });

  it('un oyente añadido durante un emit espera al siguiente', () => {
    const hooks = create();
    let late = 0;
    const off = hooks.on('won', () => {
      off();
      hooks.on('won', () => late++);
    });
    hooks.emit('won');
    expect(late).toBe(0);
    hooks.emit('won');
    expect(late).toBe(1);
  });
});

describe('filtros', () => {
  it('apply sin pasos devuelve el valor intacto', () => {
    expect(create().apply('damage', 7, 'peon')).toBe(7);
  });

  it('los pasos se encadenan en orden y cada uno recibe el contexto', () => {
    const hooks = create();
    const seen: string[] = [];
    hooks.filter('damage', (value, enemy) => {
      seen.push(enemy);
      return value + 1;
    });
    hooks.filter('damage', (value, enemy) => {
      seen.push(enemy);
      return value * 10;
    });
    expect(hooks.apply('damage', 2, 'peon')).toBe(30);
    expect(seen).toEqual(['peon', 'peon']);
    expect(hooks.apply('speed', 2)).toBe(2);
  });
});

it('los nombres y los datos equivocados no compilan', () => {
  // Lo comprueba `npm run typecheck`: no hace falta ejecutarlo.
  const _onlyTypes = (hooks: Hooks<Events, Filters>) => {
    // @ts-expect-error: el evento no existe
    hooks.on('lost', () => {});
    // @ts-expect-error: el evento no existe
    hooks.emit('lost');
    // @ts-expect-error: el dato es de otro tipo
    hooks.emit('hit', 'peon', 'cinco');
    // @ts-expect-error: falta un dato
    hooks.emit('hit', 'peon');
    // @ts-expect-error: el oyente espera otro tipo
    hooks.on('hit', (enemy: number) => enemy);
    // @ts-expect-error: el filtro no existe
    hooks.filter('armor', (value: number) => value);
    // @ts-expect-error: el paso devuelve otro tipo
    hooks.filter('damage', () => 'cinco');
    // @ts-expect-error: falta el contexto
    hooks.apply('damage', 5);
    // @ts-expect-error: el valor es de otro tipo
    hooks.apply('speed', 'cinco');
  };
  expect(_onlyTypes).toBeTypeOf('function');
});
