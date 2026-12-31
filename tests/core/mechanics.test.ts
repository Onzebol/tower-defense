import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Game, type GameOptions } from '../../src/engine/core/game';
import { CATALOG, mechanicsCheck, type Mechanic } from '../../src/engine/core/mechanics';
import type { GameDefinition, MechanicSetting } from '../../src/engine/core/types';
import { validateGame } from '../../src/engine/core/validate';
import { createSay } from '../../src/engine/strings';

const definition = (mechanics?: Record<string, MechanicSetting>): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  ...(mechanics && { mechanics }),
  towers: { arco: { name: 'Arco', cost: 50, range: 2.5, cooldown: 0.5, attack: { damage: 5, ...{ hielo: 3 } } } },
  enemies: { peon: { name: 'Peón', health: 10, speed: 1, reward: 5 } },
  levels: [
    { id: 'uno', name: 'Uno', map: { cols: 3, rows: 2, paths: { a: [[0, 0], [2, 0]] } }, waves: [{ groups: [{ enemy: 'peon', count: 1 }] }] },
  ],
});

/** Mecánicas de mentira que apuntan cómo se instalan. */
function fakes() {
  const installed: [id: string, config: unknown][] = [];
  const fake = (id: string, extra: Partial<Mechanic> = {}): Mechanic => ({
    id,
    name: `Mecánica ${id}`,
    description: '',
    defaults: { fuerza: 1, color: 'azul' },
    install: (_, config) => void installed.push([id, config]),
    ...extra,
  });
  return { installed, fake };
}

describe('activar mecánicas', () => {
  const start = (inFile: Record<string, MechanicSetting> | undefined, mechanics?: GameOptions['mechanics']) => {
    const { installed, fake } = fakes();
    const game = new Game(definition(inFile), 'uno', { catalog: [fake('zeta'), fake('alfa')], ...(mechanics && { mechanics }) });
    return { game, installed };
  };

  it('una activa se instala una vez, con sus valores por defecto y encima los del juego', () => {
    expect(start({ alfa: true }).installed).toEqual([['alfa', { fuerza: 1, color: 'azul' }]]);
    expect(start({ alfa: { fuerza: 7 } }).installed).toEqual([['alfa', { fuerza: 7, color: 'azul' }]]);
  });

  it('con false, o si no aparece, no se instala', () => {
    expect(start({ alfa: false }).installed).toEqual([]);
    expect(start(undefined).installed).toEqual([]);
  });

  it('las opciones de la partida ganan al fichero, y encenderla conserva su configuración', () => {
    expect(start({ alfa: true }, { alfa: false }).installed).toEqual([]);
    expect(start({ alfa: false }, { alfa: true }).installed).toEqual([['alfa', { fuerza: 1, color: 'azul' }]]);
    expect(start({ alfa: { fuerza: 7 } }, { alfa: true }).installed).toEqual([['alfa', { fuerza: 7, color: 'azul' }]]);
    expect(start({ alfa: { fuerza: 7 } }, { alfa: { color: 'rojo' } }).installed).toEqual([['alfa', { fuerza: 7, color: 'rojo' }]]);
  });

  it('el orden de instalación no depende del orden en que estén escritas', () => {
    const ids = (settings: Record<string, MechanicSetting>) => start(settings).installed.map(([id]) => id);
    expect(ids({ zeta: true, alfa: true })).toEqual(['alfa', 'zeta']);
    expect(ids({ alfa: true, zeta: true })).toEqual(['alfa', 'zeta']);
  });

  it('has dice si está activa', () => {
    const { game } = start({ alfa: { fuerza: 2 }, zeta: false });
    expect([game.has('alfa'), game.has('zeta'), game.has('otra')]).toEqual([true, false, false]);
  });

  it('dos partidas no comparten configuración', () => {
    const { installed, fake } = fakes();
    const catalog = [fake('alfa')];
    for (let i = 0; i < 2; i++) new Game(definition({ alfa: true }), 'uno', { catalog });
    expect(installed[0]![1]).not.toBe(installed[1]![1]);
  });
});

describe('validación', () => {
  const problems = (inFile: Record<string, MechanicSetting> | undefined, mechanic: Partial<Mechanic> = {}, options = {}) => {
    const { fake } = fakes();
    return validateGame(definition(inFile), [mechanicsCheck([fake('alfa', mechanic)], options)]);
  };

  it('una que no existe es un error, y dice cuáles hay', () => {
    expect(problems({ alfo: true })).toEqual([
      { level: 'error', where: 'mechanics.alfo', message: 'no existe esa mecánica. Las que hay: alfa.' },
    ]);
    expect(() => new Game(definition({ alfo: true }), 'uno', { catalog: [] })).toThrow('mechanics.alfo');
  });

  it('cada una comprueba lo suyo solo si está activa, con su configuración completa', () => {
    const validate: Mechanic['validate'] = (_, check, config) => check.error('mechanics.alfa', JSON.stringify(config));
    expect(problems({ alfa: { fuerza: 2 } }, { validate }).map(({ message }) => message)).toEqual(['{"fuerza":2,"color":"azul"}']);
    expect(problems({ alfa: false }, { validate })).toEqual([]);
    expect(problems({ alfa: false }, { validate }, { alfa: true })).toHaveLength(1);
  });

  it('los datos de una apagada son una nota, no un error', () => {
    const data = ['towers.*.attack.hielo', 'enemies.*.vuela'];
    expect(problems({ alfa: false }, { data })).toEqual([
      { level: 'note', where: 'towers.arco.attack.hielo', message: 'no se usa: la mecánica «Mecánica alfa» está apagada.' },
    ]);
    expect(problems(undefined, { data })).toHaveLength(1);
    expect(problems({ alfa: true }, { data })).toEqual([]);
  });

  it('unos datos con mala forma no la rompen', () => {
    const { fake } = fakes();
    const check = mechanicsCheck([fake('alfa', { data: ['towers.*.attack.hielo'] })]);
    for (const towers of [null, 3, [], { arco: null }, { arco: { attack: 'x' } }]) {
      expect(() => validateGame({ ...definition(), towers, mechanics: 'x' }, [check])).not.toThrow();
    }
  });
});

