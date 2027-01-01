import { defaultDifficulty, findDifficulty } from '../core/difficulty';
import type { DifficultyDef, GameDefinition, LevelDef } from '../core/types';
import { isObject } from '../core/validate';

/** La campaña: qué niveles se han superado, cuáles se pueden jugar y cuál toca. */

/** Donde se guarda; en el navegador, `localStorage`. */
export type ProgressStore = Pick<Storage, 'getItem' | 'setItem'>;

const VERSION = 1;
/** Con prefijo: la página comparte almacén con todo lo que haya en su dominio. */
const keyOf = (gameId: string): string => `tower-defense/progreso/${gameId}`;
const difficultyKey = (gameId: string): string => `tower-defense/dificultad/${gameId}`;

/** La mejor marca de cada nivel, en una dificultad. */
type Marks = Map<string, number>;

interface Saved {
  beaten: Set<string>;
  /** Por dificultad. La de por defecto es `''`: así lo que se guardó antes de que hubiera sigue siendo suyo. */
  marks: Map<string, Marks>;
}

/**
 * Los niveles superados de cada juego, comunes a todas las dificultades, y las
 * estrellas de cada una. Manda lo que hay en memoria, y el almacén es una
 * copia: si el navegador no deja guardar, se avanza igual hasta que se cierra
 * la página.
 */
export class Progress {
  private readonly games = new Map<string, Saved>();

  /** `open` puede lanzar: hay navegadores que prohíben hasta mirar el almacén. */
  constructor(private readonly open: () => ProgressStore) {}

  of(gameId: string): ReadonlySet<string> {
    return this.load(gameId).beaten;
  }

  /** La mejor marca de cada nivel superado en esa dificultad; sin decirla, en la de por defecto. */
  starsOf(gameId: string, difficulty = ''): ReadonlyMap<string, number> {
    return this.load(gameId).marks.get(difficulty) ?? new Map();
  }

  win(gameId: string, levelId: string, stars = 1, difficulty = ''): void {
    const all = this.load(gameId);
    all.beaten.add(levelId);
    improve(all.marks, difficulty, levelId, stars);
    const { '': main = {}, ...difficulties } = Object.fromEntries([...all.marks].map(([id, marks]) => [id, Object.fromEntries(marks)]));
    try {
      this.open().setItem(keyOf(gameId), JSON.stringify({ version: VERSION, beaten: [...all.beaten], stars: main, difficulties }));
    } catch {
      // Sin sitio o sin permiso: queda en memoria.
    }
  }

  /** Lo de memoria y lo guardado, juntos. Se relee cada vez: otra pestaña puede haber superado algo. */
  private load(gameId: string): Saved {
    const all = this.read(gameId);
    const known = this.games.get(gameId);
    for (const id of known?.beaten ?? []) all.beaten.add(id);
    for (const [difficulty, marks] of known?.marks ?? []) for (const [id, stars] of marks) improve(all.marks, difficulty, id, stars);
    this.games.set(gameId, all);
    return all;
  }

  private read(gameId: string): Saved {
    const all: Saved = { beaten: new Set(), marks: new Map() };
    try {
      const saved: unknown = JSON.parse(this.open().getItem(keyOf(gameId)) ?? 'null');
      if (!isObject(saved) || saved.version !== VERSION || !Array.isArray(saved.beaten)) return all;
      for (const id of saved.beaten) if (typeof id === 'string') all.beaten.add(id);
      const { stars, difficulties } = saved;
      for (const id of all.beaten) {
        // Antes de las estrellas solo se guardaba qué se había superado: vale una. Después, lo que no está es de otra dificultad.
        if (!isObject(stars)) improve(all.marks, '', id, 1);
        else if (Object.hasOwn(stars, id)) improve(all.marks, '', id, isMark(stars[id]) ? stars[id] : 1);
      }
      for (const [difficulty, marks] of Object.entries(isObject(difficulties) ? difficulties : {})) {
        for (const [id, mark] of Object.entries(isObject(marks) ? marks : {})) if (isMark(mark)) improve(all.marks, difficulty, id, mark);
      }
    } catch {
      // Sin permiso o estropeado: se sigue con lo de memoria.
    }
    return all;
  }
}

const isMark = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 1;

function improve(all: Map<string, Marks>, difficulty: string, levelId: string, stars: number): void {
  const marks = all.get(difficulty) ?? new Map<string, number>();
  marks.set(levelId, Math.max(stars, marks.get(levelId) ?? 0));
  all.set(difficulty, marks);
}

const recordsKey = (gameId: string): string => `tower-defense/infinito/${gameId}`;

/** La oleada más alta del modo infinito, por mapa y dificultad. Se guarda como el progreso. */
export class Records {
  private readonly games = new Map<string, Map<string, Marks>>();

  constructor(private readonly open: () => ProgressStore) {}

  /** La de ese mapa, o 0. */
  of(gameId: string, levelId: string, difficulty = ''): number {
    return this.load(gameId).get(difficulty)?.get(levelId) ?? 0;
  }

  reach(gameId: string, levelId: string, wave: number, difficulty = ''): void {
    const all = this.load(gameId);
    if (wave <= (all.get(difficulty)?.get(levelId) ?? 0)) return;
    improve(all, difficulty, levelId, wave);
    try {
      this.open().setItem(recordsKey(gameId), JSON.stringify(Object.fromEntries([...all].map(([id, marks]) => [id, Object.fromEntries(marks)]))));
    } catch {
      // Queda en memoria.
    }
  }

  private load(gameId: string): Map<string, Marks> {
    const all = this.games.get(gameId) ?? new Map<string, Marks>();
    this.games.set(gameId, all);
    try {
      const saved: unknown = JSON.parse(this.open().getItem(recordsKey(gameId)) ?? 'null');
      for (const [difficulty, marks] of Object.entries(isObject(saved) ? saved : {})) {
        for (const [id, mark] of Object.entries(isObject(marks) ? marks : {})) if (isMark(mark)) improve(all, difficulty, id, mark);
      }
    } catch {
      // Sin permiso o estropeado: se sigue con lo de memoria.
    }
    return all;
  }
}

/** El modo infinito se abre al superar el mapa. Sin campaña no se apunta lo superado: está abierto. */
export const endlessOpen = ({ endless, campaign }: GameDefinition, beaten: ReadonlySet<string>, levelId: string, free = false): boolean =>
  endless !== undefined && (free || !campaign || beaten.has(levelId));

/** La dificultad elegida en cada juego. Se recuerda como el progreso. */
export class ChosenDifficulty {
  private readonly chosen = new Map<string, string>();

  constructor(private readonly open: () => ProgressStore) {}

  /** La elegida, o la de por defecto si no hay o ya no existe. */
  of(def: GameDefinition): DifficultyDef | undefined {
    return findDifficulty(def, this.chosen.get(def.id) ?? this.read(def.id)) ?? defaultDifficulty(def);
  }

  set(gameId: string, id: string): void {
    this.chosen.set(gameId, id);
    try {
      this.open().setItem(difficultyKey(gameId), id);
    } catch {
      // Queda en memoria.
    }
  }

  private read(gameId: string): string | null {
    try {
      return this.open().getItem(difficultyKey(gameId));
    } catch {
      return null;
    }
  }
}

/** Con qué nombre se guardan las estrellas de una dificultad: la de por defecto no lleva. */
export const marksKey = (def: GameDefinition, difficulty: string | undefined): string => (difficulty === defaultDifficulty(def)?.id ? '' : (difficulty ?? ''));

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
