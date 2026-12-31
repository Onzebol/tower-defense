import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import { buildBar, endScreen, refusalText, waveButton } from '../../src/engine/ui/hud';

const definition = (): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 60, startingLives: 5, timeBetweenWaves: 10 },
  towers: {
    arco: { name: 'Arco', cost: 60, range: 2, cooldown: 1, attack: { damage: 5 } },
    mago: { name: 'Mago', cost: 61, range: 2, cooldown: 1, attack: { damage: 5 } },
  },
  enemies: {
    peon: { name: 'Peón', health: 10, speed: 1, reward: 0 },
    jefe: { name: 'Jefe', health: 10, speed: 1, reward: 0, damage: 9 },
  },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      map: { cols: 3, rows: 2, paths: { camino: [[0, 0], [2, 0]] } },
      waves: [
        { groups: [{ enemy: 'peon', count: 2 }, { enemy: 'jefe', count: 1 }, { enemy: 'peon', count: 3 }] },
        { groups: [{ enemy: 'jefe', count: 1 }] },
      ],
    },
  ],
});
const create = () => new Game(definition(), 'uno');
function clearWave(game: Game) {
  game.startNextWave();
  while (game.phase === 'wave') {
    game.step(STEP);
    for (const enemy of game.enemies) game.damage(enemy, Infinity, null);
  }
}

describe('waveButton', () => {
  it('antes de la primera: lanzar, con lo que trae sumado por enemigo', () => {
    expect(waveButton(create())).toEqual({
      label: 'Lanzar',
      title: 'Oleada 1 de 2',
      countdown: '',
      content: '',
      enemies: [{ id: 'peon', name: 'Peón', count: 5 }, { id: 'jefe', name: 'Jefe', count: 1 }],
      enabled: true,
    });
  });

  it('en curso: deshabilitado, con lo que viene después', () => {
    const game = create();
    game.startNextWave();
    expect(waveButton(game)).toEqual({
      label: 'En curso',
      title: 'Oleada 1 de 2',
      countdown: '',
      content: 'Después:',
      enemies: [{ id: 'jefe', name: 'Jefe', count: 1 }],
      enabled: false,
    });
  });

  it('con cuenta atrás: los segundos que quedan, y el bonus si lo hay', () => {
    const game = create();
    clearWave(game);
    game.step(STEP);
    expect(waveButton(game)).toMatchObject({ label: 'Lanzar', title: 'Oleada 2 de 2', countdown: 'sale en 10 s', enabled: true });
    game.hooks.filter('earlyBonus', () => 12);
    expect(waveButton(game).label).toBe('Lanzar · +12');
  });

  it('en la última lo dice, y al acabar enseña el resultado', () => {
    const won = create();
    clearWave(won);
    won.startNextWave();
    expect(waveButton(won)).toMatchObject({ content: 'Es la última', enemies: [] });
    clearWave(won);
    expect(waveButton(won)).toEqual({ label: 'Victoria', title: 'Oleada 2 de 2', countdown: '', content: '', enemies: [], enabled: false });

    const lost = create();
    lost.spawn('jefe');
    lost.step(10);
    expect(waveButton(lost)).toMatchObject({ label: 'Derrota', enabled: false });
  });
});

it('buildBar marca las torres que no se pueden pagar', () => {
  const game = create();
  expect(buildBar(game)).toEqual([
    { id: 'arco', name: 'Arco', cost: 60, affordable: true },
    { id: 'mago', name: 'Mago', cost: 61, affordable: false },
  ]);
  game.money = 0;
  expect(buildBar(game).some((tower) => tower.affordable)).toBe(false);
});

describe('endScreen', () => {
  it('no hay pantalla final mientras se juega', () => {
    expect(endScreen(create())).toBeNull();
  });

  it('dice cómo ha acabado', () => {
    const won = create();
    clearWave(won);
    clearWave(won);
    expect(endScreen(won)).toEqual({ title: '¡Victoria!', detail: 'Has superado las 2 oleadas con 5 vidas.' });
    won.lives = 1;
    expect(endScreen(won)?.detail).toBe('Has superado las 2 oleadas con 1 vida.');

    const lost = create();
    lost.startNextWave();
    lost.spawn('jefe');
    lost.step(10);
    expect(endScreen(lost)).toEqual({ title: 'Derrota', detail: 'Han pasado en la oleada 1 de 2.' });
  });
});

it('refusalText explica los motivos del núcleo y deja pasar los de las mecánicas', () => {
  expect(refusalText('money')).toBe('No tienes dinero suficiente.');
  expect(refusalText('path')).toBe('No se puede construir en el camino.');
  expect(refusalText('Solo en los solares.')).toBe('Solo en los solares.');
});
