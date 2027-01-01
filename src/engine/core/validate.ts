import { AUTO_PATH, checkAutoMap } from './autoMap';
import { checkAutoWaves, MAX_ENEMIES } from './autoWaves';
import { checkEndless } from './endless';
import { rowLength, toGrid } from './isometric';
import { MAP_VIEWS, PERK_EFFECTS, type GameDefinition } from './types';

/** `error`: el juego no puede arrancar. `note`: dato que no se va a usar. */
export interface Problem {
  level: 'error' | 'note';
  /** Ruta del dato dentro del fichero, p. ej. `towers.arco.attack.damage`. */
  where: string;
  message: string;
}

export type JsonObject = Record<string, unknown>;

/** Límites de un número. `above` es exclusivo; `min`, inclusivo. */
export interface NumberRule {
  min?: number;
  above?: number;
  integer?: boolean;
  optional?: boolean;
}

/**
 * Comprobación que se añade a la del núcleo: así valida cada mecánica sus
 * campos. Recibe los datos tal como están escritos, que pueden tener
 * cualquier forma, y anota lo que encuentre en `check`.
 */
export type GameValidator = (game: JsonObject, check: Checker) => void;

const ROOT = '(raíz)';
/** Casillas de lado de un mapa, y lo lejos de él que puede empezar un camino. */
const MAX_SIDE = 100;

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const at = (where: string, key: string): string => (where === '' ? key : `${where}.${key}`);

/** Reúne los problemas y ofrece las comprobaciones que se repiten. */
export class Checker {
  readonly problems: Problem[] = [];

  error(where: string, message: string): void {
    this.problems.push({ level: 'error', where, message });
  }

  note(where: string, message: string): void {
    this.problems.push({ level: 'note', where, message });
  }

  /** Error por un dato que falta o que no es lo que se esperaba. */
  expected(where: string, value: unknown, what: string): void {
    this.error(where, `${value === undefined ? 'falta: ' : ''}debe ser ${what}.`);
  }

  /** Comprueba `obj[key]` y lo devuelve solo si es correcto. */
  number(obj: JsonObject, key: string, where: string, rule: NumberRule = {}): number | undefined {
    const value = obj[key];
    if (value === undefined && rule.optional) return undefined;
    if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      (!rule.integer || Number.isInteger(value)) &&
      (rule.min === undefined || value >= rule.min) &&
      (rule.above === undefined || value > rule.above)
    ) {
      return value;
    }
    let what = rule.integer ? 'un número entero' : 'un número';
    if (rule.above !== undefined) what += ` mayor que ${rule.above}`;
    if (rule.min !== undefined) what += ` mayor o igual que ${rule.min}`;
    this.expected(at(where, key), value, what);
    return undefined;
  }

  text(obj: JsonObject, key: string, where: string, rule: { optional?: boolean } = {}): string | undefined {
    const value = obj[key];
    if (value === undefined && rule.optional) return undefined;
    if (typeof value === 'string' && (value !== '' || rule.optional)) return value;
    this.expected(at(where, key), value, rule.optional ? 'un texto' : 'un texto no vacío');
    return undefined;
  }

  object(value: unknown, where: string): value is JsonObject {
    if (isObject(value)) return true;
    this.expected(where, value, 'un objeto');
    return false;
  }

  /** Objeto con al menos una entrada (`what`: «una torre», «un enemigo»…). */
  entries(value: unknown, where: string, what: string): [id: string, value: unknown][] {
    if (isObject(value) && Object.keys(value).length > 0) return Object.entries(value);
    this.expected(where, value, `un objeto con al menos ${what}`);
    return [];
  }

  /** Lista con al menos un elemento. */
  list(value: unknown, where: string, what: string): unknown[] {
    if (Array.isArray(value) && value.length > 0) return value;
    this.expected(where, value, `una lista con al menos ${what}`);
    return [];
  }
}

