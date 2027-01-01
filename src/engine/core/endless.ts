import { expandLevels } from './autoLevels';
import { checkEnemyList, composeWaves, debutWaves, GROUP_DELAY, MAX_ENEMIES, type Healths } from './autoWaves';
import type { EndlessDef, GameDefinition, LevelDef, WaveDef } from './types';
import { isObject, type Checker, type JsonObject } from './validate';

export type { EndlessDef } from './types';

/**
 * El modo infinito: los mismos mapas con oleadas que no dejan de crecer.
 * Primero traen más enemigos; cuando ya no deben caber más, los mismos con más
 * vida. Como lo que se gana deja de crecer y la vida no, la partida se acaba.
 */

/** Nadie llega tan lejos: con el crecimiento que sea, la vida se ha multiplicado por millones. */
const WAVES = 300;
const DEFAULT_GROWTH = 1.2;
/** Más, y la vida dejaría de caber en un número. */
const MAX_GROWTH = 2;
/** Un enemigo nuevo cada tantas oleadas, como mucho. */
const DEBUT_EVERY = 2;
/** Por cuánto crece la primera oleada antes de que los enemigos empiecen a ser más fuertes. */
const DEFAULT_CROWD = 20;

/** El juego con las oleadas del modo infinito en todos sus niveles. Los datos tienen que ser válidos, y no los toca. */
export function withEndless(def: GameDefinition): GameDefinition {
  if (!def.endless) return def;
  const { endless, ...rest } = expandLevels(def);
  return { ...rest, levels: rest.levels.map((level) => ({ ...level, endless: true, waves: endlessWaves(endless!, def.enemies, level) })) };
}

function endlessWaves(endless: EndlessDef, enemies: Healths, { id, map }: LevelDef): WaveDef[] {
  const { budget, growth = DEFAULT_GROWTH, boss, reward } = endless;
  const crowd = crowdOf(endless, enemies);
  const paths = Object.keys(map.paths);
  const wanted = (wave: number): number => budget * growth ** wave;
  const budgetOf = (wave: number): number => Math.min(crowd, wanted(wave));
  const debuts = debutWaves(enemiesOf(endless, enemies), enemies, WAVES, DEBUT_EVERY, budgetOf);
  const waves = composeWaves({ count: WAVES, budgetOf, debuts, seed: seedOf(id), ...(reward !== undefined && { reward }) }, enemies, paths);
  return waves.map((wave, i) => {
    // El jefe crece desde el principio, a la vez que los demás: con su vida entera, el primero sería un muro.
    const strength = wanted(i) / budgetOf(i);
    const turn = boss && (i + 1) % boss.every === 0 ? (i + 1) / boss.every - 1 : -1;
    const leader = turn < 0 ? [] : [{ enemy: boss!.enemy, count: 1, strength: wanted(i) / crowd, ...(paths.length > 1 && { path: paths[turn % paths.length]! }) }];
    return {
      ...wave,
      ...(strength > 1 && { strength }),
      // El jefe va delante, y los demás le dejan sitio.
      groups: [...leader, ...wave.groups.map((group) => (leader.length > 0 ? { ...group, delay: (group.delay ?? 0) + GROUP_DELAY } : group))],
    };
  });
}

const enemiesOf = ({ enemies, boss }: EndlessDef, all: Healths): string[] => enemies ?? Object.keys(all).filter((id) => id !== boss?.enemy);

/** La vida que cabe en una oleada sin pasar del tope del motor, dejando sitio al jefe. */
const most = (ids: readonly string[], all: Healths): number => (MAX_ENEMIES - 1) * Math.min(...ids.map((id) => all[id]!.health));

const crowdOf = (endless: EndlessDef, all: Healths): number => endless.crowd ?? Math.min(endless.budget * DEFAULT_CROWD, most(enemiesOf(endless, all), all));

/** Sale del id y no de la posición: con un mapa nuevo en medio, los demás siguen igual y sus récords valen. */
const seedOf = (id: string): number => [...id].reduce((hash, letter) => (Math.imul(hash, 31) + letter.codePointAt(0)!) | 0, 7);

export function checkEndless(endless: unknown, enemies: unknown, check: Checker): void {
  const where = 'endless';
  if (!check.object(endless, where)) return;
  const before = check.problems.length;
  check.number(endless, 'budget', where, { above: 0 });
  const growth = check.number(endless, 'growth', where, { above: 1, optional: true });
  if (growth !== undefined && growth > MAX_GROWTH) check.error(`${where}.growth`, `es demasiado: como mucho, ${MAX_GROWTH}.`);
  check.number(endless, 'crowd', where, { above: 0, optional: true });
  check.number(endless, 'reward', where, { min: 0, optional: true });
  if (!isObject(enemies) || Object.keys(enemies).length === 0) return;
  if (endless.enemies !== undefined) checkEnemyList(endless.enemies, `${where}.enemies`, enemies, check);
  if (endless.boss !== undefined) checkBoss(endless.boss, `${where}.boss`, enemies, check);
  if (check.problems.length > before) return;

  const def = endless as unknown as EndlessDef;
  const healths = enemies as Healths;
  const ids = enemiesOf(def, healths);
  const [first] = ids;
  if (first === undefined) {
    check.error(`${where}.enemies`, 'no queda ningún enemigo además del jefe.');
    return;
  }
  // Si la vida de alguno está mal, ya se ha avisado.
  if (!ids.every((id) => isObject(enemies[id]) && typeof enemies[id].health === 'number' && enemies[id].health > 0)) return;
  if (healths[first]!.health > def.budget) check.error(`${where}.budget`, `debe llegar al menos a ${healths[first]!.health}, la vida de «${first}», que sale en la primera oleada.`);
  else if (def.budget > most(ids, healths)) check.error(`${where}.budget`, `es demasiado: saldrían más de ${MAX_ENEMIES} enemigos en una oleada.`);
  else if (def.crowd !== undefined && def.crowd < def.budget) check.error(`${where}.crowd`, `debe llegar al menos a ${def.budget}, la vida de la primera oleada.`);
  else if (def.crowd !== undefined && def.crowd > most(ids, healths)) check.error(`${where}.crowd`, `es demasiado: saldrían más de ${MAX_ENEMIES} enemigos en una oleada.`);
  else def.enemies?.forEach((id, i) => {
    if (i > 0 && healths[id]!.health * 2 > crowdOf(def, healths)) check.note(`${where}.enemies[${i}]`, `«${id}» no sale nunca: aguanta demasiado para el tope de cada oleada.`);
  });
}

function checkBoss(boss: unknown, where: string, enemies: JsonObject, check: Checker): void {
  if (!check.object(boss, where)) return;
  const enemy = check.text(boss, 'enemy', where);
  if (enemy !== undefined && !Object.hasOwn(enemies, enemy)) check.error(`${where}.enemy`, `no existe el enemigo «${enemy}».`);
  check.number(boss, 'every', where, { min: 1, integer: true });
}
