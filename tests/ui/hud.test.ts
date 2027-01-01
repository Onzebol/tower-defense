import { describe, expect, it } from 'vitest';
import { Game, STEP } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import { bossAhead, bossBars, buildBar, buildInfo, endScreen, refusalText, spellButtons, towerPanel, waveButton, wavePanel } from '../../src/engine/ui/hud';
import { createSay } from '../../src/engine/strings';

const say = createSay();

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

describe('wavePanel', () => {
  it('da la ficha de cada enemigo de la oleada que viene, también con otra en curso', () => {
    const game = create();
    game.hooks.filter('enemyInfo', (lines, { name }) => [...lines, { label: 'Es', value: name }]);
    const panel = wavePanel(game, say)!;
    expect(panel.title).toBe('Oleada 1 de 2');
    expect(panel.enemies.map(({ id, count }) => [id, count])).toEqual([['peon', 5], ['jefe', 1]]);
    expect(panel.enemies[1]!.lines).toEqual(game.describeEnemy('jefe'));
    expect(panel.enemies[1]!.lines).toContainEqual({ label: 'Es', value: 'Jefe' });
    game.startNextWave();
    expect(wavePanel(game, say)).toMatchObject({ title: 'Oleada 2 de 2', enemies: [{ id: 'jefe', count: 1 }] });
  });

  it('no hay nada que enseñar si es la última', () => {
    const game = create();
    clearWave(game);
    game.startNextWave();
    expect(wavePanel(game, say)).toBeNull();
  });
});

describe('los botones de los hechizos', () => {
  const withSpell = (on = true) => {
    const def = definition();
    def.mechanics = { spells: on };
    def.spells = { rayo: { name: 'Rayo', cooldown: 10, radius: 1, attack: { damage: 1, projectile: 'chispa' } } };
    return new Game(def, 'uno');
  };

  it('dicen si se puede lanzar y lo que falta', () => {
    const game = withSpell();
    expect(spellButtons(game, say)).toEqual([{ id: 'rayo', name: 'Rayo', projectile: 'chispa', ready: false, seconds: 0, left: 0, spoken: 'Rayo, sin oleada' }]);
    game.startNextWave();
    expect(spellButtons(game, say)).toMatchObject([{ ready: true, spoken: 'Rayo' }]);
    game.spells!.cast('rayo', 1, 0.5);
    for (let i = 0; i < 2.5 / STEP; i++) game.step(STEP);
    const [button] = spellButtons(game, say);
    expect(button).toMatchObject({ ready: false, seconds: 8, spoken: 'Rayo, se recarga' });
    expect(button!.left).toBeCloseTo(0.75, 1);
  });

  it('con la mecánica apagada no hay', () => {
    expect(spellButtons(withSpell(false), say)).toEqual([]);
  });
});

describe('los jefes', () => {
  const withBoss = (bosses = true) => {
    const def = definition();
    def.mechanics = { bosses };
    def.enemies.jefe!.boss = true;
    return new Game(def, 'uno');
  };

  it('en la oleada que viene, va el primero y señalado', () => {
    expect(waveButton(withBoss(), say).enemies).toEqual([{ id: 'jefe', name: 'Jefe', count: 1, boss: true }, { id: 'peon', name: 'Peón', count: 5 }]);
    expect(wavePanel(withBoss(), say)!.enemies.map(({ id }) => id)).toEqual(['jefe', 'peon']);
    expect(waveButton(withBoss(false), say)).toEqual(waveButton(create(), say));
  });

  it('se anuncia mientras se espera a su oleada, no con otra en curso', () => {
    const game = withBoss();
    expect(bossAhead(game)).toBe('Jefe');
    game.startNextWave();
    expect(bossAhead(game)).toBeNull();
    expect(waveButton(game, say).enemies[0]).toMatchObject({ id: 'jefe', boss: true });
    expect(bossAhead(withBoss(false))).toBeNull();
    const noBoss = withBoss();
    noBoss.level.waves[0]!.groups = [{ enemy: 'peon', count: 1 }];
    expect(bossAhead(noBoss)).toBeNull();
  });

  it('cada uno tiene su barra mientras vive, y hay sitio para tres', () => {
    const game = withBoss();
    expect(bossBars(game)).toEqual([]);
    game.spawn('peon');
    const [boss] = [game.spawn('jefe'), game.spawn('jefe')];
    game.damage(boss!, 4, null);
    expect(bossBars(game)).toMatchObject([{ enemyId: 'jefe', name: 'Jefe', health: 6, total: 10 }, { health: 10, total: 10 }]);
    expect(new Set(bossBars(game).map(({ id }) => id)).size).toBe(2);
    game.damage(boss!, 99, null);
    expect(bossBars(game)).toHaveLength(1);
    for (let i = 0; i < 4; i++) game.spawn('jefe');
    expect(bossBars(game)).toHaveLength(3);
  });

  it('con la mecánica apagada no hay barras', () => {
    const game = withBoss(false);
    game.spawn('jefe');
    expect(bossBars(game)).toEqual([]);
  });
});

