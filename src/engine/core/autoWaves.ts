import type { EnemyDef, GameDefinition, WaveDef, WaveGroupDef } from './types';
import { isObject, type Checker, type JsonObject } from './validate';

/**
 * Oleadas automáticas: en `waves`, en vez de la lista, unos pocos números. Se
 * convierten en oleadas normales al cargar, así que la partida no las distingue
 * de las escritas a mano. Los mismos números dan siempre las mismas oleadas.
 */
export interface AutoWavesDef {
  /** Cuántas oleadas. */
  count: number;
  /** Vida total de los enemigos de la primera. */
  budget: number;
  /** Por cuánto se multiplica la vida total en cada oleada. Por defecto, 1,25. */
  growth?: number;
  /** Dinero al superar cada una. */
  reward?: number;
  /** Qué enemigos salen, en el orden en que se estrenan. Por defecto, todos los del juego. */
  enemies?: string[];
  /** Con otro número sale otra combinación. Por defecto, 1. */
  seed?: number;
}

const DEFAULT_GROWTH = 1.25;
/** Tipos de enemigo por oleada, como mucho. */
const MAX_KINDS = 3;
const MAX_WAVES = 200;
/** Más en una sola oleada no se puede jugar. */
const MAX_ENEMIES = 1000;
/** Segundos entre el principio de un grupo y el del siguiente. */
const GROUP_DELAY = 4;
/** Para que un reparto exacto no pierda un enemigo por el redondeo. */
const ROUNDING = 1e-9;

type Healths = Record<string, Pick<EnemyDef, 'health'>>;

export function autoWaves(def: AutoWavesDef, enemies: Healths, paths: readonly string[]): WaveDef[] {
  const random = randomFrom(def.seed ?? 1);
  const debuts = debutsOf(def, enemies);
  const healthOf = (id: string) => enemies[id]!.health;
  let groupsMade = 0;

  return Array.from({ length: def.count }, (_, wave) => {
    const budget = budgetOf(def, wave);
    const known = [...debuts].filter(([, debut]) => debut <= wave).map(([id]) => id);
    const fresh = known.find((id) => debuts.get(id) === wave);
    // El de menos vida sale siempre: con él se ajusta el total.
    const small = known.reduce((best, id) => (healthOf(id) < healthOf(best) ? id : best));
    const others = shuffle(known.filter((id) => id !== small && id !== fresh), random);
    const kinds = [...new Set([...(fresh === undefined ? [] : [fresh]), small, ...others])].slice(0, MAX_KINDS);

    // El que se estrena se lleva la mitad; los demás se reparten el resto al azar.
    const weights = kinds.map((id) => (id === fresh ? 0 : 0.4 + random()));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const shareOf = (i: number) => (kinds.length === 1 ? 1 : kinds[i] === fresh ? 0.5 : (weights[i]! / total) * (fresh === undefined ? 1 : 0.5));

    let left = budget;
    const counts = new Map<string, number>();
    kinds.forEach((id, i) => {
      if (id === small) return;
      const count = Math.floor((budget * shareOf(i)) / healthOf(id) + ROUNDING);
      left -= count * healthOf(id);
      counts.set(id, count);
    });
    counts.set(small, Math.round(left / healthOf(small)));

    const groups = [...counts]
      .filter(([, count]) => count > 0)
      // Los que más aguantan, delante.
      .sort(([a], [b]) => healthOf(b) - healthOf(a))
      .map(([enemy, count], i): WaveGroupDef => ({
        enemy,
        count,
        interval: Math.round(Math.min(1.2, Math.max(0.3, 14 / count)) * 100) / 100,
        ...(i > 0 && { delay: i * GROUP_DELAY }),
        ...(paths.length > 1 && { path: paths[groupsMade++ % paths.length]! }),
      }));
    return { ...(def.reward !== undefined && { reward: def.reward }), groups };
  });
}

