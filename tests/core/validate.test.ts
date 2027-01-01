import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { assertValidGame, validateGame, type GameValidator } from '../../src/engine/core/validate';

const minimal = (): GameDefinition => ({
  id: 'prueba',
  name: 'Prueba',
  rules: { startingMoney: 100, startingLives: 10 },
  towers: { arco: { name: 'Arco', cost: 50, range: 2, cooldown: 1, attack: { damage: 5 } } },
  enemies: { peon: { name: 'Peón', health: 10, speed: 1, reward: 5 } },
  levels: [level('uno')],
});

const level = (id: string): GameDefinition['levels'][number] => ({
  id,
  name: 'Nivel',
  map: { cols: 4, rows: 3, paths: { camino: [[0, 1], [3, 1]] } },
  waves: [{ groups: [{ enemy: 'peon', count: 3 }] }],
});

/** Usa todos los campos del formato. */
const complete = (): GameDefinition => {
  const game = minimal();
  game.description = 'Texto';
  game.campaign = true;
  game.levels[0]!.difficulty = 'Básico';
  game.rules.timeBetweenWaves = 20;
  game.mechanics = { una: true, otra: false, tercera: { valor: 1 } };
  game.towers.arco!.description = 'Texto';
  game.towers.arco!.attack = { damage: 5, delivery: 'projectile', projectileSpeed: 8, projectile: 'flecha' };
  game.enemies.peon!.description = 'Texto';
  game.enemies.peon!.damage = 2;
  game.levels = [
    {
      ...level('uno'),
      description: 'Texto',
      startingMoney: 0,
      startingLives: 5,
      map: {
        cols: 4,
        rows: 3,
        layout: ['T..x', '....', '....'],
        legend: {
          T: { terrain: 'ground', prop: 'arbol' },
          x: { terrain: 'ground', buildable: false },
        },
        paths: { camino: [[-1, 1], [2, 1], [2, 2]], otro: [[0, 0], [3, 0]] },
      },
      waves: [{ reward: 20, groups: [{ enemy: 'peon', count: 3, interval: 0.5, delay: 2, path: 'otro' }] }],
    },
  ];
  return game;
};

/** Valida el juego mínimo tras estropearlo. `any`: los datos malos no cumplen el tipo. */
function problemsAfter(damage: (game: any) => void) {
  const game = minimal();
  damage(game);
  return validateGame(game);
}
const wheres = (damage: (game: any) => void) => problemsAfter(damage).map((p) => p.where);

