import { describe, expect, it } from 'vitest';
import { listenCues } from '../../src/engine/audio/cues';
import { Crowd, type Cue } from '../../src/engine/audio/sounds';
import { Game, STEP } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';

const definition = (mechanics = {}): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 2 },
  mechanics: { areaDamage: true, bosses: true, selling: true, upgrades: true, spells: true, ...mechanics },
  spells: { rayo: { name: 'Rayo', cooldown: 1, radius: 1, attack: { damage: 1, projectile: 'chispa' } } },
  towers: {
    arco: { name: 'Arco', cost: 5, range: 9, cooldown: 1, attack: { damage: 50, projectile: 'flecha' }, upgrades: [{ cost: 1, range: 10 }] },
    bomba: { name: 'Bomba', cost: 5, range: 9, cooldown: 1, attack: { damage: 50, splash: 1, projectile: 'bala' } },
  },
  enemies: { peon: { name: 'Peón', health: 10, speed: 1, reward: 1 }, jefe: { name: 'Jefe', health: 10, speed: 50, reward: 1, boss: true } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 6, rows: 2, paths: { a: [[0, 0], [5, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }, { groups: [{ enemy: 'jefe', count: 1 }] }] },
  ],
}) as unknown as GameDefinition;

function record(mechanics = {}) {
  const game = new Game(definition(mechanics), 'uno');
  const heard: string[] = [];
  const stop = listenCues(game, (cue) => heard.push('projectile' in cue ? `${cue.kind}:${cue.projectile}` : cue.kind));
  return { game, heard, stop, wave: () => {
    game.startNextWave();
    while (game.phase === 'wave') game.step(STEP);
  } };
}

describe('qué suena en una partida', () => {
  it('construir, mejorar y vender', () => {
    const { game, heard } = record();
    const tower = game.build('arco', 2, 1)!;
    for (const id of ['upgrade', 'sell']) game.towerActions(tower).find((action) => action.id === id)!.run();
    expect(heard).toEqual(['build', 'upgrade', 'sell']);
  });

  it('recalcular una torre sin mejorarla no suena', () => {
    const { game, heard } = record();
    game.refreshTower(game.build('arco', 2, 1)!);
    expect(heard).toEqual(['build']);
  });

  it('una oleada: entra, disparo, baja y superada', () => {
    const { game, heard, wave } = record();
    game.build('arco', 2, 1);
    wave();
    expect(heard).toEqual(['build', 'wave', 'shot:flecha', 'kill', 'clear']);
  });

  it('una explosión suena donde hay daño en área, y con la mecánica apagada no', () => {
    for (const [areaDamage, times] of [[true, 1], [false, 0]] as const) {
      const { game, heard, wave } = record({ areaDamage });
      game.build('bomba', 2, 1);
      wave();
      expect(heard.filter((cue) => cue === 'blast:bala')).toHaveLength(times);
    }
  });

  it('un hechizo suena al golpear', () => {
    const { game, heard } = record();
    game.startNextWave();
    game.spells!.cast('rayo', 3, 1);
    game.step(STEP);
    expect(heard).toEqual(['wave', 'blast:chispa']);
  });

  it('el jefe se anuncia, y la última oleada suena a victoria y no a oleada superada', () => {
    const { game, heard, wave } = record();
    game.build('arco', 2, 1);
    wave();
    heard.length = 0;
    wave();
    expect(heard.slice(0, 2)).toEqual(['wave', 'boss']);
    expect(heard.at(-1)).toBe('won');
    expect(heard).not.toContain('clear');
  });

  it('perder vidas y perder la partida', () => {
    const { heard, wave } = record();
    wave();
    expect(heard).toEqual(['wave', 'leak', 'clear']);
    wave();
    expect(heard.slice(-2)).toEqual(['leak', 'lost']);
  });

  it('al dejar de escuchar, calla', () => {
    const { game, heard, stop } = record();
    stop();
    game.build('arco', 2, 1);
    expect(heard).toEqual([]);
  });
});

describe('cuántos suenan a la vez', () => {
  const shot: Cue = { kind: 'shot', projectile: 'flecha' };
  const other = (i: number): Cue => ({ kind: 'shot', projectile: `p${i}` });

  it('dos iguales muy seguidos son uno', () => {
    const crowd = new Crowd();
    expect([0, 0.01, 0.2].map((now) => crowd.admit(shot, now, 0.1))).toEqual([true, false, true]);
    expect(crowd.admit({ kind: 'blast', projectile: 'flecha' }, 0.2, 0.1)).toBe(true);
  });

  it('los de la batalla tienen un tope, que se libera al acabar', () => {
    const crowd = new Crowd();
    const admitted = Array.from({ length: 20 }, (_, i) => crowd.admit(other(i), 0, 0.5)).filter(Boolean);
    expect(admitted.length).toBe(Crowd.MAX);
    expect(crowd.admit(other(30), 0.4, 0.5)).toBe(false);
    expect(crowd.admit(other(30), 0.6, 0.5)).toBe(true);
  });

  it('los avisos suenan siempre, aunque esté lleno', () => {
    const crowd = new Crowd();
    for (let i = 0; i < 20; i++) crowd.admit(other(i), 0, 0.5);
    for (const kind of ['leak', 'boss', 'won'] as const) expect(crowd.admit({ kind }, 0, 1)).toBe(true);
  });
});
