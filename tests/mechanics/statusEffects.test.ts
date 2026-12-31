import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { StatusEffect } from '../../src/engine/core/mechanics/statusEffects';
import type { AttackDef, EnemyDef, GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const cold: StatusEffect = { type: 'frío', duration: 2, speedFactor: 0.5 };
const poison: StatusEffect = { type: 'veneno', duration: 3, dps: 10 };

const definition = (statusEffects: MechanicSetting, effects?: unknown, enemy: Partial<EnemyDef> = {}, attack: Partial<AttackDef> = {}): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  mechanics: { statusEffects },
  towers: {
    torre: { name: 'Torre', cost: 0, range: 50, cooldown: 100, attack: { damage: 1, delivery: 'instant', effects: effects as StatusEffect[], ...attack } },
  },
  enemies: { peon: { name: 'Peón', health: 100, speed: 1, reward: 5, ...enemy } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 30, rows: 3, paths: { a: [[0, 0], [29, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});

const run = (game: Game, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) game.step(STEP);
};

/** Un enemigo al que acaban de disparar una vez. */
function shot(def: GameDefinition) {
  const game = new Game(def, 'uno');
  const enemy = game.spawn('peon');
  const tower = game.build('torre', 0, 1)!;
  game.step(STEP);
  expect(enemy.health).toBe(def.enemies.peon!.health - 1);
  const { traveled } = enemy;
  return { game, enemy, tower, advanced: () => enemy.traveled - traveled };
}

describe('statusEffects apagada', () => {
  it('un ataque con efectos no frena ni daña de más', () => {
    const { game, enemy, advanced } = shot(definition(false, [cold, poison]));
    run(game, 2);
    expect(advanced()).toBeCloseTo(2);
    expect(enemy.health).toBe(99);
  });
});

describe('statusEffects encendida', () => {
  it('frena mientras dura, y después vuelve a su velocidad', () => {
    const { game, advanced } = shot(definition(true, [cold]));
    run(game, 2);
    expect(advanced()).toBeCloseTo(1);
    run(game, 1);
    expect(advanced()).toBeCloseTo(2);
  });

  it('repetirlo lo renueva: ni frena más ni suma su duración', () => {
    const { game, tower, advanced } = shot(definition(true, [cold]));
    run(game, 1);
    tower.cooldownLeft = 0;
    run(game, 2);
    expect(advanced()).toBeCloseTo(1.5, 1);
    run(game, 1);
    expect(advanced()).toBeCloseTo(2.5, 1);
  });

  it('con varios que frenan manda el más fuerte, y al acabar queda el otro', () => {
    const { game, advanced } = shot(definition(true, [{ ...cold, duration: 3 }, { type: 'red', duration: 1, speedFactor: 0.2 }]));
    run(game, 1);
    expect(advanced()).toBeCloseTo(0.2);
    run(game, 1);
    expect(advanced()).toBeCloseTo(0.7);
  });

  it('con speedFactor 0 se queda quieto', () => {
    const { game, advanced } = shot(definition(true, [{ ...cold, speedFactor: 0 }]));
    run(game, 2);
    expect(advanced()).toBe(0);
  });

  it('dps quita esa vida por segundo; dos iguales no se suman, y dos tipos distintos sí', () => {
    const one = shot(definition(true, [poison]));
    run(one.game, 1);
    expect(one.enemy.health).toBeCloseTo(89);
    run(one.game, 5);
    expect(one.enemy.health).toBeCloseTo(69);
    const several = shot(definition(true, [poison, { ...poison, dps: 4 }, { ...poison, type: 'fuego', dps: 6 }]));
    run(several.game, 1);
    expect(several.enemy.health).toBeCloseTo(83);
  });

  it('el daño en el tiempo puede matar: paga la recompensa y cuenta para la torre', () => {
    const { game, tower } = shot(definition(true, [poison], { health: 10 }));
    const kills: unknown[] = [];
    game.hooks.on('enemyKilled', (_, by, reward) => kills.push([by, reward]));
    run(game, 1);
    expect(kills).toEqual([[tower, 5]]);
    expect(game.money).toBe(105);
  });

  it('no pasa por el filtro de daño: las resistencias no lo cambian', () => {
    const def = definition(true, [poison], { resist: { tóxico: 0.5 } }, { damage: 2, damageType: 'tóxico' });
    def.mechanics!.resistances = true;
    const { game, enemy } = shot(def);
    run(game, 1);
    expect(enemy.health).toBeCloseTo(89);
  });

  it('un enemigo inmune recibe el impacto, pero no el efecto', () => {
    const { game, enemy, advanced } = shot(definition(true, [cold, poison], { immune: ['frío'] }));
    run(game, 1);
    expect(advanced()).toBeCloseTo(1);
    expect(enemy.health).toBeCloseTo(89);
  });

  it('las fichas dicen el efecto y la inmunidad', () => {
    const stun = { type: 'golpe', duration: 0.5, speedFactor: 0 };
    const game = new Game(definition(true, [{ ...cold, speedFactor: 0.55, duration: 1.8 }, stun, poison], { immune: ['frío'] }), 'uno');
    expect(game.describeStats(game.def.towers.torre!).slice(3)).toEqual([
      { label: 'Frena', value: '45 %' },
      { label: 'Dura', value: '1,8 s' },
      { label: 'Para', value: '0,5 s' },
      { label: 'Daño por segundo', value: '10' },
      { label: 'Dura', value: '3 s' },
    ]);
    expect(game.describeEnemy('peon').slice(3)).toEqual([{ label: 'Inmune a frío', value: '' }]);
  });
});

describe('validación', () => {
  const problems = (def: GameDefinition) => validateGame(def, [mechanicsCheck()]).map(({ level, where }) => [level, where]);

  it('cada efecto tiene tipo, duración y algo que hacer', () => {
    expect(problems(definition(true, [cold, poison]))).toEqual([]);
    const at = 'towers.torre.attack.effects';
    expect(problems(definition(true, []))).toEqual([['error', at]]);
    expect(problems(definition(true, [{ duration: 1, dps: 1 }]))).toEqual([['error', `${at}[0].type`]]);
    expect(problems(definition(true, [{ ...cold, duration: 0 }]))).toEqual([['error', `${at}[0].duration`]]);
    expect(problems(definition(true, [{ ...poison, dps: 0 }]))).toEqual([['error', `${at}[0].dps`]]);
    for (const speedFactor of [-0.1, 1.5, 'lento']) {
      expect(problems(definition(true, [{ ...cold, speedFactor }]))).toEqual([['error', `${at}[0].speedFactor`]]);
    }
    expect(problems(definition(true, [{ type: 'nada', duration: 1 }]))).toEqual([['error', `${at}[0]`]]);
  });

  it('también en las mejoras', () => {
    const def = definition(true, [cold]);
    def.mechanics!.upgrades = true;
    def.towers.torre!.upgrades = [{ cost: 1, attack: { effects: [{ ...cold, duration: -1 }] } }];
    expect(problems(def)).toEqual([['error', 'towers.torre.upgrades[0].attack.effects[0].duration']]);
  });

  it('immune es una lista de textos; ser inmune a algo que nadie hace es una nota', () => {
    expect(problems(definition(true, [cold], { immune: 'frío' as never }))).toEqual([['error', 'enemies.peon.immune']]);
    expect(problems(definition(true, [cold], { immune: [3 as never] }))).toEqual([['error', 'enemies.peon.immune[0]']]);
    expect(problems(definition(true, [cold], { immune: ['frio'] }))).toEqual([['note', 'enemies.peon.immune[0]']]);
  });

  it('apagada, sus datos son solo notas', () => {
    expect(problems(definition(false, [cold], { immune: ['frío'] }))).toEqual([
      ['note', 'towers.torre.attack.effects'],
      ['note', 'enemies.peon.immune'],
    ]);
  });
});