/** Comprueba un `game.json`. Nunca lanza por la forma de los datos. */
export function validateGame(input: unknown, extensions: readonly GameValidator[] = []): Problem[] {
  const check = new Checker();
  if (!isObject(input)) {
    check.error(ROOT, 'debe ser un objeto.');
    return check.problems;
  }
  check.text(input, 'id', '');
  check.text(input, 'name', '');
  check.text(input, 'description', '', { optional: true });
  if (input.campaign !== undefined && typeof input.campaign !== 'boolean') check.error('campaign', 'debe ser true o false.');
  if (input.stars !== undefined && !areStarLimits(input.stars)) {
    check.expected('stars', input.stars, 'una lista de números de menor a mayor, mayores que 0 y hasta 1');
  }
  if (input.mechanicsMenu !== undefined && typeof input.mechanicsMenu !== 'boolean') check.error('mechanicsMenu', 'debe ser true o false.');
  if (input.difficulties !== undefined) checkDifficulties(input.difficulties, check);
  checkRules(input.rules, check);
  checkMechanics(input.mechanics, 'mechanics', check);
  const towers = check.entries(input.towers, 'towers', 'una torre');
  for (const [id, tower] of towers) checkTower(tower, `towers.${id}`, check);
  if (input.perks !== undefined) checkPerks(input.perks, input.stars !== undefined, namesOf(towers), check);
  const enemies = check.entries(input.enemies, 'enemies', 'un enemigo');
  for (const [id, enemy] of enemies) checkEnemy(enemy, `enemies.${id}`, check);
  if (input.endless !== undefined) checkEndless(input.endless, input.enemies, check);
  checkLevels(input.levels, namesOf(towers), namesOf(enemies), input.enemies, check);

  for (const extension of extensions) extension(input, check);
  return check.problems;
}

/** Lanza un único error, con todos los problemas, si el juego no puede arrancar. */
export function assertValidGame(
  input: unknown,
  extensions: readonly GameValidator[] = [],
): asserts input is GameDefinition {
  const errors = validateGame(input, extensions).filter((problem) => problem.level === 'error');
  if (errors.length === 0) return;
  const name = isObject(input) && typeof input.id === 'string' ? `El juego «${input.id}»` : 'El juego';
  const count = errors.length === 1 ? '1 error' : `${errors.length} errores`;
  const lines = errors.map((problem) => `  · ${problem.where}: ${problem.message}`);
  throw new Error([`${name} tiene ${count}:`, ...lines].join('\n'));
}

/**
 * Nombres declarados, o `undefined` si no hay ninguno: ya se ha avisado de
 * eso, y quejarse además de cada referencia taparía la causa.
 */
function namesOf(entries: [id: string, value: unknown][]): Set<string> | undefined {
  return entries.length > 0 ? new Set(entries.map(([id]) => id)) : undefined;
}

function checkDifficulties(list: unknown, check: Checker): void {
  const ids = new Set<unknown>();
  let chosen = false;
  check.list(list, 'difficulties', 'una dificultad').forEach((difficulty, i) => {
    const where = `difficulties[${i}]`;
    if (!check.object(difficulty, where)) return;
    const id = check.text(difficulty, 'id', where);
    if (id !== undefined && ids.has(id)) check.error(`${where}.id`, `«${id}» está repetido.`);
    ids.add(id);
    check.text(difficulty, 'name', where);
    check.text(difficulty, 'description', where, { optional: true });
    check.number(difficulty, 'enemyHealth', where, { above: 0, optional: true });
    check.number(difficulty, 'startingMoney', where, { above: 0, optional: true });
    if (difficulty.default !== undefined && typeof difficulty.default !== 'boolean') check.error(`${where}.default`, 'debe ser true o false.');
    else if (difficulty.default && chosen) check.error(`${where}.default`, 'ya hay otra dificultad por defecto.');
    chosen ||= difficulty.default === true;
  });
}

