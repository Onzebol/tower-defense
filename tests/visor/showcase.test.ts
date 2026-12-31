import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STEP } from '../../src/engine/core/game';
import type { GameDefinition } from '../../src/engine/core/types';
import { mechanicsCheck } from '../../src/engine/core/mechanics';
import { validateGame } from '../../src/engine/core/validate';
import { AIMS, Closeup, CLOSEUP_SIZE, DIRECTIONS, showcase, startShowcase, TowerCloseup } from '../../src/visor/showcase';

const almenas: GameDefinition = JSON.parse(
  readFileSync(new URL('../../public/games/almenas/game.json', import.meta.url), 'utf8'),
);
const tower = almenas.towers.arqueros!;
const crowded: GameDefinition = {
  ...almenas,
  towers: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`torre-${i}`, tower])),
};
const run = (game: { step(dt: number): void }, seconds: number, each = () => {}) => {
  for (let i = 0; i < seconds / STEP; i++) {
    game.step(STEP);
    each();
  }
};

describe('el nivel de muestra', () => {
  it.each([['almenas', almenas], ['un juego con once torres', crowded]])('de %s es válido, y cuadrado para que no se traspone', (_, def) => {
    const shown = showcase(def);
    expect(validateGame(shown, [mechanicsCheck()])).toEqual([]);
    const { map } = shown.levels[0]!;
    expect(map.cols).toBe(map.rows);
  });

  it('tiene todos los adornos de los niveles del juego', () => {
    const props = ({ levels }: GameDefinition) =>
      new Set(levels.flatMap(({ map }) => Object.values(map.legend ?? {}).flatMap(({ prop }) => prop ?? [])));
    const { map } = showcase(almenas).levels[0]!;
    const used = new Set(map.layout!.join('').replaceAll('.', ''));
    expect(props(showcase(almenas))).toEqual(props(almenas));
    expect([...used].sort()).toEqual(Object.keys(map.legend!).sort());
  });
});

describe('la muestra en marcha', () => {
  it.each([['almenas', almenas], ['un juego con once torres', crowded]])('en %s están todas las torres y todos los enemigos', (_, def) => {
    const game = startShowcase(def);
    expect(new Set(game.towers.map(({ defId }) => defId))).toEqual(new Set(Object.keys(def.towers)));
    expect(new Set(game.enemies.map(({ defId }) => defId))).toEqual(new Set(Object.keys(def.enemies)));
  });

  it('cada enemigo pasa por las cuatro direcciones, y cada torre dispara', () => {
    const game = startShowcase(almenas);
    const seen = new Set<string>();
    const fired = new Set<string>();
    game.hooks.on('towerFired', ({ defId }) => fired.add(defId));
    run(game, 30, () => game.enemies.forEach(({ defId, dirX, dirY }) => seen.add(`${defId} ${dirX} ${dirY}`)));
    expect(seen.size).toBe(Object.keys(almenas.enemies).length * 4);
    expect(fired.size).toBe(Object.keys(almenas.towers).length);
  });

  it('no se acaba: nadie muere y quien completa la vuelta empieza otra', () => {
    const game = startShowcase(almenas);
    const count = game.enemies.length;
    run(game, 120);
    expect(game.finished).toBe(false);
    expect(game.enemies).toHaveLength(count);
    expect(game.enemies.every(({ health, def }) => health === def.health)).toBe(true);
  });
});

describe('el primer plano', () => {
  it.each(Object.entries(DIRECTIONS))('hacia %s, anda sin moverse del centro', (_, [dirX, dirY]) => {
    const closeup = new Closeup(almenas, 'jinete', [dirX, dirY]);
    run(closeup, 2);
    const [enemy] = closeup.game.enemies;
    expect(enemy).toMatchObject({ x: CLOSEUP_SIZE / 2, y: CLOSEUP_SIZE / 2, dirX, dirY });
    expect(enemy!.traveled).toBeCloseTo(almenas.enemies.jinete!.speed * 2);
  });
});

describe('el primer plano de una torre', () => {
  it('hay ocho direcciones distintas', () => {
    expect(new Set(Object.values(AIMS).map(([x, y]) => `${Math.sign(x)} ${Math.sign(y)}`)).size).toBe(8);
  });

  it.each(Object.entries(AIMS))('hacia %s, apunta y dispara a su cadencia, sin enemigos a la vista', (_, aim) => {
    const closeup = new TowerCloseup(almenas, 'ballesta', aim);
    let shots = 0;
    closeup.game.hooks.on('towerFired', () => shots++);
    run(closeup, almenas.towers.ballesta!.cooldown * 3 + 0.1);
    const [tower] = closeup.game.towers;
    expect(shots).toBe(4);
    expect(closeup.game.enemies).toHaveLength(0);
    expect(Math.atan2(tower!.target!.y - tower!.y, tower!.target!.x - tower!.x)).toBeCloseTo(Math.atan2(aim[1], aim[0]));
  });
});
