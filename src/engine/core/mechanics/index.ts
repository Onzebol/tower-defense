import type { Game } from '../game';
import type { MechanicSetting } from '../types';
import { Checker, isObject, type GameValidator, type JsonObject } from '../validate';

/**
 * Una regla opcional. Vive entera en un fichero de esta carpeta, que se llama
 * como su `id`: el catálogo lo descubre solo.
 */
export interface Mechanic<Config extends object = Record<string, unknown>> {
  id: string;
  name: string;
  description: string;
  /** Configuración completa; lo que ponga el juego va encima. */
  defaults: Config;
  /**
   * Campos de los datos que solo usa esta mecánica, con `*` por cada id o
   * posición: `towers.*.attack.splash`. Si está apagada se avisa de que sobran.
   */
  data?: readonly string[];
  /** Se engancha a la partida. Se llama una vez, al crearla. */
  install(game: Game, config: Config): void;
  /** Comprueba sus campos y su configuración. Los datos pueden tener cualquier forma. */
  validate?(game: JsonObject, check: Checker, config: Config): void;
}

/** Mecánicas por id: lo que se enciende, se apaga o se configura. */
export type MechanicSettings = Readonly<Record<string, MechanicSetting>>;

const byId = (a: Mechanic, b: Mechanic): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const isMechanic = (value: unknown): value is Mechanic => isObject(value) && typeof value.install === 'function';

/** Todas las que hay, en orden de id. */
export const CATALOG: readonly Mechanic[] = Object.values(
  import.meta.glob<Record<string, unknown>>(['./*.ts', '!./index.ts'], { eager: true }),
)
  .flatMap((module) => Object.values(module).filter(isMechanic))
  .sort(byId);

/**
 * Pone unas mecánicas encima de otras. Un objeto cambia solo los campos que
 * trae, y `true` enciende conservando la configuración que hubiera.
 */
export function mergeSettings(base: unknown, over: unknown): Record<string, MechanicSetting> {
  const merged = { ...(isObject(base) && base) } as Record<string, MechanicSetting>;
  for (const [id, setting] of Object.entries(isObject(over) ? over : {}) as [string, MechanicSetting][]) {
    const below = merged[id];
    if (isObject(below) && setting === true) continue;
    merged[id] = isObject(below) && isObject(setting) ? { ...below, ...setting } : setting;
  }
  return merged;
}

/** Las encendidas con su configuración, siempre en orden de id. */
export function activeMechanics(
  catalog: readonly Mechanic[],
  inFile: unknown,
  overrides: MechanicSettings = {},
): { mechanic: Mechanic; config: Record<string, unknown> }[] {
  const settings = mergeSettings(inFile, overrides);
  return [...catalog].sort(byId).flatMap((mechanic) => {
    const setting: unknown = settings[mechanic.id];
    if (setting !== true && !isObject(setting)) return [];
    return [{ mechanic, config: { ...mechanic.defaults, ...(isObject(setting) && setting) } }];
  });
}

/** Comprobación de las mecánicas, para `validateGame`. */
export function mechanicsCheck(
  catalog: readonly Mechanic[] = CATALOG,
  overrides: MechanicSettings = {},
): GameValidator {
  return (game, check) => {
    const known = catalog.map(({ id }) => id).sort();
    const levels = levelSettings(game);
    const written = isObject(game.mechanics) ? Object.keys(game.mechanics) : [];
    const checkIds = (ids: Iterable<string>, where: string): void => {
      for (const id of ids) {
        if (known.includes(id)) continue;
        const list = known.length > 0 ? `Las que hay: ${known.join(', ')}.` : 'Todavía no hay ninguna.';
        check.error(`${where}.${id}`, `no existe esa mecánica. ${list}`);
      }
    };
    checkIds(new Set([...written, ...Object.keys(overrides)]), 'mechanics');
    for (const { where, settings } of levels) checkIds(Object.keys(settings), where);

    const active = new Map(activeMechanics(catalog, game.mechanics, overrides).map((entry) => [entry.mechanic, entry.config]));
    // Cada nivel que cambia una mecánica se comprueba con la configuración que tendrá en él.
    const inLevels = levels.flatMap(({ where, settings }) =>
      activeMechanics(catalog, mergeSettings(game.mechanics, settings), overrides)
        .filter(({ mechanic }) => Object.hasOwn(settings, mechanic.id))
        .map((entry) => ({ ...entry, where })),
    );
    const usedInLevels = new Set(inLevels.map(({ mechanic }) => mechanic));
    for (const mechanic of catalog) {
      const config = active.get(mechanic);
      if (config) {
        mechanic.validate?.(game, check, config);
        continue;
      }
      if (usedInLevels.has(mechanic)) continue;
      for (const where of (mechanic.data ?? []).flatMap((path) => find(game, path.split('.')))) {
        check.note(where, `no se usa: la mecánica «${mechanic.name}» está apagada.`);
      }
    }
    for (const { mechanic, config, where } of inLevels) {
      const own = new Checker();
      mechanic.validate?.(game, own, config);
      for (const problem of own.problems) {
        // Los de los datos del juego, o los que ya tenía su configuración, ya están dichos.
        if (check.problems.some((known) => known.where === problem.where && known.message === problem.message)) continue;
        const inLevel = problem.where.startsWith('mechanics.') ? where + problem.where.slice('mechanics'.length) : problem.where;
        check.problems.push({ ...problem, where: inLevel });
      }
    }
  };
}

/** Lo que cambia cada nivel, con su sitio en los datos. */
function levelSettings(game: JsonObject): { where: string; settings: JsonObject }[] {
  const levels: unknown[] = Array.isArray(game.levels) ? game.levels : [];
  return levels.flatMap((level, i) =>
    isObject(level) && isObject(level.mechanics) ? [{ where: `levels[${i}].mechanics`, settings: level.mechanics }] : [],
  );
}

/** Rutas reales de los datos que encajan con un patrón. */
function find(value: unknown, [key, ...rest]: string[], where = ''): string[] {
  if (key === undefined) return [where];
  if (Array.isArray(value)) {
    return key === '*' ? value.flatMap((item, i) => find(item, rest, `${where}[${i}]`)) : [];
  }
  if (!isObject(value)) return [];
  const keys = key === '*' ? Object.keys(value) : Object.hasOwn(value, key) ? [key] : [];
  return keys.flatMap((name) => find(value[name], rest, where === '' ? name : `${where}.${name}`));
}
