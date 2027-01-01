import { formatNumber } from '../core/format';
import type { BuildReason, Game, StatLine, Tower, TowerAction } from '../core/game';
import type { WaveDef } from '../core/types';
import type { Say, StringKey } from '../strings';

/** Lo que enseña la interfaz de partida, sin saber cómo se pinta. */

export interface WaveEnemy {
  id: string;
  name: string;
  count: number;
  /** Es un jefe: se señala. */
  boss?: true;
}

export interface WaveButton {
  label: string;
  /** Lo que se gana por lanzarla ya, con su signo. */
  bonus: string;
  /** El botón entero, para los lectores de pantalla. */
  spoken: string;
  title: string;
  /** «sale en 10 s», o vacío si la oleada no va a salir sola. */
  countdown: string;
  /** Lo que se dice de ella, además de sus enemigos. */
  content: string;
  /** Los que trae la siguiente, sumando los grupos del mismo. */
  enemies: WaveEnemy[];
  enabled: boolean;
}

/** «Oleada 3 de 10», o sin el total si no hay última. */
const waveTitle = ({ level }: Game, wave: number, say: Say): string => (level.endless ? say('waveTitleEndless', { wave }) : say('waveTitle', { wave, total: level.waves.length }));

/** La oleada en el marcador. */
export const waveCount = ({ wave, level }: Game): string => (level.endless ? String(wave) : `${wave}/${level.waves.length}`);

export function waveButton(game: Game, say: Say): WaveButton {
  const next = game.nextWave;
  if (game.phase === 'build' && next) {
    const bonus = game.earlyBonus;
    const seconds = game.countdown === null ? '' : say('countdown', { seconds: Math.ceil(game.countdown) });
    return {
      label: say('launch'),
      bonus: bonus > 0 ? say('gain', { money: formatNumber(bonus) }) : '',
      spoken: bonus > 0 ? say('launchBonus', { bonus: formatNumber(bonus) }) : say('launch'),
      title: waveTitle(game, game.wave + 1, say),
      countdown: seconds,
      content: '',
      enemies: waveEnemies(game, next),
      enabled: true,
    };
  }
  const title = waveTitle(game, game.wave, say);
  if (game.finished) {
    const label = say(game.phase === 'won' ? 'wonShort' : 'lostShort');
    return { label, bonus: '', spoken: label, title, countdown: '', content: '', enemies: [], enabled: false };
  }
  const enemies = next ? waveEnemies(game, next) : [];
  const label = say('running');
  return { label, bonus: '', spoken: label, title, countdown: '', content: say(next ? 'next' : 'lastWave'), enemies, enabled: false };
}

function waveEnemies(game: Game, wave: WaveDef): WaveEnemy[] {
  const counts = new Map<string, number>();
  for (const { enemy, count } of wave.groups) counts.set(enemy, (counts.get(enemy) ?? 0) + count);
  const isBoss = (id: string): boolean => game.bosses?.has(id) ?? false;
  return [...counts]
    .sort(([a], [b]) => Number(isBoss(b)) - Number(isBoss(a)))
    .map(([id, count]) => ({ id, name: game.def.enemies[id]?.name ?? id, count, ...(isBoss(id) && { boss: true as const }) }));
}

/** El nombre del jefe que trae la próxima oleada, mientras se espera a que salga. */
export function bossAhead(game: Game): string | null {
  if (game.phase !== 'build' || !game.nextWave) return null;
  return waveEnemies(game, game.nextWave).find(({ boss }) => boss)?.name ?? null;
}

export interface BossBar {
  /** El de la partida: dos jefes iguales tienen cada uno el suyo. */
  id: number;
  enemyId: string;
  name: string;
  health: number;
  total: number;
}

/** Más taparían el mapa. */
const MAX_BOSS_BARS = 3;

/** Las barras de los jefes que hay en el mapa, por orden de llegada. */
export function bossBars(game: Game): BossBar[] {
  return game.enemies
    .filter(({ defId, alive }) => alive && game.bosses?.has(defId))
    .slice(0, MAX_BOSS_BARS)
    .map(({ id, defId, def, health }) => ({ id, enemyId: defId, name: def.name, health, total: def.health }));
}

/** La de su grupo, o la de la oleada. */
const strengthOf = ({ groups, strength }: WaveDef, id: string): number | undefined => groups.find(({ enemy }) => enemy === id)?.strength ?? strength;

export interface EnemyInfo extends WaveEnemy {
  lines: readonly StatLine[];
}

/** Los enemigos de la oleada que viene, cada uno con su ficha. `null` si no viene ninguna. */
export function wavePanel(game: Game, say: Say): { title: string; enemies: EnemyInfo[] } | null {
  const next = game.nextWave;
  if (!next || game.finished) return null;
  return {
    title: waveTitle(game, game.wave + 1, say),
    enemies: waveEnemies(game, next).map((enemy) => ({ ...enemy, lines: game.describeEnemy(enemy.id, strengthOf(next, enemy.id)) })),
  };
}

