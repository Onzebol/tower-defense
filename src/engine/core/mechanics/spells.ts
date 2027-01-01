import { formatNumber } from '../format';
import type { Game, StatLine } from '../game';
import type { AttackDef } from '../types';
import { isObject } from '../validate';
import type { Mechanic } from './index';

/** Algo que el jugador lanza sobre una zona del mapa. No cuesta dinero: tarda en recargarse. */
export interface SpellDef {
  name: string;
  description?: string;
  /** Segundos de recarga, desde que se lanza. */
  cooldown: number;
  /** El de la zona, en casillas. */
  radius: number;
  /** Cuántas veces golpea. Por defecto, una. */
  strikes?: number;
  /** Segundos entre golpes. Por defecto, 0,5. */
  every?: number;
  /** Lo que hace cada golpe. Con `damage` a 0, solo deja sus efectos. */
  attack: AttackDef;
}

export interface Spell {
  readonly id: string;
  readonly def: SpellDef;
  cooldownLeft: number;
}

/** Uno lanzado, mientras le quedan golpes. */
export interface ActiveSpell {
  readonly spell: Spell;
  readonly x: number;
  readonly y: number;
  strikesLeft: number;
  /** Segundos hasta el siguiente golpe. */
  next: number;
}

export type SpellRefusal = 'unknown-spell' | 'no-wave' | 'recharging';

declare module '../types' {
  interface GameDefinition {
    /** Los hechizos del jugador, por id y en el orden de sus botones. */
    spells?: Record<string, SpellDef>;
  }
}

declare module '../game' {
  interface Game {
    /** Sin la mecánica encendida no está. */
    spells?: Spells;
  }
}

const ROUNDING = 1e-9;
const DEFAULT_EVERY = 0.5;

/** Los hechizos de una partida. */
export class Spells {
  readonly list: readonly Spell[];
  readonly active: ActiveSpell[] = [];

  constructor(private readonly game: Game) {
    this.list = Object.entries(game.def.spells ?? {}).map(([id, def]) => ({ id, def, cooldownLeft: 0 }));
    game.hooks.on('tick', (dt) => this.tick(dt));
  }

  /** Por qué no se puede lanzar ahora, o `null` si se puede. */
  refusal(id: string): SpellRefusal | null {
    const spell = this.find(id);
    if (!spell) return 'unknown-spell';
    if (this.game.phase !== 'wave') return 'no-wave';
    return spell.cooldownLeft > ROUNDING ? 'recharging' : null;
  }

  /** Lo lanza sobre un punto del mapa. Golpea a partir del paso siguiente: en pausa espera. */
  cast(id: string, x: number, y: number): boolean {
    const spell = this.find(id);
    if (!spell || this.refusal(id) !== null || !this.game.map.cell(Math.floor(x), Math.floor(y))) return false;
    spell.cooldownLeft = spell.def.cooldown;
    this.active.push({ spell, x, y, strikesLeft: spell.def.strikes ?? 1, next: 0 });
    return true;
  }

  /** Su ficha. Las líneas de su ataque las ponen las mismas mecánicas que en una torre. */
  describe(id: string): readonly StatLine[] {
    const spell = this.find(id);
    if (!spell) return [];
    const { say, hooks } = this.game;
    const { name, cooldown, radius, attack, strikes = 1 } = spell.def;
    const damage = formatNumber(attack.damage);
    const lines = [
      ...(attack.damage > 0 ? [{ label: say('statDamage'), value: strikes > 1 ? `${strikes} × ${damage}` : damage }] : []),
      { label: say('statArea'), value: formatNumber(radius) },
      { label: say('statCooldown'), value: say('statSeconds', { seconds: formatNumber(cooldown) }) },
    ];
    return hooks.apply('statsInfo', lines, { range: radius, cooldown, attack }, { name, cost: 0, range: radius, cooldown, attack });
  }

  private find(id: string): Spell | undefined {
    return this.list.find((spell) => spell.id === id);
  }

  private tick(dt: number): void {
    for (const spell of this.list) spell.cooldownLeft = Math.max(0, spell.cooldownLeft - dt);
    for (const active of this.active) {
      const { radius, attack, every = DEFAULT_EVERY } = active.spell.def;
      if (active.next <= ROUNDING) {
        this.game.strike(attack, active.x, active.y, radius);
        active.strikesLeft--;
        active.next += every;
      }
      active.next -= dt;
    }
    const going = this.active.filter(({ strikesLeft }) => strikesLeft > 0);
    if (going.length < this.active.length) this.active.splice(0, Infinity, ...going);
  }
}

export const spells: Mechanic = {
  id: 'spells',
  name: 'Hechizos',
  description: 'El jugador lanza ayudas sobre el mapa, que tardan en recargarse.',
  defaults: {},
  data: ['spells'],

  install(game) {
    game.spells = new Spells(game);
  },

  validate(game, check) {
    if (game.spells === undefined || !check.object(game.spells, 'spells')) return;
    for (const [id, spell] of Object.entries(game.spells)) {
      const where = `spells.${id}`;
      if (!check.object(spell, where)) continue;
      check.text(spell, 'name', where);
      check.text(spell, 'description', where, { optional: true });
      check.number(spell, 'cooldown', where, { above: 0 });
      check.number(spell, 'radius', where, { above: 0 });
      check.number(spell, 'strikes', where, { min: 1, integer: true, optional: true });
      check.number(spell, 'every', where, { above: 0, optional: true });
      const { attack } = spell;
      if (!check.object(attack, `${where}.attack`) || !isObject(attack)) continue;
      check.number(attack, 'damage', `${where}.attack`, { min: 0 });
      check.text(attack, 'projectile', `${where}.attack`, { optional: true });
      if (attack.damage === 0 && attack.effects === undefined) check.error(`${where}.attack`, 'no hace nada: le falta `damage` o `effects`.');
    }
  },
};
