import { autoMap, type AutoMap } from './autoMap';
import { autoWaves, type AutoWavesDef } from './autoWaves';
import type { GameDefinition, LevelDef, MapDef } from './types';

/** El juego con sus mapas y oleadas automáticos ya hechos. Los datos tienen que ser válidos, y no los toca. */
export function expandLevels(def: GameDefinition): GameDefinition {
  return { ...def, levels: def.levels.map((level) => expandLevel(level, def)) };
}

function expandLevel(level: LevelDef, { enemies }: GameDefinition): LevelDef {
  const map: MapDef = 'auto' in level.map ? autoMap(level.map as unknown as AutoMap) : level.map;
  const waves: unknown = level.waves;
  if (Array.isArray(waves)) return map === level.map ? level : { ...level, map };
  return { ...level, map, waves: autoWaves(waves as AutoWavesDef, enemies, Object.keys(map.paths)) };
}
