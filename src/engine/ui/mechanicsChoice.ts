import { mergeSettings, type Mechanic, type MechanicSettings } from '../core/mechanics';
import type { GameDefinition } from '../core/types';

/** Las mecánicas que se cambian antes de jugar, para probar variantes sin tocar los ficheros. */

/** Lo que cambia respecto al juego. */
export interface MechanicsChange {
  on: readonly string[];
  off: readonly string[];
}

export interface MechanicsChoice extends MechanicsChange {
  /** Todas las del catálogo, con cómo van a quedar. */
  list: { id: string; name: string; description: string; on: boolean }[];
  /** Lo mismo que `on` y `off`, como lo quiere `Game`. */
  overrides: MechanicSettings;
  changed: boolean;
  /** Los ids que no existen. */
  unknown: string[];
}

type Rules = Pick<GameDefinition, 'mechanics'>;

const isOn = ({ mechanics = {} }: Rules, id: string): boolean => Object.hasOwn(mechanics, id) && mechanics[id] !== false;

/** Junta lo del juego con lo que se pide. Pedir lo que ya hace no cuenta como cambio. */
export function mechanicsChoice(game: Rules, catalog: readonly Mechanic[], { on, off }: MechanicsChange): MechanicsChoice {
  const list = catalog.map(({ id, name, description }) => ({ id, name, description, on: !off.includes(id) && (on.includes(id) || isOn(game, id)) }));
  const changes = list.filter((item) => item.on !== isOn(game, item.id));
  return {
    list,
    on: changes.filter((item) => item.on).map(({ id }) => id),
    off: changes.filter((item) => !item.on).map(({ id }) => id),
    overrides: Object.fromEntries(changes.map((item) => [item.id, item.on])),
    changed: changes.length > 0,
    unknown: [...new Set([...on, ...off])].filter((id) => !catalog.some((mechanic) => mechanic.id === id)),
  };
}

/** El cambio después de pulsar el interruptor de una. */
export function toggle(game: Rules, catalog: readonly Mechanic[], change: MechanicsChange, id: string): MechanicsChange {
  const now = mechanicsChoice(game, catalog, change).list.find((item) => item.id === id)?.on;
  const others = { on: change.on.filter((other) => other !== id), off: change.off.filter((other) => other !== id) };
  const { on, off } = mechanicsChoice(game, catalog, now ? { ...others, off: [...others.off, id] } : { ...others, on: [...others.on, id] });
  return { on, off };
}

/** Las encendidas, para pegarlas en `game.json`. */
export function mechanicsJson(game: Rules, catalog: readonly Mechanic[], change: MechanicsChange): string {
  const { overrides } = mechanicsChoice(game, catalog, change);
  const active = Object.entries(mergeSettings(game.mechanics, overrides)).filter(([, setting]) => setting !== false);
  return `"mechanics": ${JSON.stringify(Object.fromEntries(active))}`;
}

/** Si el menú enseña la lista: un juego puede ocultarla a sus jugadores, y `&libre` la recupera. */
export const showsMechanics = ({ mechanicsMenu }: Pick<GameDefinition, 'mechanicsMenu'>, free: boolean): boolean => free || mechanicsMenu !== false;