describe('validateGame', () => {
  it('no da problemas con un juego mínimo ni con uno que usa todos los campos', () => {
    expect(validateGame(minimal())).toEqual([]);
    expect(validateGame(complete())).toEqual([]);
  });

  it('exige el bloque rules', () => {
    expect(problemsAfter((g) => delete g.rules)).toEqual([
      { level: 'error', where: 'rules', message: 'falta: debe ser un objeto.' },
    ]);
  });

  it('rechaza una torre con cooldown 0', () => {
    expect(problemsAfter((g) => (g.towers.arco.cooldown = 0))).toEqual([
      { level: 'error', where: 'towers.arco.cooldown', message: 'debe ser un número mayor que 0.' },
    ]);
  });

  it('señala el grupo que nombra un enemigo que no existe', () => {
    expect(problemsAfter((g) => g.levels[0].waves[0].groups.push({ enemy: 'jinette', count: 1 }))).toEqual([
      { level: 'error', where: 'levels[0].waves[0].groups[1].enemy', message: 'no existe el enemigo «jinette».' },
    ]);
    // Los nombres heredados de Object no cuentan como enemigos.
    expect(wheres((g) => (g.levels[0].waves[0].groups[0].enemy = 'toString'))).toEqual([
      'levels[0].waves[0].groups[0].enemy',
    ]);
  });

  it('compara el tamaño del layout con el del mapa', () => {
    expect(wheres((g) => (g.levels[0].map.layout = ['....', '....']))).toEqual(['levels[0].map.layout']);
    expect(wheres((g) => (g.levels[0].map.layout = ['....', '...', '....']))).toEqual(['levels[0].map.layout[1]']);
  });

  it('la vista del mapa solo puede ser rectangular o isometrica', () => {
    expect(wheres((g) => (g.levels[0].map.view = 'rectangular'))).toEqual([]);
    for (const view of ['rombo', 3]) expect(wheres((g) => (g.levels[0].map.view = view))).toEqual(['levels[0].map.view']);
  });

  it('en un mapa isométrico, las filas impares son más cortas y los caminos van en diagonal', () => {
    const iso = (layout: string[], camino: number[][]) =>
      wheres((g) => Object.assign(g.levels[0].map, { view: 'isometrica', layout, paths: { camino, otro: [[0, 0], [1, 2]] } }));
    const layout = ['....', '...', '....'];
    expect(iso(layout, [[-1, 1], [0, 2], [1, 0]])).toEqual([]);
    expect(iso(['....', '....', '....'], [[0, 0], [1, 2]])).toEqual(['levels[0].map.layout[1]']);
    expect(iso(layout, [[0, 0], [0, 2]])).toEqual(['levels[0].map.paths.camino[1]']);
    expect(iso(layout, [[2, 0], [3, 1]])).toContain('levels[0].map.paths.camino[1]');
  });

  it('rechaza un carácter del layout que no está en legend', () => {
    const [problem, ...rest] = problemsAfter((g) => (g.levels[0].map.layout = ['....', '....', '.QQ.']));
    expect(problem?.where).toBe('levels[0].map.layout[2]');
    expect(problem?.message).toContain('«Q»');
    expect(rest).toEqual([]);
  });

  it.each([
    ['un tramo en diagonal', [[0, 0], [2, 1]], '[1]'],
    ['un tramo de longitud cero', [[0, 1], [0, 1], [3, 1]], '[1]'],
    ['la meta fuera del mapa', [[0, 1], [4, 1]], '[1]'],
    ['una casilla mal escrita', [[0, 1], [1.5, 1], [3, 1]], '[1]'],
    ['una sola casilla', [[0, 1]], ''],
  ])('rechaza un camino con %s', (_, path, suffix) => {
    // El grupo que lo usa no debe añadir un «no existe el camino».
    const found = wheres((g) => {
      g.levels[0].map.paths.camino = path;
      g.levels[0].waves[0].groups[0].path = 'camino';
    });
    expect(found).toEqual([`levels[0].map.paths.camino${suffix}`]);
  });

  it('rechaza dos niveles con el mismo id', () => {
    expect(problemsAfter((g) => g.levels.push(level('uno')))).toEqual([
      { level: 'error', where: 'levels[1].id', message: 'el id «uno» está repetido.' },
    ]);
  });

  it('rechaza un grupo que entra por un camino que no existe', () => {
    expect(wheres((g) => (g.levels[0].waves[0].groups[0].path = 'atajo'))).toEqual([
      'levels[0].waves[0].groups[0].path',
    ]);
  });

  it('valida la leyenda aunque no haya layout', () => {
    expect(
      wheres((g) => (g.levels[0].map.legend = { A: {}, B: { terrain: 'x', buildable: 'no', prop: 3 }, CD: { terrain: 'x' } })),
    ).toEqual([
      'levels[0].map.legend.A.terrain',
      'levels[0].map.legend.B.prop',
      'levels[0].map.legend.B.buildable',
      'levels[0].map.legend.CD',
    ]);
  });

  it('comprueba la forma de mechanics sin conocer sus ids', () => {
    expect(wheres((g) => (g.mechanics = { inventada: true, mala: 3 }))).toEqual(['mechanics.mala']);
  });

  it('da un solo problema por causa, sin errores derivados', () => {
    expect(wheres((g) => delete g.enemies)).toEqual(['enemies']);
    expect(wheres((g) => delete g.levels[0].map)).toEqual(['levels[0].map']);
    expect(
      wheres((g) => {
        g.levels[0].map.cols = 'cuatro';
        g.levels[0].map.layout = ['....', '....', '....'];
      }),
    ).toEqual(['levels[0].map.cols']);
    expect(
      wheres((g) => {
        g.levels.push(level('dos'));
        for (const l of g.levels) delete l.id;
      }),
    ).toEqual(['levels[0].id', 'levels[1].id']);
  });

  it('nombra los campos de la raíz sin prefijo', () => {
    expect(wheres((g) => delete g.id)).toEqual(['id']);
  });

  it('no lanza con datos absurdos en ningún punto del fichero: devuelve problemas', () => {
    // `{ toString: null }` es JSON válido y revienta al convertirlo en texto.
    const absurd: unknown[] = [null, [], [null], 5, -1, 'x', '', true, {}, { toString: null }];
    const visit = (node: any, replace: (value: unknown) => void) => {
      for (const value of absurd) {
        replace(value);
        expect(() => validateGame(root.game)).not.toThrow();
      }
      replace(node);
      if (typeof node !== 'object') return;
      for (const key of Object.keys(node)) visit(node[key], (value) => (node[key] = value));
    };
    const root: { game: unknown } = { game: complete() };
    visit(root.game, (value) => (root.game = value));
    expect(validateGame(root.game)).toEqual([]);

    for (const value of [undefined, ...absurd]) {
      expect(validateGame(value).some((p) => p.level === 'error')).toBe(true);
    }
  });
});

