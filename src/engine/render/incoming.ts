import type { Game } from '../core/game';
import { positionOn, type GameMap, type PathData, type Point } from '../core/map';

/** El aviso de por dónde viene la siguiente oleada. Aquí se decide qué entradas se marcan; el pintor, cómo. */

/** El centro de la primera casilla de un camino, en casillas del mapa, y hacia dónde se avanza desde ella. */
export interface IncomingMark extends Point {
  dirX: number;
  dirY: number;
}

/** Las entradas de la siguiente oleada, sin repetir. Con una sola entrada en el mapa no hay nada que avisar. */
export function incomingMarks({ phase, nextWave, map }: Pick<Game, 'phase' | 'nextWave' | 'map'>): IncomingMark[] {
  if (phase !== 'build' || !nextWave) return [];
  const keyOf = ({ x, y }: Point): string => `${x},${y}`;
  const all = new Map([...map.paths.values()].map((path) => [path.id, entrance(map, path)]));
  if (new Set([...all.values()].map(keyOf)).size < 2) return [];
  const marks = new Map<string, IncomingMark>();
  for (const { path = map.defaultPath.id } of nextWave.groups) {
    const mark = all.get(path);
    if (mark) marks.set(keyOf(mark), mark);
  }
  return [...marks.values()];
}

/** Un camino puede empezar fuera del mapa: vale su primera casilla de dentro. */
function entrance(map: GameMap, path: PathData): IncomingMark {
  let distance = 0;
  let at = positionOn(path, distance);
  while (distance < path.length && !map.cell(Math.floor(at.x), Math.floor(at.y))) at = positionOn(path, ++distance);
  const { x, y, dirX, dirY } = at;
  return { x, y, dirX, dirY };
}
