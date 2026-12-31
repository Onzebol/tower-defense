import type { GameDefinition, LevelDef } from '../core/types';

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
  private readonly beaten = new Map<string, Set<string>>();

  /** `open` puede lanzar: hay navegadores que prohíben hasta mirar el almacén. */
  constructor(private readonly open: () => ProgressStore) {}

  of(gameId: string): ReadonlySet<string> {
    // Se relee cada vez: otra pestaña puede haber superado algo.
    const all = new Set([...this.read(gameId), ...(this.beaten.get(gameId) ?? [])]);
    this.beaten.set(gameId, all);
    return all;
  }

  win(gameId: string, levelId: string): void {
    const all = new Set(this.of(gameId)).add(levelId);
    this.beaten.set(gameId, all);
    try {
      this.open().setItem(keyOf(gameId), JSON.stringify({ version: VERSION, beaten: [...all] }));
    } catch {
      // Sin sitio o sin permiso: queda en memoria.
    }
  }

  private read(gameId: string): string[] {
    try {
      const saved = JSON.parse(this.open().getItem(keyOf(gameId)) ?? 'null') as { version?: unknown; beaten?: unknown } | null;
      if (saved?.version !== VERSION || !Array.isArray(saved.beaten)) return [];
      return saved.beaten.filter((id): id is string => typeof id === 'string');
    } catch {
      return [];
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

/** Qué viene después de ganar un nivel que ya está apuntado como superado. */
export function afterWin(def: GameDefinition, beaten: ReadonlySet<string>, levelId: string): { next: LevelDef | undefined; complete: boolean } {
  const next = def.levels[def.levels.findIndex(({ id }) => id === levelId) + 1];
  return { next, complete: def.campaign === true && !next && !pendingLevel(def, beaten) };
}
