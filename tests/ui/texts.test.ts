import { describe, expect, it } from 'vitest';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateArt, type ArtPack } from '../../src/engine/render/art';
import { withTexts } from '../../src/engine/ui/texts';

const game = {
  id: 'juego',
  name: 'Juego',
  towers: {},
  enemies: {},
  levels: [],
  difficulties: [{ id: 'facil', name: 'Fácil', description: 'Suave.', enemyHealth: 0.5 }, { id: 'normal', name: 'Normal' }],
} as unknown as GameDefinition;
const pack = (difficulties: unknown): ArtPack => ({ id: 'p', name: 'P', texts: { difficulties } }) as ArtPack;

describe('los nombres de las dificultades en un estilo', () => {
  it('cambian sin tocar lo que hacen', () => {
    expect(withTexts(game, pack({ facil: { name: 'Recluta' } })).difficulties).toEqual([
      { id: 'facil', name: 'Recluta', description: 'Suave.', enemyHealth: 0.5 },
      { id: 'normal', name: 'Normal' },
    ]);
    const { difficulties, ...plain } = game;
    expect(difficulties).toBeDefined();
    expect(withTexts(plain as GameDefinition, pack({}))).not.toHaveProperty('difficulties');
  });

  it('se comprueban', () => {
    const problems = validateArt(pack({ facil: { name: 3 }, rara: { name: 'X' } }), game).map(({ level, where }) => [level, where]);
    expect(problems).toEqual([['error', 'texts.difficulties.facil.name'], ['note', 'texts.difficulties.rara']]);
  });
});
