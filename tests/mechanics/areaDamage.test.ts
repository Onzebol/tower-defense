import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { AttackDef, GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const definition = (areaDamage: MechanicSetting, attack: Partial<AttackDef> = {}): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  mechanics: { areaDamage },
  towers: {
    bombarda: { name: 'Bombarda', cost: 50, range: 9, cooldown: 100, attack: { damage: 20, splash: 2, delivery: 'instant', ...attack } },
  },
  enemies: { peon: { name: 'Peón', health: 100, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 12, rows: 2, paths: { a: [[0, 0], [11, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});

/**
 * Una torre y enemigos quietos en esas columnas del camino. El primero es el
 * más adelantado: a él le dispara.
 */
function scene(areaDamage: MechanicSetting, columns: number[], attack: Partial<AttackDef> = {}) {
  const game = new Game(definition(areaDamage, attack), 'uno');
  game.hooks.filter('enemySpeed', () => 0);
  const enemies = columns.map((col): Enemy => {
    const enemy = game.spawn('peon');
    return Object.assign(enemy, { x: col + 0.5, y: 0.5, traveled: col, remaining: enemy.path.length - col });
  });
  const tower = game.build('bombarda', 5, 1)!;
  return { game, tower, enemies, lost: () => enemies.map(({ health }) => 100 - health) };
}

/** Avanza sin mover a nadie de su sitio: la posición sale de lo recorrido. */
const run = (game: Game, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) game.step(STEP);
};

describe('areaDamage apagada', () => {
  it('un ataque con splash daña solo a su objetivo', () => {
    const { game, lost } = scene(false, [6, 5, 4]);
    run(game, STEP);
    expect(lost()).toEqual([20, 0, 0]);
  });
});

describe('areaDamage encendida', () => {
  it('daña a los que están dentro del radio, borde incluido, y no a los de fuera', () => {
    const { game, lost } = scene(true, [7, 6, 5, 4.9, 3]);
    run(game, STEP);
    expect(lost().map((amount) => amount > 0)).toEqual([true, true, true, false, false]);
  });

  it('el objetivo recibe el daño completo, y baja hasta edgeDamage en el borde', () => {
    const { game, lost } = scene(true, [7, 7, 6, 5]);
    run(game, STEP);
    expect(lost()).toEqual([20, 20, 15, 10]);
  });

  it('con edgeDamage 1 todos reciben lo mismo, y con 0 el borde nada', () => {
    const uniform = scene({ edgeDamage: 1 }, [7, 6, 5]);
    run(uniform.game, STEP);
    expect(uniform.lost()).toEqual([20, 20, 20]);
    const none = scene({ edgeDamage: 0 }, [7, 6, 5]);
    run(none.game, STEP);
    expect(none.lost()).toEqual([20, 10, 0]);
  });

  it('si el objetivo murió antes de llegar, explota donde estaba', () => {
    const { game, enemies, lost } = scene(true, [7, 7, 6, 3], { delivery: 'projectile', projectileSpeed: 1 });
    run(game, STEP);
    expect(game.projectiles).toHaveLength(1);
    game.damage(enemies[0]!, 1000, null);
    run(game, 4);
    expect(game.projectiles).toHaveLength(0);
    expect(lost().slice(1)).toEqual([20, 15, 0]);
  });

  it('no alcanza a quien la torre no puede atacar', () => {
    const { game, enemies, tower, lost } = scene(true, [7, 6, 5]);
    game.hooks.filter('canTarget', (allowed, by, enemy) => allowed && !(by === tower && enemy === enemies[1]));
    run(game, STEP);
    expect(lost()).toEqual([20, 0, 10]);
  });

  it('un ataque sin splash no cambia, ni su ficha', () => {
    const { game, tower, lost } = scene(true, [7, 7, 6], { splash: undefined });
    run(game, STEP);
    expect(lost()).toEqual([20, 0, 0]);
    expect(game.describeStats(tower.def, tower.stats).map(({ label }) => label)).not.toContain('Área');
  });

  it('la ficha de la torre dice el radio', () => {
    const { game, tower } = scene(true, []);
    expect(game.describeStats(tower.def, tower.stats)).toContainEqual({ label: 'Área', value: '2' });
  });
});

describe('validación', () => {
  const problems = (setting: MechanicSetting, splash: unknown) =>
    validateGame(definition(setting, { splash } as Partial<AttackDef>), [mechanicsCheck()]).map(({ level, where }) => [level, where]);

  it('splash debe ser mayor que 0, y edgeDamage estar entre 0 y 1', () => {
    expect(problems(true, 1)).toEqual([]);
    expect(problems(true, 0)).toEqual([['error', 'towers.bombarda.attack.splash']]);
    for (const edgeDamage of [-0.1, 1.1, 'mitad']) {
      expect(problems({ edgeDamage }, 1)).toEqual([['error', 'mechanics.areaDamage.edgeDamage']]);
    }
  });

  it('apagada, splash es solo una nota', () => {
    expect(problems(false, 1)).toEqual([['note', 'towers.bombarda.attack.splash']]);
  });
});
