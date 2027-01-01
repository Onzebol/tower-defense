import { describe, expect, it } from 'vitest';
import { STEP } from '../../src/engine/core/game';
import { loadGames } from '../../src/engine/ui/loadGames';
import { StepLoop } from '../../src/engine/ui/loop';
import { parseParams, playUrl } from '../../src/engine/ui/params';

const playing = { speed: 1, paused: false };

describe('StepLoop', () => {
  it('1/30 s a velocidad ×1 da 2 pasos, y a ×3 da 6', () => {
    expect(new StepLoop().steps(1 / 30, playing)).toBe(2);
    expect(new StepLoop().steps(1 / 30, { ...playing, speed: 3 })).toBe(6);
  });

  it('guarda lo que sobra para el siguiente fotograma', () => {
    const loop = new StepLoop();
    expect([1, 2, 3, 4].map(() => loop.steps(STEP / 2, playing))).toEqual([0, 1, 0, 1]);
    // Una pantalla de 144 Hz va igual de deprisa que una de 60.
    let total = 0;
    for (let i = 0; i < 1440; i++) total += loop.steps(1 / 144, playing);
    expect(total).toBe(600);
  });

  it('un salto enorme de tiempo se limita y no deja pasos pendientes', () => {
    const loop = new StepLoop();
    expect(loop.steps(3600, playing)).toBeLessThanOrEqual(15);
    expect(loop.steps(0, playing)).toBe(0);
  });

  it('en pausa no hay pasos, y al volver no se recupera ese tiempo', () => {
    const loop = new StepLoop();
    expect(loop.steps(1 / 30, { ...playing, paused: true })).toBe(0);
    expect(loop.steps(0, playing)).toBe(0);
  });
});

describe('parámetros de la URL', () => {
  const none = { game: null, level: null, art: null, difficulty: null, free: false, perks: false, endless: false, on: [], off: [] };

  it('da el juego y el nivel, e ignora lo que no conoce', () => {
    expect(parseParams('?game=castillos&level=camino-real')).toEqual({ ...none, game: 'castillos', level: 'camino-real' });
    expect(parseParams('?game=castillos&art=dibujos')).toEqual({ ...none, game: 'castillos', art: 'dibujos' });
    expect(parseParams('?game=castillos&utm=x')).toEqual({ ...none, game: 'castillos' });
    expect(parseParams('')).toEqual(none);
    expect(parseParams('?libre').free).toBe(true);
    expect(parseParams('?game=castillos&mejoras')).toEqual({ ...none, game: 'castillos', perks: true });
  });

  it('lee las mecánicas que se encienden y se apagan', () => {
    expect(parseParams('?on=flying,resistances&off=selling')).toEqual({ ...none, on: ['flying', 'resistances'], off: ['selling'] });
    expect(parseParams('?on=, flying ,&off=')).toEqual({ ...none, on: ['flying'] });
  });

  it('playUrl hace el camino contrario', () => {
    expect(parseParams(playUrl('a&b', 'uno dos'))).toEqual({ ...none, game: 'a&b', level: 'uno dos' });
    const full = { art: 'dibujos', difficulty: 'leyenda', free: true, endless: true, on: ['x', 'y'], off: ['z'] };
    expect(parseParams(playUrl('a', 'b', full))).toEqual({ ...none, game: 'a', level: 'b', ...full });
  });

  it('la dirección solo lleva lo que se ha cambiado, y se lee bien', () => {
    expect(playUrl('a', 'b', { on: [], off: [] })).toBe('?game=a&level=b');
    expect(playUrl('a', 'b', { on: ['x', 'y'], off: ['z'] })).toBe('?game=a&level=b&on=x,y&off=z');
  });
});

