import { expandLevels } from './autoLevels';
import type { GameDefinition, PerkDef, PerkEffect, TowerDef } from './types';

/** Las mejoras permanentes: se compran con estrellas y cambian el juego antes de cada partida. */

/** Cuántos niveles se tienen de cada una, por id. */
export type Owned = Readonly<Record<string, number>>;

/** Los niveles que se tienen de una, sin pasar de los que hay. */
export function perkLevel({ id, costs }: PerkDef, owned: Owned): number {
  const level = Object.hasOwn(owned, id) ? owned[id] : 0;
  return Number.isInteger(level) ? Math.min(costs.length, Math.max(0, level!)) : 0;
}

const costOf = ({ costs }: PerkDef, level: number): number => costs.slice(0, level).reduce((sum, cost) => sum + cost, 0);

/** Las estrellas gastadas. */
export const perksCost = ({ perks = [] }: Pick<GameDefinition, 'perks'>, owned: Owned): number =>
  perks.reduce((sum, perk) => sum + costOf(perk, perkLevel(perk, owned)), 0);

/** Lo comprado que se puede pagar, en el orden del juego: entre versiones pueden cambiar los precios. */
export function affordable({ perks = [] }: Pick<GameDefinition, 'perks'>, owned: Owned, stars: number): Owned {
  let left = stars;
  const kept: Record<string, number> = {};
  for (const perk of perks) {
    let level = perkLevel(perk, owned);
    while (costOf(perk, level) > left) level--;
    if (level === 0) continue;
    left -= costOf(perk, level);
    kept[perk.id] = level;
  }
  return kept;
}

/** El juego con las mejoras compradas. Los datos tienen que ser válidos, y no los toca. */
export function withPerks(def: GameDefinition, owned: Owned): GameDefinition {
  const active = (def.perks ?? []).map((perk) => ({ perk, level: perkLevel(perk, owned) })).filter(({ level }) => level > 0);
  if (active.length === 0) return def;
  /** Por cuánto se multiplica algo: los niveles se suman, no se acumulan unos sobre otros. */
  const factor = (effect: PerkEffect, towerId?: string): number =>
    active
      .filter(({ perk: { towers } }) => towerId === undefined || !towers || towers.includes(towerId))
      .reduce((sum, { perk, level }) => sum + (perk.each[effect] ?? 0) * level, 1);
  const money = factor('startingMoney');
  const { levels, rules, towers, spells, ...rest } = expandLevels(def);
  return {
    ...rest,
    rules: { ...rules, startingMoney: Math.round(rules.startingMoney * money) },
    towers: Object.fromEntries(Object.entries(towers).map(([id, tower]) => [id, better(tower, factor('towerDamage', id), factor('towerRange', id))])),
    ...(spells && { spells: Object.fromEntries(Object.entries(spells).map(([id, spell]) => [id, { ...spell, cooldown: spell.cooldown * factor('spellCooldown') }])) }),
    levels: levels.map((level) => (level.startingMoney === undefined ? level : { ...level, startingMoney: Math.round(level.startingMoney * money) })),
  };
}

/** Las mejoras de la partida dicen valores enteros, no lo que suman: hay que subirlos también. */
function better(tower: TowerDef, damage: number, range: number): TowerDef {
  const { upgrades } = tower;
  return {
    ...tower,
    range: tower.range * range,
    attack: { ...tower.attack, damage: tower.attack.damage * damage },
    ...(upgrades && {
      upgrades: upgrades.map((upgrade) => ({
        ...upgrade,
        ...(upgrade.range !== undefined && { range: upgrade.range * range }),
        ...(upgrade.attack && { attack: { ...upgrade.attack, ...(upgrade.attack.damage !== undefined && { damage: upgrade.attack.damage * damage }) } }),
      })),
    }),
  };
}
