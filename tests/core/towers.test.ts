import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy, type Tower } from '../../src/engine/core/game';
import type { GameDefinition, TowerDef } from '../../src/engine/core/types';

const tower = (extra: Partial<TowerDef> = {}): TowerDef => ({
  name: 'Torre',
  cost: 40,
  range: 2,
  cooldown: 0.5,
  attack: { damage: 5, delivery: 'instant' },
  ...extra,
});

const definition = (): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  towers: {
    rayo: tower(),
    arco: tower({ attack: { damage: 5, projectileSpeed: 2 } }),
    cara: tower({ cost: 101 }),
  },
  enemies: {
    peon: { name: 'Peón', health: 10, speed: 1, reward: 7 },
    muro: { name: 'Muro', health: 1e6, speed: 1, reward: 0 },
    jefe: { name: 'Jefe', health: 1e6, speed: 1, reward: 0, damage: 50 },
  },
  levels: [
    {
      id: 'uno',
      name: 'Uno',
      // Un camino recto por la fila 1. La torre de (4, 0) queda a 1 casilla de él.
      map: {
        cols: 9,
        rows: 3,
        layout: ['T........', '.........', '.........'],
        legend: { T: { terrain: 'ground', prop: 'arbol' } },
        paths: { camino: [[0, 1], [8, 1]] },
      },
      waves: [{ groups: [{ enemy: 'peon', count: 1 }] }],
    },
  ],
});

const create = (change: (def: GameDefinition) => void = () => {}) => {
  const def = definition();
  change(def);
  return new Game(def, 'uno');
};

/** Partida con los enemigos quietos y la torre pedida en (4, 0). */
function range(towerId = 'rayo', change?: (def: GameDefinition) => void) {
  const game = create(change);
  game.hooks.filter('enemySpeed', () => 0);
  return { game, tower: game.build(towerId, 4, 0)! };
}

/** Pone un enemigo a `traveled` casillas de la entrada. */
function put(game: Game, enemyId: string, traveled: number): Enemy {
  const enemy = game.spawn(enemyId);
  enemy.traveled = traveled;
  return enemy;
}

const steps = (game: Game, count: number) => {
  for (let i = 0; i < count; i++) game.step(STEP);
};

describe('construir', () => {
  it('cada caso en que no se puede devuelve su motivo', () => {
    const game = create();
    game.build('rayo', 4, 0);
    const reason = (id: string, col: number, row: number) => {
      const check = game.canBuild(id, col, row);
      expect(game.build(id, col, row)).toBeNull();
      return check.ok ? 'ok' : check.reason;
    };
    expect(reason('rayo', 9, 0)).toBe('outside');
    expect(reason('rayo', 3, 1)).toBe('path');
    expect(reason('rayo', 0, 0)).toBe('terrain');
    expect(reason('rayo', 4, 0)).toBe('occupied');
    expect(reason('cara', 5, 0)).toBe('money');
    expect(reason('nada', 5, 0)).toBe('unknown-tower');
    expect(game.towers).toHaveLength(1);
    expect(game.money).toBe(60);
  });

  it('descuenta el coste y emite towerBuilt', () => {
    const game = create();
    const built: Tower[] = [];
    game.hooks.on('towerBuilt', (t) => built.push(t));
    expect(game.canBuild('rayo', 4, 0)).toEqual({ ok: true });
    const result = game.build('rayo', 4, 0);
    expect(result).toMatchObject({ defId: 'rayo', col: 4, row: 0, x: 4.5, y: 0.5 });
    expect(built).toEqual([result]);
    expect(game.towers).toEqual([result]);
    expect(game.towerAt(4, 0)).toBe(result);
    expect(game.towerAt(5, 0)).toBeUndefined();
    expect(game.money).toBe(60);
  });

  it('se puede con el dinero justo, y no con la partida acabada', () => {
    const game = create((def) => (def.rules.startingMoney = 40));
    expect(game.canBuild('rayo', 4, 0).ok).toBe(true);
    game.spawn('jefe');
    game.step(100);
    expect(game.canBuild('rayo', 4, 0)).toEqual({ ok: false, reason: 'finished' });
  });
});

