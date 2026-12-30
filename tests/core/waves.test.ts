import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import type { GameDefinition, WaveDef } from '../../src/engine/core/types';
import { scheduleWave } from '../../src/engine/core/waves';

describe('scheduleWave', () => {
  it('un grupo de 3 con interval 1 y delay 2 aparece en los segundos 2, 3 y 4', () => {
    expect(scheduleWave({ groups: [{ enemy: 'peon', count: 3, interval: 1, delay: 2 }] }, 'camino')).toEqual([
      { at: 2, enemy: 'peon', path: 'camino' },
      { at: 3, enemy: 'peon', path: 'camino' },
      { at: 4, enemy: 'peon', path: 'camino' },
    ]);
  });

  it('sin delay ni interval salen desde el segundo 0, cada segundo', () => {
    expect(scheduleWave({ groups: [{ enemy: 'peon', count: 2 }] }, 'camino').map((s) => s.at)).toEqual([0, 1]);
  });

  it('dos grupos se intercalan por tiempo y cada uno entra por su camino', () => {
    const wave: WaveDef = {
      groups: [
        { enemy: 'peon', count: 3, interval: 2 },
        { enemy: 'jinete', count: 2, interval: 2, delay: 1, path: 'atajo' },
      ],
    };
    expect(scheduleWave(wave, 'camino').map((s) => `${s.at} ${s.enemy} ${s.path}`)).toEqual([
      '0 peon camino',
      '1 jinete atajo',
      '2 peon camino',
      '3 jinete atajo',
      '4 peon camino',
    ]);
  });

  it('si coinciden en el tiempo, sale antes el grupo escrito primero', () => {
    const groups = [{ enemy: 'b', count: 1 }, { enemy: 'a', count: 1 }];
    expect(scheduleWave({ groups }, 'camino').map((s) => s.enemy)).toEqual(['b', 'a']);
  });
});

const definition = (waves: WaveDef[], timeBetweenWaves?: number): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10, ...(timeBetweenWaves !== undefined && { timeBetweenWaves }) },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 5 } } },
  enemies: {
    peon: { name: 'Peón', health: 10, speed: 1, reward: 0 },
    jefe: { name: 'Jefe', health: 10, speed: 1, reward: 0, damage: 50 },
  },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 3, rows: 2, paths: { camino: [[0, 0], [2, 0]], atajo: [[0, 1], [1, 1]] } }, waves },
  ],
});
const one = (enemy = 'peon', reward?: number): WaveDef => ({
  groups: [{ enemy, count: 1 }],
  ...(reward !== undefined && { reward }),
});
const create = (waves: WaveDef[], timeBetweenWaves?: number) => new Game(definition(waves, timeBetweenWaves), 'uno');
const seconds = (game: Game, count: number) => {
  for (let i = 0; i < Math.round(count * 60); i++) game.step(STEP);
};
const killAll = (game: Game) => {
  for (const enemy of [...game.enemies]) game.damage(enemy, Infinity, null);
};

