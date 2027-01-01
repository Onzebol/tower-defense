import type { GameDefinition } from '../core/types';
import type { ArtPack } from '../render/art';

/** Los nombres de las cosas de un juego, que el estilo puede cambiar sin tocar las reglas. */

type Kind = 'towers' | 'enemies' | 'levels' | 'difficulties' | 'spells' | 'perks';

export function displayName(game: GameDefinition, pack: ArtPack, kind: Kind, id: string): string {
  const own = kind === 'levels' || kind === 'difficulties' || kind === 'perks' ? game[kind]?.find((item) => item.id === id) : game[kind]?.[id];
  return pack.texts?.[kind]?.[id]?.name ?? own?.name ?? id;
}

/** El mismo juego con los nombres y descripciones del estilo. */
export function withTexts(game: GameDefinition, pack: ArtPack): GameDefinition {
  const { texts } = pack;
  if (!texts) return game;
  const dress = <T extends object>(kind: Kind, id: string, item: T): T => ({
    ...item,
    name: displayName(game, pack, kind, id),
    ...(texts[kind]?.[id]?.description !== undefined && { description: texts[kind][id].description }),
  });
  const dressAll = <T extends object>(kind: Kind, items: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(items).map(([id, item]) => [id, dress(kind, id, item)]));
  return {
    ...game,
    name: texts.name ?? game.name,
    ...(texts.description !== undefined && { description: texts.description }),
    towers: dressAll('towers', game.towers),
    enemies: dressAll('enemies', game.enemies),
    ...(game.spells && { spells: dressAll('spells', game.spells) }),
    ...(game.perks && { perks: game.perks.map((perk) => dress('perks', perk.id, perk)) }),
    levels: game.levels.map((level) => dress('levels', level.id, level)),
    ...(game.difficulties && { difficulties: game.difficulties.map((difficulty) => dress('difficulties', difficulty.id, difficulty)) }),
  };
}