describe('extensiones de validación', () => {
  const extension: GameValidator = (game, check) => {
    check.number(game, 'magia', '', { min: 0 });
    check.note('towers.arco.hielo', 'se ignora.');
  };

  it('añaden sus problemas a los del núcleo', () => {
    const game = minimal();
    game.name = '';
    expect(validateGame(game, [extension])).toEqual([
      { level: 'error', where: 'name', message: 'debe ser un texto no vacío.' },
      { level: 'error', where: 'magia', message: 'falta: debe ser un número mayor o igual que 0.' },
      { level: 'note', where: 'towers.arco.hielo', message: 'se ignora.' },
    ]);
  });

  it('no se llaman si el juego no es un objeto', () => {
    expect(() => validateGame(null, [(game) => void game.id])).not.toThrow();
  });
});

describe('assertValidGame', () => {
  it('lanza un único error con todos los problemas y su ruta', () => {
    const game: any = minimal();
    game.towers.arco.cooldown = 0;
    game.levels[0].waves[0].groups[0].enemy = 'jinette';
    expect(() => assertValidGame(game)).toThrow(
      new Error(
        'El juego «prueba» tiene 2 errores:\n' +
          '  · towers.arco.cooldown: debe ser un número mayor que 0.\n' +
          '  · levels[0].waves[0].groups[0].enemy: no existe el enemigo «jinette».',
      ),
    );
  });

  it('no lanza con un juego válido ni con uno que solo tiene notas', () => {
    expect(() => assertValidGame(minimal())).not.toThrow();
    expect(() => assertValidGame(minimal(), [(_, check) => check.note('x', 'nota')])).not.toThrow();
  });

  it('da un error legible si ni siquiera es un objeto', () => {
    expect(() => assertValidGame(null)).toThrow('(raíz): debe ser un objeto.');
  });
});

describe('la campaña en los datos', () => {
  it('mechanicsMenu es true o false', () => {
    expect(problemsAfter((g) => { g.mechanicsMenu = false; })).toEqual([]);
    expect(problemsAfter((g) => { g.mechanicsMenu = 'no'; })).toEqual([{ level: 'error', where: 'mechanicsMenu', message: 'debe ser true o false.' }]);
  });

  it('stars es una lista de límites de menor a mayor, entre 0 y 1', () => {
    for (const stars of [[0.5, 0.9], [1]]) expect(problemsAfter((g) => { g.stars = stars; })).toEqual([]);
    for (const stars of [[], [0.9, 0.5], [0.5, 0.5], [0, 0.5], [0.5, 1.1], ['0.5'], 0.5, true]) {
      expect(problemsAfter((g) => { g.stars = stars; }), JSON.stringify(stars)).toMatchObject([{ level: 'error', where: 'stars' }]);
    }
  });

  it('campaign es true o false, y difficulty un texto', () => {
    expect(problemsAfter((g) => { g.campaign = 'sí'; g.levels[0].difficulty = 3; })).toEqual([
      { level: 'error', where: 'campaign', message: 'debe ser true o false.' },
      { level: 'error', where: 'levels[0].difficulty', message: 'debe ser un texto.' },
    ]);
  });
});

describe('números que colgarían el juego', () => {
  const says = (change: (game: any) => void) => problemsAfter(change).map(({ where, message }) => `${where}: ${message}`);

  it('no caben más de 1000 enemigos en una oleada, sumando sus grupos', () => {
    const groups = (...counts: number[]) => counts.map((count) => ({ enemy: 'peon', count }));
    expect(says((g) => (g.levels[0].waves[0].groups = groups(600, 400)))).toEqual([]);
    expect(says((g) => (g.levels[0].waves[0].groups = groups(600, 401)))).toEqual(['levels[0].waves[0].groups: son demasiados enemigos: como mucho, 1000 por oleada.']);
  });

  it('el mapa mide como mucho 100 casillas de lado', () => {
    const map = (cols: number, rows: number) => ({ cols, rows, paths: { camino: [[0, 0], [3, 0]], otro: [[0, 1], [3, 1]] } });
    expect(says((g) => (g.levels[0].map = map(100, 100)))).toEqual([]);
    expect(says((g) => (g.levels[0].map = map(1e6, 101)))).toEqual([
      'levels[0].map.cols: es demasiado: como mucho, 100.',
      'levels[0].map.rows: es demasiado: como mucho, 100.',
    ]);
  });

  it('un camino empieza como mucho a 100 casillas del mapa', () => {
    const start = (col: number) => (g: any) => (g.levels[0].map.paths.camino = [[col, 1], [2, 1]]);
    expect(says(start(-100))).toEqual([]);
    for (const col of [-101, 1e9]) expect(says(start(col))).toEqual(['levels[0].map.paths.camino[0]: está demasiado lejos del mapa: como mucho, a 100 casillas.']);
  });
});
