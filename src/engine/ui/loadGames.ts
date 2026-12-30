import type { GameDefinition } from '../core/types';
import { isObject, validateGame } from '../core/validate';

export interface LoadedGames {
  games: GameDefinition[];
  /** Los que no se pueden jugar, con lo que hay que arreglar en cada uno. */
  failures: Failure[];
}

export interface Failure {
  id: string;
  problems: string[];
}

/** Lee un JSON de la carpeta pública. Lanza si no está o no es JSON. */
export type ReadJson = (path: string) => Promise<unknown>;

export const fetchJson: ReadJson = async (path) => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`error ${response.status}`);
  return response.json();
};

/** Carga y valida los juegos de `games/index.json`. Uno roto no afecta a los demás. */
export async function loadGames(read: ReadJson): Promise<LoadedGames> {
  const index = await attempt(read, 'games/index.json');
  if ('problem' in index) return { games: [], failures: [{ id: 'index.json', problems: [index.problem] }] };
  const ids = isObject(index.value) ? index.value.games : undefined;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
    return { games: [], failures: [{ id: 'index.json', problems: ['games: debe ser una lista con los ids de los juegos.'] }] };
  }

  const loaded = await Promise.all(ids.map((id: string) => loadGame(read, id)));
  return {
    games: loaded.flatMap((result) => ('game' in result ? [result.game] : [])),
    failures: loaded.flatMap((result) => ('game' in result ? [] : [result])),
  };
}

async function loadGame(read: ReadJson, id: string): Promise<{ game: GameDefinition } | Failure> {
  const file = await attempt(read, `games/${id}/game.json`);
  if ('problem' in file) return { id, problems: [file.problem] };
  const errors = validateGame(file.value).filter((problem) => problem.level === 'error');
  if (errors.length > 0) return { id, problems: errors.map(({ where, message }) => `${where}: ${message}`) };
  const game = file.value as GameDefinition;
  return game.id === id ? { game } : { id, problems: [`id: debe ser «${id}», como su carpeta.`] };
}

async function attempt(read: ReadJson, path: string): Promise<{ value: unknown } | { problem: string }> {
  try {
    return { value: await read(path) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { problem: `No se ha podido cargar ${path} (${reason}).` };
  }
}