function checkPerks(list: unknown, hasStars: boolean, towers: Set<string> | undefined, check: Checker): void {
  if (!hasStars) check.error('perks', 'se pagan con estrellas: falta `stars`.');
  const ids = new Set<unknown>();
  check.list(list, 'perks', 'una mejora').forEach((perk, i) => {
    const where = `perks[${i}]`;
    if (!check.object(perk, where)) return;
    const id = check.text(perk, 'id', where);
    if (id !== undefined && ids.has(id)) check.error(`${where}.id`, `«${id}» está repetido.`);
    ids.add(id);
    check.text(perk, 'name', where);
    check.text(perk, 'description', where, { optional: true });
    const { costs, each } = perk;
    const priced = Array.isArray(costs) && costs.length > 0 && costs.every((cost) => Number.isInteger(cost) && cost >= 1);
    if (!priced) check.expected(`${where}.costs`, costs, 'una lista de números enteros mayores que 0');
    if (check.object(each, `${where}.each`)) {
      if (Object.keys(each).length === 0) check.error(`${where}.each`, 'no hace nada.');
      for (const effect of Object.keys(each)) {
        if (!PERK_EFFECTS.some((known) => known === effect)) {
          check.error(`${where}.each.${effect}`, `no se conoce. Puede ser: ${PERK_EFFECTS.join(', ')}.`);
          continue;
        }
        const value = check.number(each, effect, `${where}.each`);
        if (value !== undefined && priced && 1 + value * costs.length <= 0) check.error(`${where}.each.${effect}`, 'con todos sus niveles lo deja a cero o menos.');
      }
    }
    if (perk.towers === undefined) return;
    const missing = check.list(perk.towers, `${where}.towers`, 'una torre').find((tower) => towers && !towers.has(tower as string));
    if (missing !== undefined) check.error(`${where}.towers`, `«${String(missing)}» no es ninguna torre.`);
  });
}

const areStarLimits = (value: unknown): boolean =>
  Array.isArray(value) && value.length > 0 && value.every((limit, i) => typeof limit === 'number' && limit > (i === 0 ? 0 : value[i - 1]) && limit <= 1);

function checkRules(rules: unknown, check: Checker): void {
  if (!check.object(rules, 'rules')) return;
  check.number(rules, 'startingMoney', 'rules', { min: 0 });
  check.number(rules, 'startingLives', 'rules', { above: 0, integer: true });
  check.number(rules, 'timeBetweenWaves', 'rules', { min: 0, optional: true });
}

/** Solo la forma: qué ids existen lo sabe el registro de mecánicas. */
function checkMechanics(mechanics: unknown, where: string, check: Checker): void {
  if (mechanics === undefined || !check.object(mechanics, where)) return;
  for (const [id, setting] of Object.entries(mechanics)) {
    if (typeof setting !== 'boolean' && !isObject(setting)) {
      check.expected(`${where}.${id}`, setting, 'true, false o un objeto de configuración');
    }
  }
}

function checkTower(tower: unknown, where: string, check: Checker): void {
  if (!check.object(tower, where)) return;
  check.text(tower, 'name', where);
  check.text(tower, 'description', where, { optional: true });
  check.number(tower, 'cost', where, { min: 0 });
  check.number(tower, 'range', where, { above: 0 });
  check.number(tower, 'cooldown', where, { above: 0 });

  const attack = tower.attack;
  if (!check.object(attack, `${where}.attack`)) return;
  check.number(attack, 'damage', `${where}.attack`, { min: 0 });
  check.number(attack, 'projectileSpeed', `${where}.attack`, { above: 0, optional: true });
  check.text(attack, 'projectile', `${where}.attack`, { optional: true });
  if (attack.delivery !== undefined && attack.delivery !== 'projectile' && attack.delivery !== 'instant') {
    check.expected(`${where}.attack.delivery`, attack.delivery, '«projectile» o «instant»');
  }
}

function checkEnemy(enemy: unknown, where: string, check: Checker): void {
  if (!check.object(enemy, where)) return;
  check.text(enemy, 'name', where);
  check.text(enemy, 'description', where, { optional: true });
  check.number(enemy, 'health', where, { above: 0 });
  check.number(enemy, 'speed', where, { above: 0 });
  check.number(enemy, 'reward', where, { min: 0 });
  check.number(enemy, 'damage', where, { min: 0, integer: true, optional: true });
}