/** El juego con sus oleadas automáticas ya hechas. Los datos tienen que ser válidos, y no los toca. */
export function expandWaves(def: GameDefinition): GameDefinition {
  if (def.levels.every(({ waves }) => Array.isArray(waves))) return def;
  return {
    ...def,
    levels: def.levels.map((level) => {
      const waves: unknown = level.waves;
      return Array.isArray(waves) ? level : { ...level, waves: autoWaves(waves as AutoWavesDef, def.enemies, Object.keys(level.map.paths)) };
    }),
  };
}

export function checkAutoWaves(waves: JsonObject, where: string, enemies: unknown, check: Checker): void {
  const before = check.problems.length;
  const count = check.number(waves, 'count', where, { min: 1, integer: true });
  if (count !== undefined && count > MAX_WAVES) check.error(`${where}.count`, `es demasiado: como mucho, ${MAX_WAVES}.`);
  check.number(waves, 'budget', where, { above: 0 });
  check.number(waves, 'growth', where, { min: 1, optional: true });
  check.number(waves, 'reward', where, { min: 0, optional: true });
  check.number(waves, 'seed', where, { integer: true, optional: true });
  // Si los enemigos del juego están mal, ya se ha avisado de ellos.
  if (!isObject(enemies) || Object.keys(enemies).length === 0) return;
  if (waves.enemies !== undefined) checkEnemyList(waves.enemies, `${where}.enemies`, enemies, check);
  if (check.problems.length > before) return;

  const def = waves as unknown as AutoWavesDef;
  const ids = def.enemies ?? Object.keys(enemies);
  if (!ids.every((id) => isObject(enemies[id]) && typeof enemies[id].health === 'number' && enemies[id].health > 0)) return;
  const healths = enemies as Healths;
  const [first] = ids;
  if (healths[first!]!.health > def.budget) {
    check.error(`${where}.budget`, `debe llegar al menos a ${healths[first!]!.health}, la vida de «${first}», que sale en la primera oleada.`);
    return;
  }
  const most = MAX_ENEMIES * Math.min(...ids.map((id) => healths[id]!.health));
  if (def.budget > most) {
    check.error(`${where}.budget`, `es demasiado: saldrían más de ${MAX_ENEMIES} enemigos en una oleada.`);
    return;
  }
  if (budgetOf(def, def.count - 1) > most) {
    check.error(`${where}.growth`, `es demasiado para ${def.count} oleadas: en la última saldrían más de ${MAX_ENEMIES} enemigos.`);
    return;
  }
  const debuts = debutsOf(def, healths);
  def.enemies?.forEach((id, i) => {
    if (!debuts.has(id)) check.note(`${where}.enemies[${i}]`, `«${id}» no sale nunca: aguanta demasiado o hay pocas oleadas.`);
  });
}

function checkEnemyList(list: unknown, where: string, enemies: JsonObject, check: Checker): void {
  const seen = new Set<unknown>();
  check.list(list, where, 'un enemigo').forEach((id, i) => {
    const here = `${where}[${i}]`;
    if (typeof id !== 'string') check.expected(here, id, 'el id de un enemigo');
    else if (!Object.hasOwn(enemies, id)) check.error(here, `no existe el enemigo «${id}».`);
    else if (seen.has(id)) check.error(here, `el enemigo «${id}» está repetido.`);
    seen.add(id);
  });
}

const budgetOf = ({ budget, growth = DEFAULT_GROWTH }: AutoWavesDef, wave: number): number => budget * growth ** wave;

/**
 * En qué oleada se estrena cada enemigo: repartidos por igual, de uno en uno y,
 * si ocupa más de media oleada, más tarde. Los que no llegan a salir no están.
 */
function debutsOf(def: AutoWavesDef, enemies: Healths): Map<string, number> {
  const ids = def.enemies ?? Object.keys(enemies);
  const every = Math.max(1, Math.floor(def.count / ids.length));
  const debuts = new Map<string, number>();
  let next = 0;
  ids.forEach((id, i) => {
    let wave = Math.max(next, i * every);
    while (i > 0 && wave < def.count && enemies[id]!.health * 2 > budgetOf(def, wave)) wave++;
    if (wave >= def.count) return;
    debuts.set(id, wave);
    next = wave + 1;
  });
  return debuts;
}

/** Números entre 0 y 1 que dependen solo de la semilla (mulberry32). */
function randomFrom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}