export interface BuildButton {
  id: string;
  name: string;
  cost: number;
  affordable: boolean;
}

export function buildBar(game: Game): BuildButton[] {
  return Object.entries(game.def.towers).map(([id, { name, cost }]) => ({
    id,
    name,
    cost,
    affordable: cost <= game.money,
  }));
}

export interface SpellButton {
  id: string;
  name: string;
  /** La clave de su dibujo en el estilo. */
  projectile: string | undefined;
  ready: boolean;
  /** Segundos que le faltan, hacia arriba. */
  seconds: number;
  /** Parte de la recarga que le falta, de 0 a 1. */
  left: number;
  /** El botón entero, para los lectores de pantalla. Sin los segundos: lo leerían sin parar. */
  spoken: string;
}

export function spellButtons({ spells }: Game, say: Say): SpellButton[] {
  return (spells?.list ?? []).map(({ id, def: { name, cooldown, attack }, cooldownLeft }) => {
    const refusal = spells!.refusal(id);
    const spoken = cooldownLeft > 0 ? say('spellRecharging', { name }) : refusal ? say('spellNoWave', { name }) : name;
    return { id, name, projectile: attack.projectile, ready: refusal === null, seconds: Math.max(0, Math.ceil(cooldownLeft - 1e-9)), left: cooldownLeft / cooldown, spoken };
  });
}

/** Lo que se enseña de un hechizo mientras se apunta. */
export function spellInfo(game: Game, id: string): { title: string; lines: readonly StatLine[] } {
  return { title: game.def.spells?.[id]?.name ?? id, lines: game.spells?.describe(id) ?? [] };
}

/** Lo que se enseña de una torre antes de comprarla. */
export function buildInfo(game: Game, towerId: string): { title: string; lines: readonly StatLine[] } {
  const def = game.def.towers[towerId]!;
  return { title: def.name, lines: game.describeStats(def) };
}

export interface PanelAction {
  id: string;
  label: string;
  detail: string;
  /** Lo que cuesta, o lo que da con su signo. */
  money: string;
  enabled: boolean;
}

export interface TowerPanel {
  title: string;
  /** Vacío si no se puede mejorar. */
  level: string;
  lines: readonly StatLine[];
  /** Ajustes: se cambian al pulsarlos y no cuestan nada. */
  choices: PanelAction[];
  actions: PanelAction[];
}

/** La ficha de una torre construida. Los botones son los que ofrezcan las mecánicas. */
export function towerPanel(game: Game, tower: Tower, say: Say): TowerPanel {
  // Las que dan dinero, al final: vender no debe quedar donde se espera mejorar.
  const all = game.towerActions(tower).sort((a, b) => Number(a.gain !== undefined) - Number(b.gain !== undefined));
  const show = ({ id, label, detail = '', cost, gain, enabled }: TowerAction): PanelAction => {
    const money = gain !== undefined ? say('gain', { money: formatNumber(gain) }) : cost !== undefined ? formatNumber(cost) : '';
    return { id, label, detail, money, enabled };
  };
  return {
    title: tower.def.name,
    level: tower.maxLevel > 0 ? say('towerLevel', { level: tower.level + 1, total: tower.maxLevel + 1 }) : '',
    lines: game.describeStats(tower.def, tower.stats),
    choices: all.filter(({ choice }) => choice).map(show),
    actions: all.filter(({ choice }) => !choice).map(show),
  };
}

/**
 * Cómo ha acabado la partida, o `null` si sigue. En el modo infinito, `record`
 * es el que había al empezarla; sin él, esta no cuenta.
 */
export function endScreen(game: Game, say: Say, record?: number): { title: string; detail: string } | null {
  if (!game.finished) return null;
  if (game.level.endless) {
    const title = say('endlessEnd', { wave: game.wave });
    if (record === undefined) return { title, detail: say('endlessTrial') };
    return { title, detail: game.wave > record ? say('endlessNewRecord') : say('endlessBest', { wave: record }) };
  }
  const total = game.level.waves.length;
  if (game.phase === 'lost') return { title: say('lost'), detail: say('lostDetail', { wave: game.wave, total }) };
  const lives = game.lives === 1 ? say('oneLife') : say('manyLives', { lives: game.lives });
  const waves = total === 1 ? say('onlyWave') : say('allWaves', { waves: total });
  return { title: say('won'), detail: say('wonDetail', { waves, lives }) };
}

const REFUSALS: Record<BuildReason, StringKey> = {
  finished: 'refusedFinished',
  'unknown-tower': 'refusedTower',
  outside: 'refusedOutside',
  path: 'refusedPath',
  terrain: 'refusedTerrain',
  occupied: 'refusedOccupied',
  money: 'refusedMoney',
};

/** El motivo de `canBuild` para el jugador. Una mecánica escribe el suyo ya como texto. */
export function refusalText(reason: string, say: Say): string {
  return Object.hasOwn(REFUSALS, reason) ? say(REFUSALS[reason as BuildReason]) : reason;
}