describe('ficha de un enemigo', () => {
  const def = definition();
  const [id, enemy] = Object.entries(def.enemies)[0]!;
  Object.assign(enemy, { health: 40, speed: 1.5, damage: 2 });

  it('describeEnemy da las cifras básicas y las que añada una mecánica', () => {
    const game = new Game(def, 'uno');
    const basic = [
      { label: 'Vida', value: '40' },
      { label: 'Velocidad', value: '1,5' },
      { label: 'Quita', value: '2 vidas' },
    ];
    expect(game.describeEnemy(id)).toEqual(basic);
    game.hooks.filter('enemyInfo', (lines, { health }) => [...lines, { label: 'Doble', value: String(health * 2) }]);
    expect(game.describeEnemy(id)).toEqual([...basic, { label: 'Doble', value: '80' }]);
  });

  it('sin `damage` quita una vida, y usa los textos de la partida', () => {
    const one = { ...def, enemies: { [id]: { ...enemy, damage: undefined } } };
    const say = createSay({ statHealth: 'Escudo', oneLife: '1 núcleo' });
    expect(new Game(one, 'uno', { say }).describeEnemy(id)).toEqual([
      { label: 'Escudo', value: '40' },
      { label: 'Velocidad', value: '1,5' },
      { label: 'Quita', value: '1 núcleo' },
    ]);
  });
});

describe('ficha y acciones de una torre', () => {
  it('describeStats da las cifras básicas y las que añada una mecánica', () => {
    const game = new Game(definition(), 'uno');
    const { def, stats } = game.build('arco', 0, 1)!;
    const basic = [
      { label: 'Daño', value: '5' },
      { label: 'Alcance', value: '2,5' },
      { label: 'Recarga', value: '0,5 s' },
    ];
    expect(game.describeStats(def, stats)).toEqual(basic);
    game.hooks.filter('statsInfo', (lines, { attack }) => [...lines, { label: 'Doble', value: String(attack.damage * 2) }]);
    expect(game.describeStats(def, stats)).toEqual([...basic, { label: 'Doble', value: '10' }]);
  });

  it('statsInfo recibe la definición de la torre, antes de comprarla y ya construida', () => {
    const game = new Game(definition(), 'uno');
    const seen: unknown[] = [];
    game.hooks.filter('statsInfo', (lines, stats, def) => (seen.push(stats, def), lines));
    const { def, stats } = game.build('arco', 0, 1)!;
    game.describeStats(def);
    game.describeStats(def, stats);
    expect(seen).toEqual([def, def, stats, def]);
    expect(seen[2]).toBe(stats);
  });

  it('la ficha usa los textos que se le den a la partida', () => {
    const game = new Game(definition({ areaDamage: true }), 'uno', { say: createSay({ statDamage: 'Potencia', statSeconds: '{seconds} seg' }) });
    expect(game.describeStats(game.def.towers.arco!, { range: 1, cooldown: 2, attack: { damage: 3, splash: 1.5 } })).toEqual([
      { label: 'Potencia', value: '3' },
      { label: 'Alcance', value: '1' },
      { label: 'Recarga', value: '2 seg' },
      { label: 'Área', value: '1,5' },
    ]);
  });

  it('una torre recién construida no tiene mejoras, y ha costado lo suyo', () => {
    expect(new Game(definition(), 'uno').build('arco', 0, 1)).toMatchObject({ level: 0, maxLevel: 0, invested: 50 });
  });

  it('towerActions da las que ofrezcan las mecánicas para esa torre', () => {
    const game = new Game(definition(), 'uno');
    const tower = game.build('arco', 0, 1)!;
    expect(game.towerActions(tower)).toEqual([]);
    let used = 0;
    game.addTowerAction(({ defId }) => ({ id: 'pulir', label: `Pulir ${defId}`, enabled: true, run: () => void used++ }));
    game.addTowerAction(() => null);
    const actions = game.towerActions(tower);
    expect(actions).toMatchObject([{ id: 'pulir', label: 'Pulir arco', enabled: true }]);
    actions[0]!.run();
    expect(used).toBe(1);
  });
});

it('el catálogo tiene exactamente los ficheros de la carpeta, por orden', () => {
  const folder = new URL('../../src/engine/core/mechanics/', import.meta.url);
  const files = readdirSync(folder).filter((file) => file !== 'index.ts').map((file) => file.replace('.ts', ''));
  expect(CATALOG.map(({ id }) => id)).toEqual(files.sort());
});