describe('waveButton', () => {
  it('antes de la primera: lanzar, con lo que trae sumado por enemigo', () => {
    expect(waveButton(create(), say)).toEqual({
      label: 'Lanzar',
      bonus: '',
      spoken: 'Lanzar',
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
    expect(waveButton(game, say)).toEqual({
      label: 'En curso',
      bonus: '',
      spoken: 'En curso',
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
    expect(waveButton(game, say)).toMatchObject({ label: 'Lanzar', bonus: '', title: 'Oleada 2 de 2', countdown: 'sale en 10 s', enabled: true });
    game.hooks.filter('earlyBonus', () => 12);
    expect(waveButton(game, say)).toMatchObject({ label: 'Lanzar', bonus: '+12', spoken: 'Lanzar, da 12' });
  });

  it('en la última lo dice, y al acabar enseña el resultado', () => {
    const won = create();
    clearWave(won);
    won.startNextWave();
    expect(waveButton(won, say)).toMatchObject({ content: 'Es la última', enemies: [] });
    clearWave(won);
    expect(waveButton(won, say)).toEqual({ label: 'Victoria', bonus: '', spoken: 'Victoria', title: 'Oleada 2 de 2', countdown: '', content: '', enemies: [], enabled: false });

    const lost = create();
    lost.spawn('jefe');
    lost.step(10);
    expect(waveButton(lost, say)).toMatchObject({ label: 'Derrota', enabled: false });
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
    expect(endScreen(create(), say)).toBeNull();
  });

  it('dice cómo ha acabado', () => {
    const won = create();
    clearWave(won);
    clearWave(won);
    expect(endScreen(won, say)).toEqual({ title: '¡Victoria!', detail: 'Has superado las 2 oleadas con 5 vidas.' });
    won.lives = 1;
    expect(endScreen(won, say)?.detail).toBe('Has superado las 2 oleadas con 1 vida.');

    const lost = create();
    lost.startNextWave();
    lost.spawn('jefe');
    lost.step(10);
    expect(endScreen(lost, say)).toEqual({ title: 'Derrota', detail: 'Han pasado en la oleada 1 de 2.' });
  });
});

it('refusalText explica los motivos del núcleo y deja pasar los de las mecánicas', () => {
  expect(refusalText('money', say)).toBe('No tienes dinero suficiente.');
  expect(refusalText('path', say)).toBe('No se puede construir en el camino.');
  expect(refusalText('Solo en los solares.', say)).toBe('Solo en los solares.');
});

describe('la ficha de una torre', () => {
  const lines = (game: Game) => game.describeStats(game.def.towers.arco!);

  it('sin mecánicas, sus cifras y ningún botón ni nivel', () => {
    const game = create();
    const tower = game.build('arco', 0, 1)!;
    expect(towerPanel(game, tower, say)).toEqual({ title: 'Arco', level: '', lines: lines(game), choices: [], actions: [] });
  });

  it('un botón por acción, con lo que cuesta o lo que da, y al final las que dan dinero', () => {
    const game = create();
    const tower = game.build('arco', 0, 1)!;
    tower.maxLevel = 2;
    game.addTowerAction(() => ({ id: 'vender', label: 'Vender', gain: 42, enabled: true, run: () => {} }));
    game.addTowerAction(() => ({ id: 'pulir', label: 'Pulir', detail: 'Brilla', cost: 1500, enabled: false, run: () => {} }));
    game.addTowerAction(() => null);
    expect(towerPanel(game, tower, say)).toMatchObject({
      level: 'Nivel 1 de 3',
      actions: [
        { id: 'pulir', label: 'Pulir', detail: 'Brilla', money: '1500', enabled: false },
        { id: 'vender', label: 'Vender', detail: '', money: '+42', enabled: true },
      ],
    });
  });

  it('lo que se elige va aparte de lo que se compra', () => {
    const game = create();
    const tower = game.build('arco', 0, 1)!;
    game.addTowerAction(() => ({ id: 'modo', label: 'Modo', detail: 'rápido', choice: true, enabled: true, run: () => {} }));
    game.addTowerAction(() => ({ id: 'vender', label: 'Vender', gain: 42, enabled: true, run: () => {} }));
    const { choices, actions } = towerPanel(game, tower, say);
    expect(choices).toEqual([{ id: 'modo', label: 'Modo', detail: 'rápido', money: '', enabled: true }]);
    expect(actions.map(({ id }) => id)).toEqual(['vender']);
  });

  it('cambia cuando la torre cambia', () => {
    const game = create();
    const tower = game.build('arco', 0, 1)!;
    game.hooks.filter('towerStats', (stats) => ({ ...stats, range: 9 }));
    game.refreshTower(tower);
    expect(towerPanel(game, tower, say).lines).toContainEqual({ label: 'Alcance', value: '9' });
  });

  it('antes de comprarla se ven las mismas cifras', () => {
    const game = create();
    expect(buildInfo(game, 'arco')).toEqual({ title: 'Arco', lines: lines(game) });
  });
});
