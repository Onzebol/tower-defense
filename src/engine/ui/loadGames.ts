import type { GameDefinition } from '../core/types';
import { mechanicsCheck } from '../core/mechanics';
import { isObject, validateGame } from '../core/validate';

export interface LoadedGames {
  games: GameDefinition[];
  /** Paquetes de arte de cada juego, por su id. El primero es el que se usa si no se elige otro. */
  art: Record<string, string[]>;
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
  if ('problem' in index) return { games: [], art: {}, failures: [{ id: 'index.json', problems: [index.problem] }] };
  const entries = isObject(index.value) ? index.value.games : undefined;
  if (!Array.isArray(entries) || !entries.every(isEntry)) {
    const problem = 'games: debe ser una lista de juegos como { "id": "mi-juego", "art": ["mi-estilo"] }.';
    return { games: [], art: {}, failures: [{ id: 'index.json', problems: [problem] }] };
  }

  const loaded = await Promise.all(entries.map(({ id }) => loadGame(read, id)));
  return {
    art: Object.fromEntries(entries.map(({ id, art }) => [id, art ?? []])),
    games: loaded.flatMap((result) => ('game' in result ? [result.game] : [])),
    failures: loaded.flatMap((result) => ('game' in result ? [] : [result])),
  };
}

interface Entry {
  id: string;
  art?: string[];
}

const isEntry = (value: unknown): value is Entry =>
  isObject(value) &&
  typeof value.id === 'string' &&
  (value.art === undefined || (Array.isArray(value.art) && value.art.every((id) => typeof id === 'string')));

async function loadGame(read: ReadJson, id: string): Promise<{ game: GameDefinition } | Failure> {
  const file = await attempt(read, `games/${id}/game.json`);
  if ('problem' in file) return { id, problems: [file.problem] };
  const errors = validateGame(file.value, [mechanicsCheck()]).filter((problem) => problem.level === 'error');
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