describe('loadGames', () => {
  const valid = {
    id: 'bueno',
    name: 'Bueno',
    rules: { startingMoney: 1, startingLives: 1 },
    towers: { t: { name: 'T', cost: 1, range: 1, cooldown: 1, attack: { damage: 1 } } },
    enemies: { e: { name: 'E', health: 1, speed: 1, reward: 1 } },
    levels: [
      { id: 'n', name: 'N', map: { cols: 2, rows: 1, paths: { p: [[0, 0], [1, 0]] } }, waves: [{ groups: [{ enemy: 'e', count: 1 }] }] },
    ],
  };
  const files = (contents: Record<string, unknown>) => async (path: string) => {
    if (!(path in contents)) throw new Error('404');
    return contents[path];
  };

  it('carga los juegos del índice, en su orden', async () => {
    const read = files({
      'games/index.json': { games: [{ id: 'otro', art: ['dibujos', 'militar'] }, { id: 'bueno' }] },
      'games/bueno/game.json': valid,
      'games/otro/game.json': { ...valid, id: 'otro' },
    });
    const { games, art, failures } = await loadGames(read);
    expect(games.map((game) => game.id)).toEqual(['otro', 'bueno']);
    expect(art).toEqual({ otro: ['dibujos', 'militar'], bueno: [] });
    expect(failures).toEqual([]);
  });

  it('un game.json con errores da la lista de problemas, no una excepción', async () => {
    const read = files({
      'games/index.json': { games: [{ id: 'malo' }, { id: 'bueno' }] },
      'games/malo/game.json': { ...valid, name: '', rules: null },
      'games/bueno/game.json': valid,
    });
    const { games, failures } = await loadGames(read);
    expect(games).toEqual([valid]);
    expect(failures).toEqual([
      { id: 'malo', problems: ['name: debe ser un texto no vacío.', 'rules: debe ser un objeto.'] },
    ]);
  });

  it('un juego que no se puede descargar no impide cargar los demás', async () => {
    const read = files({ 'games/index.json': { games: [{ id: 'perdido' }, { id: 'bueno' }] }, 'games/bueno/game.json': valid });
    const { games, failures } = await loadGames(read);
    expect(games).toEqual([valid]);
    expect(failures).toEqual([{ id: 'perdido', problems: ['No se ha podido cargar games/perdido/game.json (404).'] }]);
  });

  it('el id del juego debe ser el de su carpeta: es el que va en la URL', async () => {
    const read = files({ 'games/index.json': { games: [{ id: 'uno' }] }, 'games/uno/game.json': valid });
    expect((await loadGames(read)).failures).toEqual([{ id: 'uno', problems: ['id: debe ser «uno», como su carpeta.'] }]);
  });

  describe('un fichero por nivel', () => {
    const [level] = valid.levels;
    const withLevels = (levels: unknown[], more: Record<string, unknown> = {}) =>
      loadGames(files({ 'games/index.json': { games: [{ id: 'bueno' }] }, 'games/bueno/game.json': { ...valid, levels }, ...more }));

    it('un nivel escrito como id se lee de su fichero, en su sitio de la lista', async () => {
      const inline = { ...level, id: 'escrito' };
      const { games, failures } = await withLevels(['dos', inline, 'uno'], {
        'games/bueno/levels/uno.json': { ...level, id: 'uno' },
        'games/bueno/levels/dos.json': { ...level, id: 'dos' },
      });
      expect(failures).toEqual([]);
      expect(games[0]!.levels).toEqual([{ ...level, id: 'dos' }, inline, { ...level, id: 'uno' }]);
    });

    it('si faltan ficheros, no son un nivel o su id no es su nombre, dice cuáles', async () => {
      const { failures } = await withLevels(['perdido', 'lista', 'otro'], {
        'games/bueno/levels/lista.json': [],
        'games/bueno/levels/otro.json': level,
      });
      expect(failures).toEqual([
        {
          id: 'bueno',
          problems: [
            'No se ha podido cargar games/bueno/levels/perdido.json (404).',
            'levels/lista.json: debe ser un objeto.',
            'levels/otro.json · id: debe ser «otro», como su fichero.',
          ],
        },
      ]);
    });

    it('un id que no sirve de nombre de fichero es un error, y no se intenta leer', async () => {
      const { failures } = await withLevels(['../otro/nivel', '']);
      expect(failures[0]!.problems).toEqual([
        'levels[0]: debe ser el nombre de un fichero de «levels», sin carpetas ni «.json».',
        'levels[1]: debe ser el nombre de un fichero de «levels», sin carpetas ni «.json».',
      ]);
    });

    it('los errores de dentro nombran el fichero; los de un nivel escrito en game.json, su posición', async () => {
      const broken = { ...level, waves: [{ groups: [{ enemy: 'x', count: 1 }] }] };
      const { failures } = await withLevels([{ ...broken, id: 'a' }, 'b'], { 'games/bueno/levels/b.json': { ...broken, id: 'b' } });
      expect(failures[0]!.problems).toEqual([
        'levels[0].waves[0].groups[0].enemy: no existe el enemigo «x».',
        'levels/b.json · waves[0].groups[0].enemy: no existe el enemigo «x».',
      ]);
    });
  });

  it('avisa si el índice falta o está mal escrito', async () => {
    for (const read of [files({}), files({ 'games/index.json': null }), files({ 'games/index.json': { games: [3] } }), files({ 'games/index.json': { games: [{ id: 'a', art: 'x' }] } })]) {
      const { games, failures } = await loadGames(read);
      expect(games).toEqual([]);
      expect(failures.map((failure) => failure.id)).toEqual(['index.json']);
    }
  });
});