describe('apuntar', () => {
  it('no dispara a un enemigo fuera de su alcance y sí a uno dentro', () => {
    const { game, tower } = range();
    const far = put(game, 'peon', 2); // a 2,24 casillas
    game.step(STEP);
    expect(far.health).toBe(10);
    expect(tower.target).toBeNull();
    const near = put(game, 'peon', 3); // a 1,41
    game.step(STEP);
    expect(near.health).toBe(5);
    expect(tower.target).toBe(near);
  });

  it('con dos a tiro dispara al más adelantado', () => {
    const { game } = range();
    const ahead = put(game, 'peon', 5);
    const behind = put(game, 'peon', 3);
    game.step(STEP);
    expect([ahead.health, behind.health]).toEqual([5, 10]);
  });
});

describe('cadencia', () => {
  /** Pasos en los que dispara la torre. */
  function shots(cooldown: number, total: number, idle = 0): number[] {
    const { game } = range('rayo', (def) => (def.towers.rayo!.cooldown = cooldown));
    const at: number[] = [];
    let step = 0;
    game.hooks.on('towerFired', () => at.push(step));
    steps(game, idle);
    put(game, 'muro', 4);
    while (at.length < total) {
      step++;
      game.step(STEP);
    }
    return at;
  }

  it('entre disparos pasan 0,5 s exactos, también tras 100', () => {
    expect(shots(0.5, 101)).toEqual(Array.from({ length: 101 }, (_, i) => 1 + i * 30));
  });

  it('no deriva aunque el cooldown no sea un número entero de pasos', () => {
    const at = shots(0.11, 101);
    expect(Math.abs(at[100]! - at[0]! - 100 * 0.11 * 60)).toBeLessThanOrEqual(1);
  });

  it('esperar sin objetivos no acumula disparos', () => {
    expect(shots(0.5, 3, 600)).toEqual([1, 31, 61]);
  });
});

describe('impactos', () => {
  it('con proyectil, el daño llega cuando alcanza al enemigo, no antes', () => {
    const { game } = range('arco');
    const enemy = put(game, 'peon', 4); // a 1 casilla: 0,5 s a 2 casillas/s
    steps(game, 29);
    expect(enemy.health).toBe(10);
    expect(game.projectiles).toHaveLength(1);
    expect(game.projectiles[0]!.y).toBeGreaterThan(1.4);
    game.step(STEP);
    expect(enemy.health).toBe(5);
  });

  it('el proyectil persigue a un objetivo que se mueve', () => {
    const game = create();
    game.build('arco', 4, 0);
    const enemy = put(game, 'peon', 3);
    steps(game, 60);
    expect(enemy.health).toBe(5);
  });

  it('si el objetivo muere antes, el proyectil termina sin dañar a nadie', () => {
    const { game } = range('arco', (def) => (def.towers.arco!.cooldown = 100));
    const target = put(game, 'peon', 4);
    const other = put(game, 'peon', 4);
    const impacts: unknown[] = [];
    game.hooks.on('impact', (hit) => impacts.push([hit.target, hit.x, hit.y]));
    game.step(STEP);
    game.damage(target, 10, null);
    steps(game, 60);
    expect(other.health).toBe(10);
    expect(game.projectiles).toEqual([]);
    // Cae donde estaba el objetivo: el daño en área aún puede contar ahí.
    expect(impacts).toEqual([[null, 4.5, 1.5]]);
  });

  it('con delivery instant el daño se aplica en el mismo paso, sin proyectil', () => {
    const { game } = range('rayo');
    const enemy = put(game, 'peon', 4);
    game.step(STEP);
    expect(enemy.health).toBe(5);
    expect(game.projectiles).toEqual([]);
  });

  it('matar suma la recompensa y emite enemyKilled una sola vez', () => {
    const { game, tower } = range();
    game.build('rayo', 5, 0); // Dos torres rematan en el mismo paso.
    const killed: unknown[] = [];
    game.hooks.on('enemyKilled', (enemy, by, reward) => killed.push([enemy, by, reward]));
    const enemy = put(game, 'peon', 4);
    enemy.health = 5;
    const { money } = game;
    game.step(STEP);
    game.damage(enemy, 5, null);
    expect(killed).toEqual([[enemy, tower, 7]]);
    expect(game.money).toBe(money + 7);
    expect(game.enemies).toEqual([]);
    expect(enemy).toMatchObject({ health: 0, alive: false });
    expect(game.lives).toBe(10);
  });

  it('avisa de cada disparo, impacto y golpe', () => {
    const { game, tower } = range();
    const enemy = put(game, 'peon', 4);
    const log: unknown[] = [];
    game.hooks.on('towerFired', (t, target) => log.push(['fired', t, target]));
    game.hooks.on('impact', (hit) => log.push(['impact', hit.tower, hit.target]));
    game.hooks.on('hit', (_, victim, amount) => log.push(['hit', victim, amount, victim.health]));
    game.step(STEP);
    expect(log).toEqual([['fired', tower, enemy], ['impact', tower, enemy], ['hit', enemy, 5, 5]]);
  });
});

