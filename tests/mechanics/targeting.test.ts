import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (targeting: MechanicSetting): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  mechanics: { targeting },
  towers: { arco: { name: 'Arco', cost: 50, range: 9, cooldown: 100, attack: { damage: 1, delivery: 'instant' } } },
  enemies: { peon: { name: 'Peón', health: 100, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 12, rows: 2, paths: { a: [[0, 0], [11, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});

/** Columna y vida de cada uno. La torre está en la 5. */
const SCENE = { adelantado: [9, 50], duro: [7, 90], pegado: [5, 40], flojo: [3, 10], rezagado: [1, 60] } as const;

function scene(targeting: MechanicSetting) {
  const game = new Game(definition(targeting), 'uno');
  game.hooks.filter('enemySpeed', () => 0);
  const names = new Map<Enemy, string>();
  for (const [name, [col, health]] of Object.entries(SCENE)) {
    const enemy = game.spawn('peon');
    names.set(Object.assign(enemy, { x: col + 0.5, y: 0.5, health, traveled: col, remaining: enemy.path.length - col }), name);
  }
  const tower = game.build('arco', 5, 1)!;
  const action = () => game.towerActions(tower).find(({ id }) => id === 'targeting');
  /** A quién dispara. */
  const shoot = () => {
    tower.cooldownLeft = 0;
    game.step(STEP);
    return names.get(tower.target!);
  };
  return { game, tower, action, shoot };
}

it('apagada, dispara al más adelantado y no ofrece elegir', () => {
  const { action, shoot } = scene(false);
  expect(shoot()).toBe('adelantado');
  expect(action()).toBeUndefined();
});

describe('targeting encendida', () => {
  it.each([
    ['first', 'adelantado'],
    ['last', 'rezagado'],
    ['strong', 'duro'],
    ['weak', 'flojo'],
    ['close', 'pegado'],
  ])('con «%s» dispara al %s', (mode, name) => {
    expect(scene({ default: mode }).shoot()).toBe(name);
  });

  it('entre dos iguales, al más adelantado', () => {
    for (const mode of ['strong', 'weak']) {
      const { game, shoot } = scene({ default: mode });
      for (const enemy of game.enemies) enemy.health = 50;
      expect(shoot(), mode).toBe('adelantado');
    }
    // Sin el de la columna 5, los de la 3 y la 7 quedan a la misma distancia.
    const { game, shoot } = scene({ default: 'close' });
    game.enemies.find(({ traveled }) => traveled === 5)!.alive = false;
    expect(shoot()).toBe('duro');
  });

  it('la acción rota por los modos que se ofrecen, en su orden, y vuelve al primero', () => {
    const { action, shoot } = scene({ modes: ['strong', 'close', 'first'] });
    const seen = Array.from({ length: 4 }, () => {
      const { label, detail, enabled, choice, run } = action()!;
      expect([label, enabled, choice]).toEqual(['Dispara al', true, true]);
      const target = shoot();
      run();
      return [detail, target];
    });
    expect(seen).toEqual([['más fuerte', 'duro'], ['más cercano', 'pegado'], ['primero', 'adelantado'], ['más fuerte', 'duro']]);
  });

  it('una torre nueva empieza en `default`, y cada una lleva el suyo', () => {
    const { game, tower, action } = scene({ default: 'weak' });
    expect(tower.targetMode).toBe('weak');
    action()!.run();
    expect(tower.targetMode).toBe('close');
    expect(game.build('arco', 6, 1)!.targetMode).toBe('weak');
  });

  it('sin `default`, empieza en el primero de la lista', () => {
    expect(scene(true).tower.targetMode).toBe('first');
    expect(scene({ modes: ['last', 'first'] }).tower.targetMode).toBe('last');
  });

  it('con un solo modo, la acción está deshabilitada', () => {
    const { action, tower } = scene({ modes: ['strong'] });
    expect(action()).toMatchObject({ detail: 'más fuerte', enabled: false });
    action()!.run();
    expect(tower.targetMode).toBe('strong');
  });

  it('ignora los modos que no existen', () => {
    expect(scene({ modes: ['raro', 'last'], default: 'raro' }).shoot()).toBe('rezagado');
    expect(scene({ modes: ['raro'] }).shoot()).toBe('adelantado');
  });

  it('no cambia nada en una torre vendida ni con la partida acabada', () => {
    const { game, tower, action } = scene(true);
    const { run } = action()!;
    game.removeTower(tower);
    run();
    expect(tower.targetMode).toBe('first');
  });
});

describe('datos de targeting', () => {
  const problems = (setting: MechanicSetting) => validateGame(definition(setting), [mechanicsCheck()]).map(({ level, where }) => [level, where]);

  it('acepta los correctos', () => {
    expect(problems(true)).toEqual([]);
    expect(problems({ modes: ['last', 'strong'], default: 'strong' })).toEqual([]);
  });

  it.each([
    [{ modes: [] }, ['error', 'mechanics.targeting.modes']],
    [{ modes: ['first', 'raro'] }, ['note', 'mechanics.targeting.modes[1]']],
    [{ modes: ['first'], default: 'last' }, ['note', 'mechanics.targeting.default']],
    [{ default: 'raro' }, ['note', 'mechanics.targeting.default']],
  ])('avisa con %j', (setting, problem) => {
    expect(problems(setting)).toEqual([problem]);
  });
});