function checkLevels(
  levels: unknown,
  towers: Set<string> | undefined,
  enemies: Set<string> | undefined,
  enemyData: unknown,
  check: Checker,
): void {
  const seen = new Set<string>();
  check.list(levels, 'levels', 'un nivel').forEach((level, i) => {
    const where = `levels[${i}]`;
    if (!check.object(level, where)) return;
    const id = check.text(level, 'id', where);
    if (id !== undefined) {
      if (seen.has(id)) check.error(`${where}.id`, `el id «${id}» está repetido.`);
      seen.add(id);
    }
    check.text(level, 'name', where);
    check.text(level, 'description', where, { optional: true });
    check.text(level, 'difficulty', where, { optional: true });
    check.number(level, 'startingMoney', where, { min: 0, optional: true });
    check.number(level, 'startingLives', where, { above: 0, integer: true, optional: true });
    check.number(level, 'timeBetweenWaves', where, { min: 0, optional: true });
    checkMechanics(level.mechanics, `${where}.mechanics`, check);
    if (level.towers !== undefined) checkLevelTowers(level.towers, `${where}.towers`, towers, check);
    const paths = checkMap(level.map, `${where}.map`, check);
    if (isObject(level.waves)) checkAutoWaves(level.waves, `${where}.waves`, enemyData, check);
    else checkWaves(level.waves, `${where}.waves`, enemies, paths, check);
  });
}

function checkLevelTowers(list: unknown, where: string, towers: Set<string> | undefined, check: Checker): void {
  const seen = new Set<unknown>();
  check.list(list, where, 'una torre').forEach((id, i) => {
    const here = `${where}[${i}]`;
    if (typeof id !== 'string') check.expected(here, id, 'el id de una torre');
    else if (towers && !towers.has(id)) check.error(here, `no existe la torre «${id}».`);
    else if (seen.has(id)) check.error(here, `la torre «${id}» está repetida.`);
    seen.add(id);
  });
}

/** Devuelve los nombres de los caminos, aunque alguno esté mal trazado. */
function checkMap(map: unknown, where: string, check: Checker): Set<string> | undefined {
  if (!check.object(map, where)) return undefined;
  const cols = check.number(map, 'cols', where, { above: 0, integer: true });
  const rows = check.number(map, 'rows', where, { above: 0, integer: true });
  if (map.auto !== undefined) {
    checkAutoMap(map, cols, rows, where, check);
    return new Set([AUTO_PATH]);
  }
  for (const [key, side] of [['cols', cols], ['rows', rows]] as const) {
    if (side !== undefined && side > MAX_SIDE) check.error(`${where}.${key}`, `es demasiado: como mucho, ${MAX_SIDE}.`);
  }
  if (map.view !== undefined && !MAP_VIEWS.some((view) => view === map.view)) {
    check.expected(`${where}.view`, map.view, `una de estas vistas: ${MAP_VIEWS.join(', ')}`);
  }
  checkLegend(map.legend, `${where}.legend`, check);
  checkLayout(map, cols, rows, where, check);
  const paths = check.entries(map.paths, `${where}.paths`, 'un camino');
  for (const [id, path] of paths) checkPath(path, cols, rows, map.view === 'isometrica', `${where}.paths.${id}`, check);
  return namesOf(paths);
}

function checkLegend(legend: unknown, where: string, check: Checker): void {
  if (legend === undefined || !check.object(legend, where)) return;
  for (const [char, terrain] of Object.entries(legend)) {
    const here = `${where}.${char}`;
    if (char.length !== 1) check.error(here, 'la clave debe ser un solo carácter.');
    if (!check.object(terrain, here)) continue;
    check.text(terrain, 'terrain', here);
    check.text(terrain, 'prop', here, { optional: true });
    if (terrain.buildable !== undefined && typeof terrain.buildable !== 'boolean') {
      check.expected(`${here}.buildable`, terrain.buildable, 'true o false');
    }
  }
}

function checkLayout(
  map: JsonObject,
  cols: number | undefined,
  rows: number | undefined,
  where: string,
  check: Checker,
): void {
  const { layout, legend } = map;
  if (layout === undefined) return;
  if (!Array.isArray(layout)) {
    check.expected(`${where}.layout`, layout, 'una lista de textos, uno por fila');
    return;
  }
  if (rows !== undefined && layout.length !== rows) {
    check.error(`${where}.layout`, `debe tener ${rows} filas, como el mapa, y tiene ${layout.length}.`);
  }
  layout.forEach((row: unknown, r) => {
    const here = `${where}.layout[${r}]`;
    if (typeof row !== 'string') {
      check.expected(here, row, 'un texto');
      return;
    }
    const length = cols !== undefined && map.view === 'isometrica' ? rowLength(cols, r) : cols;
    if (length !== undefined && row.length !== length) {
      check.error(here, `debe tener ${length} casillas, una por columna del mapa, y tiene ${row.length}.`);
    }
    // Si la leyenda está mal escrita, ya se ha avisado de ella.
    if (legend !== undefined && !isObject(legend)) return;
    for (const char of new Set(row)) {
      if (char !== '.' && !(legend && Object.hasOwn(legend, char))) {
        check.error(here, `el carácter «${char}» debe estar en «legend».`);
      }
    }
  });
}