describe('oleadas en la partida', () => {
  it('la primera espera al jugador, aunque haya cuenta atrás entre oleadas', () => {
    const game = create([one(), one()], 5);
    seconds(game, 60);
    expect(game).toMatchObject({ phase: 'build', wave: 0, countdown: null });
    expect(game.nextWave).toBe(game.level.waves[0]);
  });

  it('los enemigos entran a su hora y por su camino', () => {
    const game = create([{ groups: [{ enemy: 'peon', count: 2, interval: 1, delay: 1, path: 'atajo' }] }]);
    const seen: [second: number, path: string][] = [];
    game.hooks.on('enemySpawned', (enemy: Enemy) => seen.push([Math.round(game.time * 60) / 60, enemy.path.id]));
    const started: number[] = [];
    game.hooks.on('waveStarted', (wave) => started.push(wave));
    seconds(game, 3);
    expect(game.startNextWave()).toBe(true);
    expect(started).toEqual([1]);
    expect(game).toMatchObject({ phase: 'wave', wave: 1 });
    seconds(game, 3);
    expect(seen).toEqual([[4, 'atajo'], [5, 'atajo']]);
  });

  it('no se puede lanzar una oleada mientras hay otra en curso', () => {
    const game = create([one(), one()]);
    game.startNextWave();
    expect(game.startNextWave()).toBe(false);
    expect(game.wave).toBe(1);
  });

  it('se supera cuando no quedan enemigos vivos ni por salir, y entonces se cobra', () => {
    const game = create([{ reward: 25, groups: [{ enemy: 'peon', count: 2, interval: 1 }] }, one()]);
    const cleared: number[] = [];
    game.hooks.on('waveCleared', (wave) => cleared.push(wave));
    game.startNextWave();
    seconds(game, 0.5);
    killAll(game);
    game.step(STEP);
    expect(game.enemies).toEqual([]);
    expect(game).toMatchObject({ phase: 'wave', money: 100 }); // Falta uno por salir.
    seconds(game, 1);
    expect(game).toMatchObject({ phase: 'wave', money: 100 }); // Ha salido y sigue vivo.
    killAll(game);
    game.step(STEP);
    expect(game).toMatchObject({ phase: 'build', money: 125, countdown: null });
    seconds(game, 1);
    expect(cleared).toEqual([1]);
    expect(game.money).toBe(125);
  });

  it('una oleada también se supera si sus enemigos llegan a la meta y quedan vidas', () => {
    const game = create([one(), one()]);
    game.startNextWave();
    seconds(game, 3);
    expect(game).toMatchObject({ phase: 'build', lives: 9 });
  });

  it('tras la última se gana y la partida se detiene', () => {
    const game = create([one(), one('peon', 5)]);
    const log: string[] = [];
    game.hooks.on('waveCleared', (wave) => log.push(`superada ${wave}`));
    game.hooks.on('gameWon', () => log.push('victoria'));
    for (let i = 0; i < 2; i++) {
      expect(game.startNextWave()).toBe(true);
      seconds(game, 3);
    }
    expect(game).toMatchObject({ phase: 'won', money: 105 });
    expect(game.nextWave).toBeUndefined();
    expect(game.startNextWave()).toBe(false);
    const { time } = game;
    seconds(game, 1);
    expect(game.time).toBe(time);
    expect(log).toEqual(['superada 1', 'superada 2', 'victoria']);
  });

  it('perder la última vida durante la última oleada es derrota, no victoria', () => {
    const game = create([one('jefe', 5)]);
    const log: string[] = [];
    game.hooks.on('waveCleared', () => log.push('superada'));
    game.hooks.on('gameWon', () => log.push('victoria'));
    game.hooks.on('gameLost', () => log.push('derrota'));
    game.startNextWave();
    seconds(game, 3);
    expect(game).toMatchObject({ phase: 'lost', money: 100 });
    expect(log).toEqual(['derrota']);
    expect(game.startNextWave()).toBe(false);
  });
});

describe('cuenta atrás', () => {
  /** Partida con la primera oleada recién superada. */
  const afterFirst = (timeBetweenWaves?: number) => {
    const game = create([one(), one(), one()], timeBetweenWaves);
    game.startNextWave();
    game.step(STEP);
    killAll(game);
    game.step(STEP);
    expect(game).toMatchObject({ phase: 'build', wave: 1 });
    return game;
  };

  it('la siguiente sale sola al acabar', () => {
    const game = afterFirst(10);
    expect(game.countdown).toBe(10);
    seconds(game, 4);
    expect(game.countdown).toBeCloseTo(6);
    seconds(game, 6 - STEP);
    expect(game.phase).toBe('build');
    game.step(STEP);
    expect(game).toMatchObject({ phase: 'wave', wave: 2, countdown: null });
  });

  it('sin timeBetweenWaves no sale sola', () => {
    const game = afterFirst();
    seconds(game, 100);
    expect(game).toMatchObject({ phase: 'build', wave: 1, countdown: null });
  });

  it('adelantarla pasa los segundos restantes al filtro earlyBonus y suma lo que devuelva', () => {
    const game = afterFirst(10);
    game.hooks.filter('earlyBonus', (bonus, secondsEarly) => bonus + Math.round(secondsEarly) * 2);
    seconds(game, 4);
    expect(game.earlyBonus).toBe(12);
    expect(game.money).toBe(100);
    game.startNextWave();
    expect(game.money).toBe(112);
    expect(game.earlyBonus).toBe(0);
  });

  it('no hay bonus si sale sola, si no hay cuenta atrás ni si nadie usa el filtro', () => {
    const bonus = (game: Game) => {
      game.hooks.filter('earlyBonus', () => 50);
      return game;
    };
    const alone = bonus(afterFirst(1));
    seconds(alone, 1);
    expect(alone).toMatchObject({ wave: 2, money: 100 });

    const first = bonus(create([one()], 10));
    first.startNextWave();
    expect(first.money).toBe(100);

    const plain = afterFirst(10);
    plain.startNextWave();
    expect(plain.money).toBe(100);
  });
});
