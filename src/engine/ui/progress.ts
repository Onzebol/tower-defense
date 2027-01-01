import type { GameDefinition, LevelDef } from '../core/types';
import { isObject } from '../core/validate';

/** La campaña: qué niveles se han superado, cuáles se pueden jugar y cuál toca. */

/** Donde se guarda; en el navegador, `localStorage`. */
export type ProgressStore = Pick<Storage, 'getItem' | 'setItem'>;

const VERSION = 1;
/** Con prefijo: la página comparte almacén con todo lo que haya en su dominio. */
const keyOf = (gameId: string): string => `tower-defense/progreso/${gameId}`;

/**
 * Los niveles superados de cada juego. Manda lo que hay en memoria, y el
 * almacén es una copia: si el navegador no deja guardar, se avanza igual hasta
 * que se cierra la página.
 */
export class Progress {
  private readonly best = new Map<string, Map<string, number>>();

  /** `open` puede lanzar: hay navegadores que prohíben hasta mirar el almacén. */
  constructor(private readonly open: () => ProgressStore) {}

  of(gameId: string): ReadonlySet<string> {
    return new Set(this.starsOf(gameId).keys());
  }

  /** La mejor marca de cada nivel superado: una estrella como poco. */
  starsOf(gameId: string): ReadonlyMap<string, number> {
    // Se relee cada vez: otra pestaña puede haber superado algo.
    const all = this.read(gameId);
    for (const [id, stars] of this.best.get(gameId) ?? []) all.set(id, Math.max(stars, all.get(id) ?? 0));
    this.best.set(gameId, all);
    return all;
  }

  win(gameId: string, levelId: string, stars = 1): void {
    const all = new Map(this.starsOf(gameId));
    all.set(levelId, Math.max(stars, all.get(levelId) ?? 0));
    this.best.set(gameId, all);
    try {
      this.open().setItem(keyOf(gameId), JSON.stringify({ version: VERSION, beaten: [...all.keys()], stars: Object.fromEntries(all) }));
    } catch {
      // Sin sitio o sin permiso: queda en memoria.
    }
  }

  private read(gameId: string): Map<string, number> {
    try {
      const saved = JSON.parse(this.open().getItem(keyOf(gameId)) ?? 'null') as { version?: unknown; beaten?: unknown; stars?: unknown } | null;
      if (saved?.version !== VERSION || !Array.isArray(saved.beaten)) return new Map();
      const stars = isObject(saved.stars) ? saved.stars : {};
      const marked = (id: string): number => (Object.hasOwn(stars, id) && Number.isInteger(stars[id]) ? Math.max(1, Number(stars[id])) : 1);
      return new Map(saved.beaten.filter((id): id is string => typeof id === 'string').map((id) => [id, marked(id)]));
    } catch {
      return new Map();
    }
  }
}

export interface CampaignStep {
  level: LevelDef;
  state: 'open' | 'beaten' | 'closed';
  /** El que hay que superar para abrirlo, si está cerrado. */
  after?: LevelDef;
}

/** Los niveles en orden, con su estado. Con `free` no se cierra ninguno. */
export function campaignSteps({ campaign, levels }: GameDefinition, beaten: ReadonlySet<string>, free = false): CampaignStep[] {
  return levels.map((level, i) => {
    if (campaign && beaten.has(level.id)) return { level, state: 'beaten' };
    const after = levels[i - 1];
    if (!campaign || free || !after || beaten.has(after.id)) return { level, state: 'open' };
    return { level, state: 'closed', after };
  });
}

export const isOpen = (def: GameDefinition, beaten: ReadonlySet<string>, levelId: string, free = false): boolean =>
  campaignSteps(def, beaten, free).some(({ level, state }) => level.id === levelId && state !== 'closed');

/** El primero sin superar. Siempre está abierto. */
export const pendingLevel = ({ levels }: GameDefinition, beaten: ReadonlySet<string>): LevelDef | undefined =>
  levels.find(({ id }) => !beaten.has(id));

/** Las estrellas conseguidas en los niveles de un juego, y las que hay. */
export function starTotal({ levels, stars = [] }: GameDefinition, best: ReadonlyMap<string, number>): { won: number; total: number } {
  const each = stars.length + 1;
  return { won: levels.reduce((sum, { id }) => sum + Math.min(each, best.get(id) ?? 0), 0), total: levels.length * each };
}

/** Qué viene después de ganar un nivel que ya está apuntado como superado. */
export function afterWin(def: GameDefinition, beaten: ReadonlySet<string>, levelId: string): { next: LevelDef | undefined; complete: boolean } {
  const next = def.levels[def.levels.findIndex(({ id }) => id === levelId) + 1];
  return { next, complete: def.campaign === true && !next && !pendingLevel(def, beaten) };
}