const isCell = (value: unknown): value is [number, number] =>
  Array.isArray(value) && value.length === 2 && value.every(Number.isInteger);

function checkPath(
  path: unknown,
  cols: number | undefined,
  rows: number | undefined,
  isometric: boolean,
  where: string,
  check: Checker,
): void {
  if (!Array.isArray(path) || path.length < 2) {
    check.expected(where, path, 'una lista de al menos dos casillas [columna, fila]');
    return;
  }
  path.forEach((cell: unknown, i) => {
    const here = `${where}[${i}]`;
    if (!isCell(cell)) {
      check.expected(here, cell, 'una casilla [columna, fila] con números enteros');
      return;
    }
    const [col, row] = cell;
    const previous: unknown = path[i - 1];
    // Recto y con longitud: cambia la columna o la fila, pero no las dos ni ninguna.
    const place = (cell: [number, number]) => (isometric ? toGrid(cols ?? 1, cell) : cell);
    if (isCell(previous)) {
      const [from, to] = [place(previous), place(cell)];
      const way = isometric ? 'seguir una diagonal de rombos' : 'ser horizontal o vertical';
      if ((from[0] === to[0]) === (from[1] === to[1])) check.error(here, `el tramo que llega aquí debe ${way} y avanzar al menos una casilla.`);
    }
    if (Math.min(col, row) < -MAX_SIDE || col > (cols ?? 0) + MAX_SIDE || row > (rows ?? 0) + MAX_SIDE) {
      check.error(here, `está demasiado lejos del mapa: como mucho, a ${MAX_SIDE} casillas.`);
      return;
    }
    const outside =
      col < 0 || row < 0 || (cols !== undefined && col >= (isometric ? rowLength(cols, row) : cols)) || (rows !== undefined && row >= rows);
    if (i === path.length - 1 && outside) {
      check.error(here, 'la última casilla del camino es la meta y debe estar dentro del mapa.');
    }
  });
}

function checkWaves(
  waves: unknown,
  where: string,
  enemies: Set<string> | undefined,
  paths: Set<string> | undefined,
  check: Checker,
): void {
  check.list(waves, where, 'una oleada').forEach((wave, w) => {
    const waveAt = `${where}[${w}]`;
    if (!check.object(wave, waveAt)) return;
    check.number(wave, 'reward', waveAt, { min: 0, optional: true });
    check.number(wave, 'strength', waveAt, { above: 0, optional: true });
    let total = 0;
    check.list(wave.groups, `${waveAt}.groups`, 'un grupo de enemigos').forEach((group, g) => {
      const here = `${waveAt}.groups[${g}]`;
      if (!check.object(group, here)) return;
      const enemy = check.text(group, 'enemy', here);
      if (enemy !== undefined && enemies && !enemies.has(enemy)) {
        check.error(`${here}.enemy`, `no existe el enemigo «${enemy}».`);
      }
      total += check.number(group, 'count', here, { above: 0, integer: true }) ?? 0;
      check.number(group, 'strength', here, { above: 0, optional: true });
      check.number(group, 'interval', here, { min: 0, optional: true });
      check.number(group, 'delay', here, { min: 0, optional: true });
      const path = check.text(group, 'path', here, { optional: true });
      if (path !== undefined && paths && !paths.has(path)) {
        check.error(`${here}.path`, `no existe el camino «${path}».`);
      }
    });
    if (total > MAX_ENEMIES) check.error(`${waveAt}.groups`, `son demasiados enemigos: como mucho, ${MAX_ENEMIES} por oleada.`);
  });
}
