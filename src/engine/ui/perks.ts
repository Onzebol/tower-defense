import { perkLevel, perksCost, type Owned } from '../core/perks';
import { PERK_EFFECTS, type GameDefinition, type PerkDef } from '../core/types';
import { isObject } from '../core/validate';
import { formatNumber } from '../core/format';
import type { Say, StringKey } from '../strings';
import { marksKey, starTotal, type Progress, type ProgressStore } from './progress';

/** Las mejoras permanentes fuera de la partida: con qué se pagan, cuáles se tienen y qué se enseña. */

const keyOf = (gameId: string): string => `tower-defense/mejoras/${gameId}`;

/** Las estrellas ganadas y las que hay, entre todas las dificultades. */
export function starsEarned(def: GameDefinition, progress: Pick<Progress, 'starsOf'>): { won: number; total: number } {
  const keys = (def.difficulties ?? [undefined]).map((difficulty) => marksKey(def, difficulty?.id));
  const totals = keys.map((key) => starTotal(def, progress.starsOf(def.id, key)));
  return { won: totals.reduce((sum, { won }) => sum + won, 0), total: totals.reduce((sum, { total }) => sum + total, 0) };
}

/**
 * Las compradas en cada juego. Se guardan tal cual: cuántas se pueden pagar se
 * mira al usarlas. Vale lo último, porque deshacer también cuenta.
 */
export class OwnedPerks {
  private readonly owned = new Map<string, Owned>();

  constructor(private readonly open: () => ProgressStore) {}

  of(gameId: string): Owned {
    return this.owned.get(gameId) ?? this.read(gameId);
  }

  set(gameId: string, owned: Owned): void {
    this.owned.set(gameId, owned);
    try {
      this.open().setItem(keyOf(gameId), JSON.stringify(owned));
    } catch {
      // Sin sitio o sin permiso: queda en memoria.
    }
  }

  private read(gameId: string): Owned {
    try {
      const saved: unknown = JSON.parse(this.open().getItem(keyOf(gameId)) ?? 'null');
      return isObject(saved) ? (saved as Owned) : {};
    } catch {
      return {};
    }
  }
}

export interface PerkRow {
  id: string;
  name: string;
  description: string | undefined;
  level: number;
  levels: number;
  /** Lo que cuesta el siguiente nivel, o `null` si no quedan. */
  cost: number | null;
  canBuy: boolean;
  /** Lo que hace con lo comprado, y lo que haría con un nivel más. */
  now: string | null;
  next: string | null;
}

const EFFECT_TEXT = { towerDamage: 'perkDamage', towerRange: 'perkRange', startingMoney: 'perkMoney', spellCooldown: 'perkCooldown' } as const satisfies Record<string, StringKey>;

function effectText({ each }: PerkDef, level: number, say: Say): string | null {
  if (level === 0) return null;
  return PERK_EFFECTS.filter((effect) => each[effect] !== undefined)
    .map((effect) => {
      const percent = each[effect]! * level * 100;
      return say(EFFECT_TEXT[effect], { value: `${percent < 0 ? '−' : '+'}${formatNumber(Math.abs(percent))} %` });
    })
    .join(', ');
}

/** `stars` son todas las ganadas; lo gastado se descuenta aquí. */
export function perkRows(def: GameDefinition, owned: Owned, stars: number, say: Say): PerkRow[] {
  const left = stars - perksCost(def, owned);
  return (def.perks ?? []).map((perk) => {
    const level = perkLevel(perk, owned);
    const cost = perk.costs[level] ?? null;
    return {
      id: perk.id,
      name: perk.name,
      description: perk.description,
      level,
      levels: perk.costs.length,
      cost,
      canBuy: cost !== null && cost <= left,
      now: effectText(perk, level, say),
      next: cost === null ? null : effectText(perk, level + 1, say),
    };
  });
}
