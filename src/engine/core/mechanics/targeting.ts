import type { Enemy, Tower } from '../game';
import type { StringKey } from '../../strings';
import type { Mechanic } from './index';

/** De cada modo, su texto y la cifra que se busca: gana el que la tenga más baja. */
const MODES = {
  first: { text: 'targetFirst', score: (_, enemy) => enemy.remaining },
  last: { text: 'targetLast', score: (_, enemy) => -enemy.remaining },
  strong: { text: 'targetStrong', score: (_, enemy) => -enemy.health },
  weak: { text: 'targetWeak', score: (_, enemy) => enemy.health },
  close: { text: 'targetClose', score: (tower, enemy) => (enemy.x - tower.x) ** 2 + (enemy.y - tower.y) ** 2 },
} satisfies Record<string, { text: StringKey; score(tower: Tower, enemy: Enemy): number }>;

export type TargetMode = keyof typeof MODES;

declare module '../game' {
  interface Tower {
    /** A quién dispara de los que tiene a tiro. */
    targetMode?: TargetMode;
  }
}

const ALL = Object.keys(MODES) as TargetMode[];
const isMode = (value: unknown): value is TargetMode => ALL.some((mode) => mode === value);

export const targeting: Mechanic<{ modes: string[]; default?: string }> = {
  id: 'targeting',
  name: 'Elegir objetivo',
  description: 'El jugador elige a quién dispara cada torre.',
  /** `modes`: los que se ofrecen, en su orden. `default`: el de una torre nueva; sin él, el primero. */
  defaults: { modes: ALL },

  install(game, config) {
    const known = config.modes.filter(isMode);
    const modes: readonly TargetMode[] = known.length > 0 ? known : ['first'];
    const initial = modes.find((mode) => mode === config.default) ?? modes[0]!;

    game.hooks.on('towerBuilt', (tower) => {
      tower.targetMode = initial;
    });
    game.hooks.filter('pickTarget', (chosen, tower, candidates) => {
      const { score } = MODES[tower.targetMode ?? initial];
      // El elegido es el más adelantado: con la misma cifra que otro, se queda.
      let [best, lowest] = [chosen, score(tower, chosen)];
      for (const enemy of candidates) {
        const own = score(tower, enemy);
        if (own < lowest || (own === lowest && enemy.remaining < best.remaining)) [best, lowest] = [enemy, own];
      }
      return best;
    });
    game.addTowerAction((tower) => {
      const mode = tower.targetMode ?? initial;
      const allowed = () => modes.length > 1 && !game.finished && game.towers.includes(tower);
      return {
        id: 'targeting',
        label: game.say('targetMode'),
        detail: game.say(MODES[mode].text),
        choice: true,
        enabled: allowed(),
        run: () => {
          if (allowed()) tower.targetMode = modes[(modes.indexOf(tower.targetMode ?? initial) + 1) % modes.length]!;
        },
      };
    });
  },

  validate(_, check, config) {
    const where = 'mechanics.targeting';
    const list = `Los que hay: ${ALL.join(', ')}.`;
    const modes = check.list(config.modes, `${where}.modes`, 'un modo');
    modes.forEach((mode, i) => {
      if (!isMode(mode)) check.note(`${where}.modes[${i}]`, `no se usa: no existe ese modo. ${list}`);
    });
    if (config.default !== undefined && modes.length > 0 && !(isMode(config.default) && modes.includes(config.default))) {
      check.note(`${where}.default`, 'no se usa: no es uno de los modos que se ofrecen.');
    }
  },
};
