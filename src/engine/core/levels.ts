import { expandLevels } from './autoLevels';
import type { GameDefinition } from './types';
import { isObject, validateGame, type GameValidator, type Problem } from './validate';

/**
 * Un nivel puede ir escrito en `game.json` o en su propio fichero, y entonces
 * en `levels` va solo su id. Aquí se juntan: el resto del motor recibe siempre
 * el juego con todos sus niveles dentro.
 */

/** Lee un JSON de la carpeta pública. Lanza si no está o no es JSON. */
export type ReadJson = (path: string) => Promise<unknown>;

export interface AssembledGame {
  /** El juego con sus niveles. Solo es de fiar si no hay errores en `problems`. */
  game: GameDefinition;
  problems: Problem[];
}

/** Letras, números, guiones y puntos por dentro: nada que salga de la carpeta. */
const FILE_NAME = /^[\p{L}\p{N}_-]+(\.[\p{L}\p{N}_-]+)*$/u;

const levelFile = (gameId: string, levelId: string): string => `games/${gameId}/levels/${levelId}.json`;

/** Los ficheros de niveles que pide un `game.json`. */
export function levelFiles(gameId: string, game: unknown): string[] {
  const levels = isObject(game) && Array.isArray(game.levels) ? game.levels : [];
  return levels.flatMap((level: unknown) => (typeof level === 'string' ? levelFile(gameId, level) : []));
}

/** Lee un juego con sus niveles y lo comprueba. Solo lanza si falta `game.json`. */
export async function readGame(read: ReadJson, id: string, extensions: readonly GameValidator[] = []): Promise<AssembledGame> {
  const data = await read(`games/${id}/game.json`);
  const written: unknown[] = isObject(data) && Array.isArray(data.levels) ? data.levels : [];
  const levels = await Promise.all(
    written.map(async (level, i) => (typeof level === 'string' ? readLevel(read, id, level, `levels[${i}]`) : { level, problems: [] })),
  );
  const missing = levels.flatMap(({ problems }) => problems);
  const game = (levels.length > 0 ? { ...(data as object), levels: levels.map(({ level }) => level) } : data) as GameDefinition;
  // Con un nivel sin leer, lo demás que se dijera de él solo taparía la causa.
  if (missing.length > 0) return { game, problems: missing };
  const problems = validateGame(game, extensions).map((problem) => ({ ...problem, where: inFile(problem.where, written) }));
  const valid = problems.every(({ level }) => level !== 'error');
  return { game: valid ? expandLevels(game) : game, problems };
}

async function readLevel(read: ReadJson, gameId: string, id: string, where: string): Promise<{ level: unknown; problems: Problem[] }> {
  const failed = (at: string, message: string) => ({ level: undefined, problems: [{ level: 'error' as const, where: at, message }] });
  if (!FILE_NAME.test(id)) return failed(where, 'debe ser el nombre de un fichero de «levels», sin carpetas ni «.json».');
  const path = levelFile(gameId, id);
  let level: unknown;
  try {
    level = await read(path);
  } catch (error) {
    return failed('', cannotLoad(path, error));
  }
  if (!isObject(level)) return failed(`levels/${id}.json`, 'debe ser un objeto.');
  if (level.id !== id) return failed(`levels/${id}.json · id`, `debe ser «${id}», como su fichero.`);
  return { level, problems: [] };
}

/** `levels[2].waves` es, si ese nivel tiene fichero, `levels/la-aldea.json · waves`. */
function inFile(where: string, written: unknown[]): string {
  const match = /^levels\[(\d+)\](?:\.(.+))?$/.exec(where);
  const id = match && written[Number(match[1])];
  if (typeof id !== 'string') return where;
  return `levels/${id}.json${match![2] ? ` · ${match![2]}` : ''}`;
}

export const cannotLoad = (path: string, error: unknown): string =>
  `No se ha podido cargar ${path} (${error instanceof Error ? error.message : String(error)}).`;

/** Un problema en una línea: dónde y qué. */
export const describeProblem = ({ where, message }: Problem): string => (where === '' ? message : `${where}: ${message}`);
