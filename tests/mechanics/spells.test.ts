import { describe, expect, it } from 'vitest';
import { Game, STEP, type Enemy } from '../../src/engine/core/game';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';

const SPELLS = {
  rayo: { name: 'Rayo', cooldown: 10, radius: 1, attack: { damage: 30 } },
  lluvia: { name: 'Lluvia', cooldown: 20, radius: 1, strikes: 3, every: 0.5, attack: { damage: 10 } },
};
const definition = (spells: unknown = SPELLS, on = true, mechanics = {}): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 0, startingLives: 10 },
  mechanics: { spells: on, ...mechanics },
  spells,
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 1 } } },
  enemies: { peon: { name: 'Peón', health: 100, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 12, rows: 2, paths: { a: [[0, 0], [11, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1, delay: 600 }] }] },
  ],
}) as GameDefinition;
/** Con la oleada en marcha y un enemigo quieto en la columna 5. */
function scene(): { game: Game; enemy: Enemy } {
  const game = new Game(definition(), 'uno');
  game.hooks.filter('enemySpeed', () => 0);
  game.startNextWave();
  return { game, enemy: Object.assign(game.spawn('peon'), { traveled: 5, remaining: 6 }) };
}
const run = (game: Game, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) game.step(STEP);
};
const at = ({ x, y }: Enemy) => [x, y] as const;
const problems = (spells: unknown, on = true, mechanics = {}) => validateGame(definition(spells, on, mechanics), [mechanicsCheck()]).map(({ level, where }) => [level, where]);

describe('spells apagada', () => {
  it('no hay hechizos, y avisa de que los datos sobran', () => {
    expect(new Game(definition(SPELLS, false), 'uno').spells).toBeUndefined();
    expect(problems(SPELLS, false)).toEqual([['note', 'spells']]);
  });
});

describe('spells encendida', () => {
  it('sin ninguno en los datos no pasa nada', () => {
    const def = definition();
    delete def.spells;
    expect(new Game(def, 'uno').spells!.list).toEqual([]);
    expect(validateGame(def, [mechanicsCheck()])).toEqual([]);
  });

  it('golpea en el paso siguiente a lanzarlo, y empieza a recargarse', () => {
    const { game, enemy } = scene();
    run(game, STEP);
    const spells = game.spells!;
    expect(spells.refusal('rayo')).toBeNull();
    expect(spells.cast('rayo', ...at(enemy))).toBe(true);
    expect(enemy.health).toBe(100);
    run(game, STEP);
    expect(enemy.health).toBe(70);
    expect(spells.refusal('rayo')).toBe('recharging');
    expect(spells.cast('rayo', ...at(enemy))).toBe(false);
    run(game, 9.9);
    expect(spells.refusal('rayo')).toBe('recharging');
    run(game, 0.2);
    expect(spells.refusal('rayo')).toBeNull();
    expect(enemy.health).toBe(70);
  });

  it('cada uno tiene su recarga', () => {
    const { game, enemy } = scene();
    game.spells!.cast('rayo', ...at(enemy));
    expect(game.spells!.refusal('lluvia')).toBeNull();
  });

  it('uno de varios golpes los reparte en el tiempo, siempre en el mismo sitio', () => {
    const { game, enemy } = scene();
    run(game, STEP);
    game.spells!.cast('lluvia', ...at(enemy));
    const health = [0.1, 0.5, 0.5, 5].map((seconds) => (run(game, seconds), enemy.health));
    expect(health).toEqual([90, 80, 70, 70]);
    expect(game.spells!.active).toEqual([]);
  });

  it('no alcanza a quien está fuera de la zona', () => {
    const { game, enemy } = scene();
    run(game, STEP);
    game.spells!.cast('rayo', enemy.x + 1.5, enemy.y);
    run(game, STEP);
    expect(enemy.health).toBe(100);
  });

  it('no se lanza sin oleada, fuera del mapa, acabada la partida ni si no existe', () => {
    const { game } = scene();
    const spells = game.spells!;
    expect(new Game(definition(), 'uno').spells!.refusal('rayo')).toBe('no-wave');
    expect(new Game(definition(), 'uno').spells!.cast('rayo', 1, 1)).toBe(false);
    expect(spells.cast('rayo', 30, 1)).toBe(false);
    expect(spells.cast('nada', 1, 1)).toBe(false);
    expect(spells.refusal('rayo')).toBeNull();
    game.phase = 'won';
    expect(spells.cast('rayo', 1, 1)).toBe(false);
  });

  it('también se recarga entre oleadas', () => {
    const { game, enemy } = scene();
    game.spells!.cast('rayo', ...at(enemy));
    game.phase = 'build';
    run(game, 10.1);
    expect(game.spells!.list[0]!.cooldownLeft).toBe(0);
  });

  it('su ficha dice lo que hace, con lo que añadan otras mecánicas', () => {
    const def = definition({ hielo: { name: 'Hielo', cooldown: 8, radius: 1.5, attack: { damage: 0, effects: [{ type: 'frío', duration: 3, speedFactor: 0.5 }] } } }, true, { statusEffects: true });
    const lines = new Game(def, 'uno').spells!.describe('hielo').map(({ label, value }) => `${label} ${value}`);
    expect(lines).toEqual(['Área 1,5', 'Recarga 8 s', 'Frena 50 %', 'Dura 3 s']);
    expect(new Game(definition(), 'uno').spells!.describe('lluvia')[0]).toEqual({ label: 'Daño', value: '3 × 10' });
  });
});

describe('los datos de los hechizos', () => {
  const good = SPELLS.rayo;
  it('acepta los correctos', () => {
    expect(problems(SPELLS)).toEqual([]);
  });

  it.each([
    ['una lista', [], 'spells'],
    ['sin nombre', { r: { ...good, name: '' } }, 'spells.r.name'],
    ['recarga 0', { r: { ...good, cooldown: 0 } }, 'spells.r.cooldown'],
    ['sin radio', { r: { ...good, radius: undefined } }, 'spells.r.radius'],
    ['medio golpe', { r: { ...good, strikes: 1.5 } }, 'spells.r.strikes'],
    ['cada 0 s', { r: { ...good, strikes: 2, every: 0 } }, 'spells.r.every'],
    ['daño negativo', { r: { ...good, attack: { damage: -1 } } }, 'spells.r.attack.damage'],
    ['no hace nada', { r: { ...good, attack: { damage: 0 } } }, 'spells.r.attack'],
    ['sin ataque', { r: { ...good, attack: undefined } }, 'spells.r.attack'],
  ])('rechaza: %s', (_, spells, where) => {
    expect(problems(spells)).toEqual([['error', where]]);
  });

  it('sus tipos de daño y sus efectos cuentan como usados, y se comprueban', () => {
    const def = definition({ r: { ...good, attack: { damage: 1, damageType: 'fuego', effects: [{ type: 'veneno', duration: 1, dps: 1 }] } } }, true, { resistances: true, statusEffects: true });
    Object.assign(def.enemies.peon!, { resist: { fuego: 0.5 }, immune: ['veneno'] });
    expect(validateGame(def, [mechanicsCheck()])).toEqual([]);
    expect(problems({ r: { ...good, attack: { damage: 1, effects: [{ type: 'x', duration: 0, dps: 1 }] } } }, true, { statusEffects: true })).toEqual([['error', 'spells.r.attack.effects[0].duration']]);
  });
});
