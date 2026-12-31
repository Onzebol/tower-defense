import { Game, type Enemy, type Tower } from '../engine/core/game';
import type { Cell, GameDefinition, MapDef, TerrainDef } from '../engine/core/types';

/** Las partidas que enseña el visor: con las torres y los enemigos del juego, en un nivel hecho para mirarlos. */

const LEVEL = 'muestra';
/** Torres por lado, como poco, dentro del circuito. */
const MIN_SIDE = 3;

/** Hacia dónde avanza en el mapa, que en el visor es también hacia dónde va en pantalla. */
export const DIRECTIONS = {
  derecha: [1, 0],
  izquierda: [-1, 0],
  abajo: [0, 1],
  arriba: [0, -1],
} as const;
/** Las ocho direcciones a las que puede apuntar una torre. */
export const AIMS = {
  arriba: [0, -1],
  'arriba y derecha': [1, -1],
  derecha: [1, 0],
  'abajo y derecha': [1, 1],
  abajo: [0, 1],
  'abajo e izquierda': [-1, 1],
  izquierda: [-1, 0],
  'arriba e izquierda': [-1, -1],
} as const;
export type Direction = readonly [dirX: number, dirY: number];

/** El juego con un solo nivel: un circuito cuadrado, con las torres dentro y los adornos fuera. */
export function showcase(def: GameDefinition): GameDefinition {
  const side = towersPerSide(def);
  const size = side + 4;
  const last = size - 2;
  const props = [
    ...new Map(
      def.levels.flatMap(({ map }) => Object.values(map.legend ?? {})).flatMap((terrain) => (terrain.prop ? [[terrain.prop, terrain]] : [])),
    ).values(),
  ] as TerrainDef[];
  const edge = outerCells(size);
  const grid = Array.from({ length: size }, () => Array<string>(size).fill('.'));
  const legend: Record<string, TerrainDef> = {};
  props.forEach((terrain, i) => {
    // Las letras de los niveles se pueden repetir entre ellos: aquí van otras.
    const char = String.fromCodePoint(0x4e00 + i);
    legend[char] = terrain;
    const [col, row] = edge[Math.floor((i * edge.length) / props.length)]!;
    grid[row]![col] = char;
  });
  return singleLevel(def, {
    cols: size,
    rows: size,
    layout: grid.map((row) => row.join('')),
    legend,
    paths: { circuito: [[1, 1], [last, 1], [last, last], [1, last], [1, 1]] },
  });
}

/** El circuito en marcha: todas las torres disparan y los enemigos dan vueltas sin fin. */
export function startShowcase(def: GameDefinition): Game {
  const game = new Game(showcase(def), LEVEL);
  const { lives } = game;
  game.hooks.filter('damage', () => 0);
  const towers = Object.keys(def.towers);
  const side = towersPerSide(def);
  // Si no llenan la fila, van centradas.
  const inset = Math.floor((side - Math.min(side, towers.length)) / 2);
  const top = Math.floor((side - Math.ceil(towers.length / side)) / 2);
  towers.forEach((id, i) => game.build(id, 2 + inset + (i % side), 2 + top + Math.floor(i / side)));

  const enemies = Object.keys(def.enemies);
  const lap = game.map.defaultPath.length;
  enemies.forEach((id, i) => {
    game.spawn(id).traveled = (lap * i) / enemies.length;
  });
  game.hooks.on('enemyLeaked', ({ defId }) => {
    game.lives = lives;
    game.spawn(defId);
  });
  return game;
}

/** Casillas por lado de un primer plano. Sobran a los lados para que no se vea dónde acaba el camino. */
export const CLOSEUP_SIZE = 5;

/** Un enemigo que anda sin moverse del centro del mapa. */
export class Closeup {
  readonly game: Game;

  constructor(def: GameDefinition, enemyId: string, [dirX, dirY]: Direction) {
    const last = CLOSEUP_SIZE - 1;
    const middle = last / 2;
    const path: Cell[] = dirX !== 0 ? [[0, middle], [last, middle]] : [[middle, 0], [middle, last]];
    const map = { cols: CLOSEUP_SIZE, rows: CLOSEUP_SIZE, paths: { recto: path } };
    this.game = new Game(singleLevel(def, map), LEVEL);
    Object.assign(this.game.spawn(enemyId), { x: middle + 0.5, y: middle + 0.5, dirX, dirY });
  }

  /** Solo cuenta lo andado: `Game.step` lo movería de su sitio. */
  step(dt: number): void {
    for (const enemy of this.game.enemies) enemy.traveled += enemy.def.speed * dt;
    this.game.time += dt;
  }
}

/** Una torre que apunta siempre al mismo lado y dispara a su cadencia, sin proyectiles ni enemigos a la vista. */
export class TowerCloseup {
  readonly game: Game;
  private readonly tower: Tower;
  private readonly target: Enemy;

  constructor(def: GameDefinition, towerId: string, [aimX, aimY]: Direction) {
    const last = CLOSEUP_SIZE - 1;
    const middle = last / 2;
    // El camino es obligatorio: va por el borde, que no se ve.
    const map = { cols: CLOSEUP_SIZE, rows: CLOSEUP_SIZE, paths: { borde: [[0, last], [last, last]] as Cell[] } };
    this.game = new Game(singleLevel(def, map), LEVEL);
    this.tower = this.game.build(towerId, middle, middle)!;
    this.target = this.game.spawn(Object.keys(def.enemies)[0]!);
    Object.assign(this.target, { x: this.tower.x + aimX, y: this.tower.y + aimY });
    this.tower.target = this.target;
    this.game.enemies.length = 0;
  }

  /** Solo cuenta la recarga: `Game.step` buscaría otro objetivo. */
  step(dt: number): void {
    this.game.time += dt;
    this.tower.cooldownLeft -= dt;
    if (this.tower.cooldownLeft > 0) return;
    this.tower.cooldownLeft += this.tower.stats.cooldown;
    this.game.hooks.emit('towerFired', this.tower, this.target);
  }
}

function singleLevel(def: GameDefinition, map: MapDef): GameDefinition {
  const cost = Object.values(def.towers).reduce((sum, tower) => sum + tower.cost, 0);
  const { timeBetweenWaves: _, ...rules } = def.rules;
  const enemy = Object.keys(def.enemies)[0]!;
  return {
    ...def,
    rules: { ...rules, startingMoney: cost },
    levels: [{ id: LEVEL, name: 'Muestra', map, waves: [{ groups: [{ enemy, count: 1 }] }] }],
  };
}

const towersPerSide = ({ towers }: GameDefinition): number =>
  Math.max(MIN_SIDE, Math.ceil(Math.sqrt(Object.keys(towers).length)));

/** Las casillas del borde, en el sentido de las agujas del reloj. */
function outerCells(size: number): Cell[] {
  const cells: Cell[] = [];
  const last = size - 1;
  for (let i = 0; i < last; i++) cells.push([i, 0]);
  for (let i = 0; i < last; i++) cells.push([last, i]);
  for (let i = 0; i < last; i++) cells.push([last - i, last]);
  for (let i = 0; i < last; i++) cells.push([0, last - i]);
  return cells;
}
