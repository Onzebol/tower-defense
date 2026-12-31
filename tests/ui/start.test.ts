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
  it('da el juego y el nivel, e ignora lo que no conoce', () => {
    expect(parseParams('?game=castillos&level=camino-real')).toEqual({ game: 'castillos', level: 'camino-real', art: null });
    expect(parseParams('?game=castillos&art=dibujos')).toEqual({ game: 'castillos', level: null, art: 'dibujos' });
    expect(parseParams('?game=castillos&utm=x')).toEqual({ game: 'castillos', level: null, art: null });
    expect(parseParams('')).toEqual({ game: null, level: null, art: null });
  });

  it('playUrl hace el camino contrario', () => {
    expect(parseParams(playUrl('a&b', 'uno dos'))).toEqual({ game: 'a&b', level: 'uno dos', art: null });
    expect(parseParams(playUrl('a', 'b', 'dibujos'))).toEqual({ game: 'a', level: 'b', art: 'dibujos' });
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

  it('avisa si el índice falta o está mal escrito', async () => {
    for (const read of [files({}), files({ 'games/index.json': null }), files({ 'games/index.json': { games: [3] } }), files({ 'games/index.json': { games: [{ id: 'a', art: 'x' }] } })]) {
      const { games, failures } = await loadGames(read);
      expect(games).toEqual([]);
      expect(failures.map((failure) => failure.id)).toEqual(['index.json']);
    }
  });
});
