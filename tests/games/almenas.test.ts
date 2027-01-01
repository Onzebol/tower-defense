import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bestCell, greedy, passive, playLevel } from '../../src/engine/core/bot';
import { defaultDifficulty, withDifficulty } from '../../src/engine/core/difficulty';
import { withEndless } from '../../src/engine/core/endless';
import { Game, STEP } from '../../src/engine/core/game';
import type { AssembledGame } from '../../src/engine/core/levels';
import { GameMap } from '../../src/engine/core/map';
import { perksCost, withPerks } from '../../src/engine/core/perks';
import { starResult } from '../../src/engine/core/stars';
import type { GameDefinition } from '../../src/engine/core/types';
import { validateArt, type ArtPack, type SpriteDef } from '../../src/engine/render/art';
import { loaderOf } from './disk';
import { skilled, withSpells } from './skilled';

/** Lo que se le exige a «Almenas» y no a cualquier juego. En una copia del repo sin él, no hay nada que probar. */

const folder = new URL('../../public/games/', import.meta.url);
const loadPack = (game: string, pack: string): ArtPack =>
  JSON.parse(readFileSync(new URL(`${game}/art/${pack}/art.json`, folder), 'utf8'));

if (existsSync(new URL('almenas/', folder))) almenas(await loaderOf(new URL('../', folder))('almenas'));
else it.skip('«Almenas» no está en este repo', () => {});