describe('quitar y actualizar torres', () => {
  it('quitar una torre no rompe los proyectiles que ya había disparado', () => {
    const { game, tower } = range('arco');
    const enemy = put(game, 'peon', 4);
    const removed: Tower[] = [];
    game.hooks.on('towerRemoved', (t) => removed.push(t));
    game.step(STEP);
    game.removeTower(tower);
    game.removeTower(tower);
    expect(removed).toEqual([tower]);
    steps(game, 200);
    expect(enemy.health).toBe(5);
    expect(game.canBuild('arco', 4, 0).ok).toBe(true);
  });

  it('refreshTower recalcula las estadísticas y emite towerChanged', () => {
    const { game, tower } = range();
    const changed: Tower[] = [];
    game.hooks.on('towerChanged', (t) => changed.push(t));
    game.hooks.filter('towerStats', (stats) => ({ ...stats, range: 3 }));
    expect(tower.stats.range).toBe(2);
    game.refreshTower(tower);
    expect(tower.stats.range).toBe(3);
    expect(changed).toEqual([tower]);
  });
});

describe('filtros', () => {
  it('canBuild puede prohibir una casilla', () => {
    const game = create();
    game.hooks.filter('canBuild', (check, _id, col) => (col === 4 ? { ok: false, reason: 'solar' } : check));
    expect(game.canBuild('rayo', 4, 0)).toEqual({ ok: false, reason: 'solar' });
    expect(game.build('rayo', 4, 0)).toBeNull();
    expect(game.build('rayo', 5, 0)).not.toBeNull();
  });

  it('towerStats se aplica al construir y no toca los datos del juego', () => {
    const game = create();
    game.hooks.filter('towerStats', (stats, t) => {
      stats.attack.damage += t.defId === 'rayo' ? 100 : 0;
      return stats;
    });
    expect(game.build('rayo', 4, 0)!.stats.attack.damage).toBe(105);
    expect(game.def.towers.rayo!.attack.damage).toBe(5);
  });

  it('canTarget en falso impide disparar', () => {
    const { game } = range();
    const enemy = put(game, 'peon', 4);
    game.hooks.filter('canTarget', () => false);
    steps(game, 60);
    expect(enemy.health).toBe(10);
  });

  it('pickTarget puede elegir a otro de los que tiene a tiro', () => {
    const { game } = range();
    const ahead = put(game, 'peon', 5);
    const behind = put(game, 'peon', 3);
    put(game, 'peon', 0);
    game.hooks.filter('pickTarget', (_, __, candidates) => {
      expect(candidates).toEqual([ahead, behind]);
      return behind;
    });
    game.step(STEP);
    expect([ahead.health, behind.health]).toEqual([10, 5]);
  });

  it('hitVictims puede alcanzar a más enemigos', () => {
    const { game } = range();
    const enemies = [put(game, 'peon', 4), put(game, 'peon', 0)];
    game.hooks.filter('hitVictims', () => enemies);
    game.step(STEP);
    expect(enemies.map((e) => e.health)).toEqual([5, 5]);
  });

  it('damage al doble mata con la mitad de impactos; negativo no cura', () => {
    const impactsToKill = (change: (amount: number) => number) => {
      const { game } = range();
      const enemy = put(game, 'peon', 4);
      let hits = 0;
      game.hooks.on('hit', () => hits++);
      game.hooks.filter('damage', change);
      for (let i = 0; i < 200 && enemy.alive; i++) game.step(STEP);
      return { hits, health: enemy.health };
    };
    expect(impactsToKill((amount) => amount)).toEqual({ hits: 2, health: 0 });
    expect(impactsToKill((amount) => amount * 2)).toEqual({ hits: 1, health: 0 });
    expect(impactsToKill((amount) => -amount).health).toBe(10);
  });

  it('reward cambia el dinero de la baja', () => {
    const { game } = range();
    game.hooks.filter('reward', (amount, enemy) => (enemy.defId === 'peon' ? amount * 3 : amount));
    game.damage(put(game, 'peon', 4), 10, null);
    expect(game.money).toBe(60 + 21);
  });
});
