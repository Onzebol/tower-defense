import { mergeSettings } from './mechanics';
import type { GameDefinition } from './types';

/** El juego tal como es en un nivel: con sus torres, sus mecánicas y sus reglas. No toca los datos. */
export function gameInLevel(def: GameDefinition, levelId: string): GameDefinition {
  const level = def.levels.find(({ id }) => id === levelId);
  if (!level) throw new Error(`El juego «${def.id}» no tiene el nivel «${levelId}».`);
  const { startingMoney, startingLives, timeBetweenWaves, towers, mechanics } = level;
  return {
    ...def,
    rules: {
      ...def.rules,
      ...(startingMoney !== undefined && { startingMoney }),
      ...(startingLives !== undefined && { startingLives }),
      ...(timeBetweenWaves !== undefined && { timeBetweenWaves }),
    },
    // En el orden del juego, que es el de los botones: así no cambian de sitio entre niveles.
    towers: towers ? Object.fromEntries(Object.entries(def.towers).filter(([id]) => towers.includes(id))) : def.towers,
    mechanics: mergeSettings(def.mechanics, mechanics),
  };
}