function almenas({ game, problems }: AssembledGame): void {
  /** Una copia, que cada prueba puede cambiar. */
  const load = () => structuredClone(game);

  it('no le sobra ningún dato ni ningún dibujo', () => {
    expect(problems).toEqual([]);
    expect(validateArt(loadPack('almenas', 'dibujos'), load())).toEqual([]);
  });

  it('cada torre tiene dos mejoras, que dan algo menos de daño por moneda que otra torre igual, y más alcance o área al final', () => {
    for (const [id, { cost, cooldown, attack, upgrades = [] }] of Object.entries(load().towers)) {
      expect(upgrades, id).toHaveLength(2);
      let damage = attack.damage;
      for (const upgrade of upgrades) {
        const gained = ((upgrade.attack?.damage ?? damage) - damage) / cooldown / upgrade.cost;
        const bought = attack.damage / cooldown / cost;
        expect(gained / bought, id).toBeGreaterThan(0.6);
        expect(gained / bought, id).toBeLessThan(1);
        damage = upgrade.attack?.damage ?? damage;
      }
      expect(upgrades[1]!.range, id).toBeDefined();
    }
  });

  describe('el modo infinito se acaba siempre, entre la oleada 20 y la 40', () => {
    const between = ({ phase, wave }: { phase: string; wave: number }) => {
      expect(phase).toBe('lost');
      expect(wave).toBeGreaterThanOrEqual(20);
      expect(wave).toBeLessThanOrEqual(40);
    };

    it.each(['la-aldea', 'dos-frentes'])('jugando sin más, en «%s»', (id) => between(playLevel(withEndless(load()), id, greedy(), { maxTime: 4 * 3600 })), 60_000);

    it.each(game.levels)('en «$name», el primer jefe no es un muro', ({ id }) => {
      for (const { id: difficulty } of game.difficulties!) {
        const def = withDifficulty(withEndless(load()), difficulty);
        const level = def.levels.find((level) => level.id === id)!;
        level.waves = level.waves.slice(0, 11);
        expect(playLevel(def, id, withSpells(skilled())).wave, difficulty).toBe(11);
      }
      const def = withEndless(load());
      const level = def.levels.find((level) => level.id === id)!;
      level.waves = level.waves.slice(0, 11);
      expect(playLevel(def, id, greedy()).wave, 'sin más').toBe(11);
    });

    it('jugando bien, en la dificultad más fácil y con todas las mejoras', () => {
      const def = withEndless(load());
      const all = Object.fromEntries(def.perks!.map(({ id, costs }) => [id, costs.length]));
      const easy = withPerks(withDifficulty(def, 'escudero'), all);
      between(playLevel(easy, 'tierra-de-nadie', withSpells(skilled({ ahead: 3, patience: 0.5 })), { maxTime: 4 * 3600 }));
    }, 60_000);
  });

  it('el señor de la guerra es el único jefe, y solo sale en la última oleada de la campaña', () => {
    const { levels, enemies } = load();
    expect([...new Game(load(), 'camino-real').bosses!]).toEqual(['senor']);
    expect(enemies.senor!.boss).toBe(true);
    const withBoss = levels.flatMap(({ id, waves }) => waves.flatMap(({ groups }, i) => (groups.some(({ enemy }) => enemy === 'senor') ? [`${id} ${i + 1}/${waves.length}`] : [])));
    expect(withBoss).toEqual(['camino-real 9/9']);
  });

  it('en «Almenas», el paquete «dibujos» tiene todas las torres y la meta', () => {
    const pack = loadPack('almenas', 'dibujos');
    expect(Object.keys(pack.towers ?? {}).sort()).toEqual(Object.keys(load().towers).sort());
    expect(pack.goal?.image).toBeDefined();
  });

  it('en «Almenas», cada torre tiene un dibujo por nivel', () => {
    const { towers = {} } = loadPack('almenas', 'dibujos');
    for (const [id, { upgrades = [] }] of Object.entries(load().towers)) {
      const drawings = towers[id]?.levels?.map(({ image }) => image) ?? [];
      expect(drawings, id).toHaveLength(upgrades.length + 1);
      expect(new Set(drawings).size, id).toBe(drawings.length);
    }
  });

  it('en «Almenas», el paquete «dibujos» tiene a todos los enemigos andando', () => {
    const { enemies = {} } = loadPack('almenas', 'dibujos');
    expect(Object.keys(enemies).sort()).toEqual(Object.keys(load().enemies).sort());
    for (const sprite of Object.values(enemies)) expect(sprite.frames).toBeGreaterThan(1);
  });

  it('en «Almenas», los enemigos andan también de frente y de espaldas, al mismo paso y con la misma altura', () => {
    const { enemies = {} } = loadPack('almenas', 'dibujos');
    /** Lo que mide una casilla en píxeles de la imagen, y el alto en casillas. El ancho y el alto de un PNG están en su cabecera. */
    const measure = ({ image, size = 1, frames = 1 }: SpriteDef) => {
      const png = readFileSync(new URL(`almenas/art/dibujos/${image}`, folder));
      const scale = png.readUInt32BE(16) / frames / size;
      return { scale, height: png.readUInt32BE(20) / scale };
    };
    for (const [id, side] of Object.entries(enemies)) {
      for (const key of ['up', 'down'] as const) {
        const view = side[key];
        expect(view, `${id}.${key}`).toMatchObject({ frames: side.frames, stride: side.stride });
        // En los que vuelan el alto depende de las alas: sus vistas salen de la misma hoja, y van a la misma escala.
        const what = load().enemies[id]!.flying ? 'scale' : 'height';
        expect(Math.abs(measure(view!)[what] / measure(side)[what] - 1), `${what} de ${id}.${key}`).toBeLessThan(what === 'scale' ? 0.01 : 0.1);
      }
    }
  });

  it.each(Object.keys(load().towers))('en «Almenas», la torre «%s» tiene 8 direcciones y animación de disparo', (id) => {
    const turret = loadPack('almenas', 'dibujos').towers?.[id]?.turret;
    expect(turret).toMatchObject({ angles: 5, frames: 3 });
    expect(turret?.shot).toHaveLength(2);
  });

  it.each(load().levels)('en «$name» no hay adornos en el camino', ({ map: def }) => {
    const map = new GameMap(def);
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        const cell = map.cell(col, row);
        expect(cell?.path && cell.prop, `${col},${row}`).toBeFalsy();
      }
    }
  });

  it('en «Almenas», todos los adornos de los mapas tienen dibujo', () => {
    const { props = {} } = loadPack('almenas', 'dibujos');
    const used = load().levels.flatMap(({ map }) => Object.values(map.legend ?? {}).flatMap(({ prop }) => prop ?? []));
    expect(new Set(used).size).toBeGreaterThan(0);
    for (const id of new Set(used)) {
      expect(props[id]?.image, id).toBeDefined();
      // En la fila de arriba no hay sitio por encima de la casilla: lo que sobresalga se corta.
      const { image, size = 1, anchor = [0.5, 0.5] } = props[id]!;
      const png = readFileSync(new URL(`almenas/art/dibujos/${image}`, folder));
      const height = (size * png.readUInt32BE(20)) / png.readUInt32BE(16);
      expect(height * anchor[1], `lo que ${id} sube desde el centro`).toBeLessThan(0.53);
    }
  });

  it('en «Almenas», todos los proyectiles tienen dibujo y salen del arma', () => {
    const { projectiles = {}, towers = {} } = loadPack('almenas', 'dibujos');
    for (const [id, { attack }] of Object.entries(load().towers)) {
      expect(projectiles[attack.projectile!]?.image, id).toBeDefined();
      expect(towers[id]?.muzzle, id).toBeDefined();
      if (attack.splash) expect(projectiles[attack.projectile!]?.blast?.image, id).toBeDefined();
    }
  });

  describe('Almenas: la dificultad sube poco a poco', () => {
    const def = load();
    const play = (level: string, change: Partial<GameDefinition> = {}, strategy = greedy()) =>
      playLevel({ ...def, ...change }, level, strategy);
    /** El mismo juego con la vida de los enemigos multiplicada. */
    const harder = (factor: number): Partial<GameDefinition> => ({
      enemies: Object.fromEntries(
        Object.entries(def.enemies).map(([id, enemy]) => [id, { ...enemy, health: enemy.health * factor }]),
      ),
    });
    const halfMoney = { rules: { ...def.rules, startingMoney: def.rules.startingMoney / 2 } };
    const levels = def.levels.map(({ id }) => id);

    it('los niveles van en este orden', () => {
      expect(levels).toEqual(['la-aldea', 'la-colina', 'el-bosque', 'dos-frentes', 'tierra-de-nadie', 'camino-real']);
    });

    it('es una campaña que va de básico a experto', () => {
      expect(def.campaign).toBe(true);
      expect(def.levels.map(({ difficulty }) => difficulty)).toEqual(['Básico', 'Fácil', 'Medio', 'Avanzado', 'Difícil', 'Experto']);
    });

    describe('en cada dificultad', () => {
      const on = (id: string) => withDifficulty(def, id);

      it('son Escudero, Caballero y Leyenda, y la de siempre es Caballero', () => {
        expect(def.difficulties?.map(({ name }) => name)).toEqual(['Escudero', 'Caballero', 'Leyenda']);
        expect(defaultDifficulty(def)?.id).toBe('caballero');
        expect(on('caballero')).toEqual(def);
      });

      it.each(levels)('en Escudero, hasta el bot sencillo gana «%s» con 18 vidas o más', (id) => {
        const { phase, lives } = playLevel(on('escudero'), id, greedy());
        expect(phase).toBe('won');
        expect(lives).toBeGreaterThanOrEqual(18);
      });

      it.each(levels)('en Leyenda, «%s» se puede ganar jugando bien', (id) => {
        const { phase } = playLevel(on('leyenda'), id, skilled(id === 'el-bosque' ? { ahead: 1, patience: 1 } : { ahead: 3, splash: 3, slow: 20, patience: 1 }));
        expect(phase).toBe('won');
      });

      it('en Leyenda, al bot sencillo no le basta con lo que le basta en Caballero', () => {
        const simple = (id: string, level: string) => playLevel(on(id), level, greedy());
        expect(simple('caballero', 'camino-real').phase).toBe('won');
        expect(simple('leyenda', 'camino-real').phase).toBe('lost');
        expect(simple('leyenda', 'dos-frentes').lives).toBeLessThan(simple('caballero', 'dos-frentes').lives);
      });
    });

    it.each(levels)('en «%s», solo con hechizos no se pasa de la oleada 3, ni en Escudero', (id) => {
      const { phase, wave } = playLevel(withDifficulty(def, 'escudero'), id, withSpells(passive));
      expect(phase).toBe('lost');
      expect(wave).toBeLessThanOrEqual(3);
    });

    describe('las mejoras permanentes', () => {
      const all = Object.fromEntries(def.perks!.map(({ id, costs }) => [id, costs.length]));

      it('una dificultad completa no las paga todas, y las tres sí', () => {
        const stars = def.levels.length * (def.stars!.length + 1);
        expect(perksCost(def, all)).toBeGreaterThan(stars * 2);
        expect(perksCost(def, all)).toBeLessThanOrEqual(stars * def.difficulties!.length);
      });

      it.each([
        ['el bot sencillo', () => withSpells(greedy())],
        ['uno hábil', () => withSpells(skilled({ ahead: 3, splash: 3, slow: 20 }))],
      ])('con todas, «El camino real» en Leyenda se gana, pero cuesta vidas: %s', (_, make) => {
        const { phase, lives } = playLevel(withPerks(withDifficulty(def, 'leyenda'), all), 'camino-real', make());
        expect(phase).toBe('won');
        expect(lives).toBeLessThan(def.rules.startingLives);
      });
    });

    it('los hechizos salvan un nivel que sin ellos se pierde por poco', () => {
      const play = (strategy: ReturnType<typeof greedy>) => playLevel(withDifficulty(def, 'leyenda'), 'camino-real', strategy).phase;
      expect([play(greedy()), play(withSpells(greedy()))]).toEqual(['lost', 'won']);
    });

    it('da tres estrellas con 18 vidas de 20 y dos con 10', () => {
      const stars = (lives: number) => starResult(def.stars!, lives, def.rules.startingLives).won;
      expect([1, 9, 10, 17, 18, 20].map(stars)).toEqual([1, 1, 2, 2, 3, 3]);
    });

    it('«Tierra de nadie» es automático: el mapa y las oleadas', () => {
      const written = JSON.parse(readFileSync(new URL('almenas/levels/tierra-de-nadie.json', folder), 'utf8'));
      expect(written.map.auto).toBeDefined();
      expect(written.map.paths).toBeUndefined();
      expect(written.waves.count).toBe(def.levels.find(({ id }) => id === 'tierra-de-nadie')!.waves.length);
    });

    it('«Dos frentes» tiene dos caminos que acaban en la misma meta: primero ataca uno, luego el otro y después los dos a la vez', () => {
      const { map, waves } = def.levels.find(({ id }) => id === 'dos-frentes')!;
      const paths = Object.entries(map.paths);
      expect(paths).toHaveLength(2);
      expect(new Set(paths.map(([, cells]) => String(cells[0]))).size).toBe(2);
      expect(new Set(paths.map(([, cells]) => String(cells.at(-1)))).size).toBe(1);
      const fronts = waves.map(({ groups }) => [...new Set(groups.map(({ path }) => path))].sort());
      const [north, south] = paths.map(([id]) => id);
      expect(fronts.slice(0, 2)).toEqual([[north], [south]]);
      for (const both of fronts.slice(2)) expect(both).toEqual([north, south].sort());
    });

    it('en «Dos frentes», defender solo un camino no basta', () => {
      const { map } = def.levels.find(({ id }) => id === 'dos-frentes')!;
      for (const open of Object.keys(map.paths)) {
        const game = new Game({ ...def, rules: { ...def.rules, startingMoney: 1e4 } }, 'dos-frentes');
        const other = [...game.map.paths.values()].find(({ id }) => id !== open)!;
        // Arqueros pegados al otro camino, en el tramo de antes de juntarse.
        const row = other.points[0]!.y - 0.5;
        for (const beside of [row - 1, row + 1]) for (let col = 0; col < 4; col++) game.build('arqueros', col, beside);
        expect(game.towers.length).toBeGreaterThanOrEqual(6);
        game.startNextWave();
        while (!game.finished) {
          game.step(STEP);
          game.startNextWave();
        }
        expect(game.phase, open).toBe('lost');
      }
    });

    it.each(def.levels)('«$name»: sin construir nada se pierde', ({ id }) => {
      expect(play(id, {}, passive).phase).toBe('lost');
    });

    // Cada nivel aguanta menos que el anterior: con el factor que uno supera, el siguiente se pierde.
    it.each([
      ['la-aldea', 3, 4.5],
      ['la-colina', 1.7, 3],
      ['el-bosque', 1.6, 1.7],
      ['dos-frentes', 1.4, 1.6],
      ['tierra-de-nadie', 1.2, 1.4],
      ['camino-real', 1, 1.2],
    ])('«%s»: el bot gana con la vida de los enemigos ×%d y pierde con ×%d', (id, wins, loses) => {
      expect(play(id, harder(wins)).phase).toBe('won');
      expect(play(id, harder(loses)).phase).toBe('lost');
    });

    it('el primero perdona: se gana sin perder vidas, y también con la mitad del dinero', () => {
      expect(play('la-aldea')).toMatchObject({ phase: 'won', lives: def.rules.startingLives });
      expect(play('la-aldea', halfMoney).phase).toBe('won');
    });

    it('«El camino real» exige: con la mitad del dinero se pierde', () => {
      expect(play('camino-real', halfMoney).phase).toBe('lost');
    });

    it.each(Object.keys(def.towers))('en «El camino real» no basta con una sola clase de torre: solo con «%s» se pierde', (id) => {
      expect(play('camino-real', { towers: { [id]: def.towers[id]! }, perks: undefined } as never).phase).toBe('lost');
    });

    it('el ariete no se frena con el frío, y la bombarda es lo que más daño le hace por moneda', () => {
      const ram = def.enemies.ariete!;
      expect(ram.immune).toContain('frío');
      const perCoin = Object.entries(def.towers).map(([id, { cost, cooldown, attack }]): [string, number] => [
        id,
        (attack.damage * (1 - (ram.resist?.[attack.damageType!] ?? 0))) / cooldown / cost,
      ]);
      expect(perCoin.sort(([, a], [, b]) => b - a)[0]![0]).toBe('bombarda');
    });

    it('el señor de la guerra es el jefe final: sale una vez, en la última oleada, y si llega a la meta se pierde', () => {
      const appearances = def.levels.flatMap(({ id, waves }) =>
        waves.flatMap(({ groups }, i) => groups.filter(({ enemy }) => enemy === 'senor').map(({ count }) => ({ id, left: waves.length - 1 - i, count }))),
      );
      expect(appearances).toEqual([{ id: 'camino-real', left: 0, count: 1 }]);
      const { health, damage } = def.enemies.senor!;
      expect(damage).toBeGreaterThanOrEqual(def.rules.startingLives);
      for (const [id, enemy] of Object.entries(def.enemies)) if (id !== 'senor') expect(health / enemy.health, id).toBeGreaterThan(3);
    });

    it('con todas las mecánicas apagadas, el primer nivel se puede superar', () => {
      expect(play('la-aldea', { mechanics: {} }).phase).toBe('won');
    });

    it('cada enemigo con resistencias tiene también un punto débil, y ninguno es inmune', () => {
      for (const [id, { resist }] of Object.entries(def.enemies)) {
        if (!resist) continue;
        expect(Math.min(...Object.values(resist)), id).toBeLessThan(0);
        expect(Math.max(...Object.values(resist)), id).toBeLessThan(1);
      }
    });

    it.each(def.levels)('«$name»: ninguna oleada llega al doble de vida que la mayor de las anteriores', ({ waves }) => {
      const totals = waves.map(({ groups }) =>
        groups.reduce((sum, { enemy, count }) => sum + count * def.enemies[enemy]!.health, 0),
      );
      for (let i = 1; i < totals.length; i++) {
        expect(totals[i]! / Math.max(...totals.slice(0, i)), `oleada ${i + 1}`).toBeLessThan(2);
      }
    });

    it('ninguna oleada estrena más de un tipo de enemigo', () => {
      const seen = new Set<string>();
      for (const { groups } of def.levels.flatMap(({ waves }) => waves)) {
        const before = seen.size;
        for (const { enemy } of groups) seen.add(enemy);
        expect(seen.size - before).toBeLessThanOrEqual(1);
      }
    });
  });

  it('en «Almenas», la escarcha ayuda a las demás más que gastar lo mismo en arqueros', () => {
    /** Vidas que se pierden en la última oleada, con enemigos más flojos porque hay pocas torres. */
    const leaked = (extra: string[]) => {
      const def = load();
      for (const enemy of Object.values(def.enemies)) enemy.health *= 0.2;
      const level = def.levels.find(({ id }) => id === 'camino-real')!;
      level.waves = level.waves.slice(-1);
      const game = new Game({ ...def, rules: { ...def.rules, startingMoney: 1e5, startingLives: 1000 } }, level.id);
      for (const id of ['arqueros', 'arqueros', ...extra, 'arqueros', 'arqueros', 'arqueros', 'arqueros']) game.build(id, ...bestCell(game, id)!);
      game.startNextWave();
      while (!game.finished) game.step(STEP);
      return 1000 - game.lives;
    };
    expect(leaked(['escarcha'])).toBeLessThan(leaked(['arqueros', 'arqueros']) / 2);
  });

  describe('Almenas: la bombarda', () => {
    /** A cuántos alcanza cada disparo en una oleada, con una sola bombarda y enemigos que no mueren. */
    const victimsPerShot = (levelId: string, wave: number): number => {
      const def = load();
      for (const enemy of Object.values(def.enemies)) enemy.health = 1e9;
      delete def.endless;
      const level = def.levels.find(({ id }) => id === levelId)!;
      level.waves = [level.waves[wave - 1]!];
      const game = new Game({ ...def, rules: { ...def.rules, startingLives: 1e6 } }, levelId);
      game.build('bombarda', ...bestCell(game, 'bombarda')!);
      let [shots, hits] = [0, 0];
      game.hooks.on('impact', () => void shots++);
      game.hooks.on('hit', () => void hits++);
      game.startNextWave();
      while (!game.finished) game.step(STEP);
      return hits / shots;
    };

    it('contra los primeros, que van sueltos, da a pocos; contra un pelotón, a muchos', () => {
      expect(victimsPerShot('la-aldea', 1)).toBeLessThan(2);
      expect(victimsPerShot('camino-real', 6)).toBeGreaterThan(4);
    });
  });
}
