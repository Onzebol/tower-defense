import { expandLevels } from './autoLevels';
import type { DifficultyDef, GameDefinition } from './types';

export const findDifficulty = ({ difficulties = [] }: Pick<GameDefinition, 'difficulties'>, id: string | null | undefined): DifficultyDef | undefined =>
  difficulties.find((difficulty) => difficulty.id === id);

/** La marcada con `default`, o la primera. */
export const defaultDifficulty = ({ difficulties = [] }: Pick<GameDefinition, 'difficulties'>): DifficultyDef | undefined =>
  difficulties.find((difficulty) => difficulty.default) ?? difficulties[0];

/** El juego tal como es en una dificultad. Los datos tienen que ser válidos, y no los toca. */
export function withDifficulty(def: GameDefinition, id: string | undefined): GameDefinition {
  const difficulty = findDifficulty(def, id);
  if (!difficulty) return def;
  const { enemyHealth = 1, startingMoney = 1 } = difficulty;
  if (enemyHealth === 1 && startingMoney === 1) return def;
  // Antes de tocar la vida: las oleadas automáticas se reparten según la que tenga cada enemigo.
  // El modo infinito va fuera: sus números son para la vida de siempre, y sus oleadas ya están hechas o no se van a jugar.
  const { levels, rules, enemies, endless: _, ...rest } = expandLevels(def);
  return {
    ...rest,
    rules: { ...rules, startingMoney: Math.round(rules.startingMoney * startingMoney) },
    enemies: Object.fromEntries(Object.entries(enemies).map(([enemyId, enemy]) => [enemyId, { ...enemy, health: scaled(enemy.health, enemyHealth) }])),
    levels: levels.map((level) => (level.startingMoney === undefined ? level : { ...level, startingMoney: Math.round(level.startingMoney * startingMoney) })),
  };
}

/** Entera, para que se lea bien en la ficha, pero nunca cero. */
export const scaled = (health: number, factor: number): number => Math.round(health * factor) || health * factor;
