import { bestCell, coverage, type Strategy } from '../../src/engine/core/bot';
import type { Game } from '../../src/engine/core/game';
import type { AttackDef } from '../../src/engine/core/types';

export interface SkilledOptions {
  /** Cuántas oleadas mira por delante. */
  ahead?: number;
  /** A cuántos da de media un ataque con área. */
  splash?: number;
  /** Cuánto daño por disparo vale parar del todo a un enemigo. */
  slow?: number;
  /** De 0 a 1: con qué parte del valor de la mejor compra se conforma si esa no la puede pagar. Con 1 siempre ahorra. */
  patience?: number;
}

/**
 * Juega como alguien que conoce el juego: mira qué viene en las próximas
 * oleadas y compra o mejora lo que más daño añade por moneda. El bot del motor
 * no mejora torres ni valora el frío: este dice hasta dónde se puede llegar.
 */
export function skilled(options: SkilledOptions = {}): Strategy {
  let triedWith = -1;
  return (game) => {
    if (game.money > triedWith) {
      while (spend(game, options));
      triedWith = game.money;
    }
    game.startNextWave();
  };
}

function spend(game: Game, options: SkilledOptions): boolean {
  const choices: { value: number; cost: number; run(): void }[] = [];
  for (const [id, { cost, attack, cooldown, range }] of Object.entries(game.def.towers)) {
    const cell = bestCell(game, id);
    if (!cell) continue;
    const covered = coverage(game.map, cell[0] + 0.5, cell[1] + 0.5, range);
    choices.push({ value: (power(game, id, attack, options) / cooldown) * covered, cost, run: () => game.build(id, ...cell) });
  }
  for (const tower of game.towers) {
    const next = tower.def.upgrades?.[tower.level];
    const action = game.towerActions(tower).find(({ id }) => id === 'upgrade');
    if (!next || !action) continue;
    const { attack, range, cooldown } = tower.stats;
    const worth = (hit: AttackDef, every: number, reach: number) => (power(game, tower.defId, hit, options) / every) * coverage(game.map, tower.x, tower.y, reach);
    const value = worth({ ...attack, ...next.attack }, next.cooldown ?? cooldown, next.range ?? range) - worth(attack, cooldown, range);
    choices.push({ value, cost: next.cost, run: () => action.run() });
  }
  const { patience = 1 } = options;
  const ranked = choices.filter(({ value }) => value > 0).sort((a, b) => b.value / b.cost - a.value / a.cost);
  const top = ranked[0];
  if (!top) return false;
  // Antes de la primera oleada no entra dinero: ahorrar no sirve de nada.
  const enough = game.wave === 0 ? 0 : (top.value / top.cost) * patience;
  const choice = ranked.find(({ value, cost }) => cost <= game.money && value / cost >= enough);
  if (!choice) return false;
  const { money } = game;
  choice.run();
  return game.money < money;
}

/** Lo que vale de media un disparo contra lo que viene, según la vida que trae cada enemigo. */
function power(game: Game, towerId: string, attack: AttackDef, { ahead = 1, splash = 2.5, slow = 40 }: SkilledOptions): number {
  let [health, dealt] = [0, 0];
  for (const { groups } of game.level.waves.slice(game.wave, game.wave + ahead)) {
    for (const { enemy: id, count } of groups) {
      const enemy = game.def.enemies[id]!;
      const total = count * enemy.health;
      health += total;
      if (enemy.flying && !(game.def.towers[towerId]!.targets ?? ['air']).includes('air')) continue;
      const taken = 1 - (enemy.resist?.[attack.damageType ?? ''] ?? 0);
      const slowed = (attack.effects ?? []).reduce((most, { type, speedFactor = 1 }) => (enemy.immune?.includes(type) ? most : Math.max(most, 1 - speedFactor)), 0);
      // Lo que sobra al rematar no cuenta.
      dealt += total * (Math.min(attack.damage * taken, enemy.health) + slow * slowed);
    }
  }
  return (health > 0 ? dealt / health : attack.damage) * (attack.splash ? splash : 1);
}

/** La misma estrategia, lanzando cada hechizo en cuanto puede donde más vida de enemigos coge. */
export function withSpells(strategy: Strategy): Strategy {
  let next = 0;
  return (game) => {
    strategy(game);
    if (!game.spells || game.time < next) return;
    // Mirar cuatro veces por segundo basta.
    next = game.time + 0.25;
    for (const { id, def } of game.spells.list) {
      if (game.spells.refusal(id) !== null) continue;
      const inside = (x: number, y: number) => game.enemies.filter((enemy) => Math.hypot(enemy.x - x, enemy.y - y) <= def.radius);
      const best = game.enemies
        .map(({ x, y }) => ({ x, y, worth: inside(x, y).reduce((sum, { health }) => sum + Math.min(health, 100), 0) }))
        .sort((a, b) => b.worth - a.worth)[0];
      // No lo gasta en uno suelto, salvo que sea grande.
      if (best && best.worth >= 100) game.spells.cast(id, best.x, best.y);
    }
  };
}
