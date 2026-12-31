import type { Game } from '../game';
import type { MechanicSetting } from '../types';
import { isObject, type Checker, type GameValidator, type JsonObject } from '../validate';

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

/** Las encendidas con su configuración, siempre en orden de id. */
export function activeMechanics(
  catalog: readonly Mechanic[],
  inFile: unknown,
  overrides: MechanicSettings = {},
): { mechanic: Mechanic; config: Record<string, unknown> }[] {
  const settings = isObject(inFile) ? inFile : {};
  return [...catalog].sort(byId).flatMap((mechanic) => {
    const own = settings[mechanic.id];
    const override = overrides[mechanic.id];
    const setting = override ?? own;
    if (setting !== true && !isObject(setting)) return [];
    const config = { ...mechanic.defaults, ...(isObject(own) && own), ...(isObject(override) && override) };
    return [{ mechanic, config }];
  });
}

/** Comprobación de las mecánicas, para `validateGame`. */
export function mechanicsCheck(
  catalog: readonly Mechanic[] = CATALOG,
  overrides: MechanicSettings = {},
): GameValidator {
  return (game, check) => {
    const known = catalog.map(({ id }) => id).sort();
    const written = isObject(game.mechanics) ? Object.keys(game.mechanics) : [];
    for (const id of new Set([...written, ...Object.keys(overrides)])) {
      if (known.includes(id)) continue;
      const list = known.length > 0 ? `Las que hay: ${known.join(', ')}.` : 'Todavía no hay ninguna.';
      check.error(`mechanics.${id}`, `no existe esa mecánica. ${list}`);
    }
    const active = new Map(activeMechanics(catalog, game.mechanics, overrides).map((entry) => [entry.mechanic, entry.config]));
    for (const mechanic of catalog) {
      const config = active.get(mechanic);
      if (config) {
        mechanic.validate?.(game, check, config);
        continue;
      }
      for (const where of (mechanic.data ?? []).flatMap((path) => find(game, path.split('.')))) {
        check.note(where, `no se usa: la mecánica «${mechanic.name}» está apagada.`);
      }
    }
  };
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
