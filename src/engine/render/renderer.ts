import { formatNumber } from '../core/format';
import type { Enemy, Game, Projectile, Tower } from '../core/game';
import type { Point } from '../core/map';
import type { Cell } from '../core/types';
import { borderPieces, inset, pathCells } from './border';
import { SHAPES_PACK, type LoadedArt, type PathArt, type SpriteDef, type TerrainArt } from './art';
import { enemyView, facesLeft, projectileSprite, terrainArt, towerSprite } from './look';
import { addEffect, effectsFor, fallingOver, progressOf, type Effect, type Moment } from './effects';
import { blastFrame, BODY, flightOffset, recoilAt, shotFrame, turnToward, TURN_SPEED, walkFrame } from './motion';
import { incomingMarks, type IncomingMark } from './incoming';
import { colorFor, drawOrder, healthBar, initial } from './shapes';
import { bobOffset, SpritePainter, type Fallback, type Placement } from './sprites';
import { fitView, screenDirection, slantedFloor, toScreen, type View } from './view';
import { contour, outline, terrainLayers } from './terrain';
import { nextToArrive } from './watch';

/** Camino y alrededores cuando el paquete no los define. Medidas en casillas. */
const PATH = { color: '#d9bd84', edge: '#8f7443', width: 0.72, edgeWidth: 0.07 } as const;
const OUTSIDE = '#22301f';
/** Lo que retrocede al disparar una torreta sin fotogramas de disparo, en casillas. */
const RECOIL = 0.13;
/** Las marcas de una torre mejorada, en su base. Medidas en casillas. */
const LEVEL_MARK = { color: '#ffd84a', radius: 0.08, gap: 0.21, down: 0.38 } as const;

/** Las formas de lo que no tiene nombre propio. */
const PROP: Fallback = { shape: 'triangle', color: '#3d7a3a', size: 0.78 };
const GOAL: Fallback = { shape: 'hexagon', color: '#3f6fc4', size: 1.04, label: '★' };
const PROJECTILE: Fallback = { shape: 'circle', color: '#2b2b2b', size: 0.18 };

/** Lo que se mete el relleno bajo un borde dibujado, en casillas. */
const BORDER_INSET = 0.06;
/** Anchos de la orilla de un terreno y de la línea que la remata, en casillas. */
const SHORE = { width: 0.1, edgeWidth: 0.04 } as const;

const NO_ART: LoadedArt = { pack: SHAPES_PACK, images: new Map(), problems: [] };

export interface RenderOptions {
  /** Círculo de alcance: su centro y su radio, en casillas. */
  range?: Point & { range: number };
  /** Torre que se está colocando. Sin `cell` solo se señalan las casillas libres. */
  placing?: { towerId: string; cell: Cell | null; valid: boolean };
  /** Segundos desde que acabó la partida: su tiempo ya no corre, pero los efectos tienen que terminar. */
  sinceEnd?: number;
}

/** Algo que se pinta de pie sobre el mapa, en el orden que toque. */
interface Standing extends Point {
  paint(at: Point): void;
}

/** Un efecto en marcha. Las alturas, en casillas, se guardan porque el enemigo ya puede no estar. */
type Running = Effect & {
  start: number;
  /** Lo que se eleva del suelo. */
  altitude: number;
  /** De dónde sale un texto, sobre esa altura. */
  above: number;
};
type RunningOf<Kind extends Effect['kind']> = Extract<Running, { kind: Kind }>;

/** Los textos que suben. `size` y `rise`, en casillas; `least`, en píxeles CSS, para que se lean en un móvil. */
const LABEL = {
  kill: { size: 0.34, least: 13, rise: 0.75 },
  leak: { size: 0.6, least: 20, rise: 0.7 },
} as const;
const EFFECT_COLORS = { hit: '#fff2b8', beam: '#bff1ff', kill: '#ffd84a', leak: '#ff5a4d', incoming: '#ff5a4d' } as const;
/** Medidas de un destello y de un rayo, en casillas. */
const FLASH = { radius: 0.26, rays: 6 } as const;
const BEAM_WIDTH = 0.09;
/** Las flechas que avisan de por dónde viene la siguiente oleada, en casillas, y los segundos que dura su vaivén. */
const INCOMING = { arrows: 2, gap: 0.3, reach: 0.17, half: 0.27, width: 0.15, edge: 0.08, sway: 0.1, period: 1.2 } as const;

/** Lo que se eleva un enemigo que vuela si su dibujo no dice cuánto, en casillas. */
const ALTITUDE = 0.6;
/** Radio de su sombra respecto al tamaño del dibujo: menor que la de quien pisa el suelo. */
const AIR_SHADOW = 0.25;
/** Lo que recorre un volador mientras aparece, en casillas: por arriba no hay borde que lo vaya descubriendo. */
const FADE_IN = 0.8;

/** Desde cuánto caen los proyectiles de un golpe a una zona, y hacia dónde, en casillas. */
const FALL = { height: 3, drift: 0.7 } as const;

/** Alto de una explosión respecto a su ancho en isométrica: el área es la mitad de alta, pero el fuego sube. */
const BLAST_TILT = 0.7;

/** Vuelo más corto que se pinta desde la boca de un arma, en casillas. */
const MIN_FLIGHT = 0.2;

/**
 * Pinta la partida con un paquete de arte; lo que el paquete no define sale con
 * una forma y la inicial de su nombre. Solo lee el estado del juego.
 */
export class Renderer {
  /** Cómo está colocado el mapa, o `null` hasta la primera llamada a `resize`. */
  view: View | null = null;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly painter: SpritePainter;
  /** Lo que no se mueve de su sitio en toda la partida. */
  private readonly scenery: Standing[];
  /** Terreno y caminos ya pintados. */
  private background: HTMLCanvasElement | null = null;
  /** Hacia dónde miraba cada enemigo la última vez que avanzó en horizontal. */
  private readonly lookingLeft = new WeakMap<Enemy, boolean>();
  /** Hacia dónde apunta cada torre en pantalla, y en qué momento de la partida se miró. */
  private readonly aim = new WeakMap<Tower, { angle: number; time: number }>();
  /** Cuándo disparó cada torre por última vez. */
  private readonly firedAt = new WeakMap<Tower, number>();
  private effects: Running[] = [];
  private sinceEnd = 0;
  /** Los textos ya pintados: repasar letras con borde en cada fotograma es caro. */
  private readonly labels = new Map<string, HTMLCanvasElement>();
  /** A qué altura va cada proyectil. Se guarda porque su objetivo puede morir antes. */
  private readonly heading = new WeakMap<Projectile, number>();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly game: Game,
    private readonly art: LoadedArt = NO_ART,
    private readonly createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
  ) {
    this.ctx = contextOf(canvas);
    this.painter = new SpritePainter(art, createCanvas);
    this.scenery = [...this.props(), ...this.spawns(), ...this.goals()];
    game.hooks.on('towerFired', (tower) => this.firedAt.set(tower, game.time));
    const area = game.has('areaDamage');
    game.hooks.on('impact', (hit) => this.addEffects({ type: 'impact', hit, area }, hit.target));
    game.hooks.on('enemyKilled', (enemy, _, reward) => this.addEffects({ type: 'kill', enemy, reward }, enemy));
    game.hooks.on('enemyLeaked', (enemy) => this.addEffects({ type: 'leak', enemy }, enemy));
  }

  /** Miniatura de una torre para su botón, o `null` si el paquete no la dibuja. */
  towerIcon(id: string, size: number): HTMLCanvasElement | null {
    const sprite = towerSprite(this.art.pack, id);
    if (!this.painter.usable(sprite)) return null;
    const over = sprite.over ?? this.art.pack.towers?.[id]?.turret;
    return this.painter.icon(over ? { ...sprite, over } : sprite, this.towerFallback(id), size);
  }

  /** Miniatura de un enemigo, de perfil, o `null` si el paquete no lo dibuja. */
  enemyIcon(id: string, size: number): HTMLCanvasElement | null {
    const sprite = this.art.pack.enemies?.[id];
    return this.painter.usable(sprite) ? this.painter.icon(sprite, { shape: 'circle', color: colorFor(id), size: 0.6 }, size) : null;
  }

  /** El dibujo de un proyectil, para el botón de un hechizo, o `null` si el paquete no lo tiene. */
  projectileIcon(id: string | undefined, size: number): HTMLCanvasElement | null {
    const sprite = projectileSprite(this.art.pack, id);
    return this.painter.usable(sprite) ? this.painter.icon(sprite, PROJECTILE, size) : null;
  }

  /** Lo que sobresale por arriba de su casilla la torre más alta del paquete, en casillas. */
  get headroom(): number {
    const above = Object.keys(this.game.def.towers).flatMap((id) => {
      const art = this.art.pack.towers?.[id];
      return [art, ...(art?.levels ?? []), art?.turret].map((sprite) => this.painter.heightAbove(sprite, this.towerFallback(id), 1));
    });
    return Math.max(0, ...above.map((height) => height - 0.5));
  }

  /** Adapta el lienzo a su hueco, en píxeles CSS, con `headroom` casillas libres encima del mapa. */
  resize(width: number, height: number, density = 1, headroom = 0): void {
    const { cols, rows, frame } = this.game.map;
    const view = fitView({ width, height, cols, rows, density, headroom, frame });
    const same = this.view?.width === view.width && this.view.height === view.height;
    this.view = view;
    // Cambiar el tamaño de un lienzo lo borra: si es el mismo, no se toca.
    if (same) return;
    this.canvas.width = view.width;
    this.canvas.height = view.height;
    this.background = null;
    this.painter.clear();
    this.labels.clear();
  }

  render({ range, placing, sinceEnd = 0 }: RenderOptions = {}): void {
    this.sinceEnd = sinceEnd;
    const { ctx, game, view } = this;
    if (!view || view.width === 0 || view.height === 0) return;
    this.background ??= this.paintBackground(view);
    ctx.drawImage(this.background, 0, 0);
    if (placing) onFloor(ctx, view, (floor) => this.paintCells(placing.cell, placing.valid, floor));
    for (const { x, y, spell } of game.spells?.active ?? []) this.paintRange({ x, y, range: spell.def.radius }, view);

    const standing: Standing[] = [...this.scenery];
    for (const tower of game.towers) {
      const fired = this.firedAt.get(tower);
      const shot = { since: fired === undefined ? undefined : this.now - fired, cooldown: tower.stats.cooldown };
      standing.push({ x: tower.x, y: tower.y, paint: (at) => this.paintTower(at, tower.defId, this.aimOf(tower, view), shot, tower.level) });
    }
    const airborne: Standing[] = [];
    for (const enemy of game.enemies) {
      const { x, y } = enemy;
      const flies = enemy.layer === 'air';
      const paint = flies ? (at: Point) => this.paintAirShadow(at, enemy) : (at: Point) => this.paintEnemy(at, enemy, view);
      standing.push({ x, y, paint: (at) => this.paintInside(at, view, () => paint(at)) });
      if (flies) airborne.push({ x, y, paint: (at) => this.paintAirborne(at, enemy, view) });
    }
    // Los que vuelan, por encima de todo lo que está en el suelo.
    for (const layer of [standing, airborne]) {
      for (const item of drawOrder(layer, view)) item.paint(toScreen(view, item.x, item.y));
    }

    // Al acabar, los que van por el aire se quedarían colgados.
    if (!game.finished) for (const projectile of game.projectiles) this.paintProjectile(projectile, view);
    this.effects = this.effects.filter(({ kind, start }) => progressOf(kind, start, this.now) !== null);
    for (const effect of this.effects) {
      if (effect.kind === 'blast') this.paintBlast(effect, view);
      else if (effect.kind === 'strike') this.paintStrike(effect, view);
      else if (effect.kind === 'beam') this.paintBeam(effect, view);
      else if (effect.kind === 'hit') this.paintHit(effect, view);
    }
    // Encima de todo, para que ningún vecino las tape.
    for (const enemy of game.enemies) this.paintHealth(enemy, view);
    for (const effect of this.effects) if (effect.kind === 'kill' || effect.kind === 'leak') this.paintLabel(effect, view);
    if (this.art.pack.effects?.incoming !== false) for (const mark of incomingMarks(game)) this.paintIncoming(mark, view);
    if (range) this.paintRange(range, view);
    if (placing?.cell && placing.valid) this.paintPreview(placing.towerId, placing.cell, view);
  }

  private paintCells(chosen: Cell | null, valid: boolean, view: View): void {
    const { map } = this.game;
    const inset = view.cell * 0.08;
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        if (!map.cell(col, row)?.buildable || this.game.towerAt(col, row)) continue;
        const { x, y } = toScreen(view, col, row);
        this.ctx.fillRect(x + inset, y + inset, view.cell - inset * 2, view.cell - inset * 2);
      }
    }
    if (!chosen) return;
    const { x, y } = toScreen(view, ...chosen);
    this.ctx.fillStyle = valid ? 'rgba(255, 255, 255, 0.4)' : 'rgba(225, 50, 40, 0.55)';
    this.ctx.fillRect(x, y, view.cell, view.cell);
  }

  private paintPreview(towerId: string, [col, row]: Cell, view: View): void {
    const def = this.game.def.towers[towerId];
    if (!def) return;
    const center = { x: col + 0.5, y: row + 0.5 };
    this.paintRange({ ...center, range: def.range }, view);
    this.ctx.globalAlpha = 0.75;
    this.paintTower(toScreen(view, center.x, center.y), towerId);
    this.ctx.globalAlpha = 1;
  }

  private props(): Standing[] {
    const { map } = this.game;
    const props: Standing[] = [];
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        const prop = map.cell(col, row)?.prop;
        if (prop === undefined) continue;
        const sprite = this.art.pack.props?.[prop];
        props.push({ x: col + 0.5, y: row + 0.5, paint: (at) => this.paintSprite(sprite, PROP, at) });
      }
    }
    return props;
  }

  /** Una por meta: varios caminos pueden acabar en la misma. */
  private goals(): Standing[] {
    const goals = new Map<string, Standing>();
    for (const { points } of this.game.map.paths.values()) {
      const { x, y } = points[points.length - 1]!;
      goals.set(`${x},${y}`, { x, y, paint: (at) => this.paintSprite(this.art.pack.goal, GOAL, at) });
    }
    return [...goals.values()];
  }

  /** Las entradas solo se ven si el paquete las dibuja. Las de fuera se pintan en el borde. */
  private spawns(): Standing[] {
    const sprite = this.art.pack.spawn;
    if (!this.painter.usable(sprite)) return [];
    const { map } = this.game;
    const spawns = new Map<string, Standing>();
    for (const { points } of map.paths.values()) {
      const x = Math.min(Math.max(points[0]!.x, 0.5), map.cols - 0.5);
      const y = Math.min(Math.max(points[0]!.y, 0.5), map.rows - 0.5);
      spawns.set(`${x},${y}`, { x, y, paint: (at) => this.paintSprite(sprite, GOAL, at) });
    }
    return [...spawns.values()];
  }

  private paintBackground(view: View): HTMLCanvasElement {
    const { pack } = this.art;
    const canvas = this.createCanvas();
    canvas.width = view.width;
    canvas.height = view.height;
    const ctx = contextOf(canvas);
    ctx.fillStyle = pack.background ?? OUTSIDE;
    ctx.fillRect(0, 0, view.width, view.height);
    onFloor(ctx, view, (floor) => this.paintGround(ctx, floor, view.frame !== null));
    return canvas;
  }

  /** Terreno y caminos. `tilted`: van a salir inclinados, y cada casilla pisa un poco a la siguiente para no dejar rendijas. */
  private paintGround(ctx: CanvasRenderingContext2D, view: View, tilted: boolean): void {
    const { map } = this.game;
    const { pack } = this.art;
    const bleed = tilted ? 1 : 0;
    // Las medias casillas de los bordes asoman una más allá de la cuadrícula.
    const edge = tilted ? 1 : 0;
    const { base, layers } = terrainLayers(map);
    const art = terrainArt(pack, base);
    const span = art.span ?? 1;
    const image = this.painter.raster(art, view.cell * span, view.cell * span);
    for (let row = -edge; row < map.rows + edge; row++) {
      for (let col = -edge; col < map.cols + edge; col++) {
        const { x, y } = toScreen(view, col, row);
        if (image) {
          // Los trozos van por su sitio en pantalla, también con el mapa traspuesto.
          const piece = image.width / span;
          const across = Math.round((x - view.originX) / view.cell);
          const down = Math.round((y - view.originY) / view.cell);
          ctx.drawImage(image, wrap(across, span) * piece, wrap(down, span) * piece, piece, piece, x, y, view.cell + bleed, view.cell + bleed);
          continue;
        }
        ctx.fillStyle = art.colors?.[Math.abs(col + row) % 2] ?? art.color ?? colorFor(base);
        ctx.fillRect(x, y, view.cell + bleed, view.cell + bleed);
      }
    }

    // Un camino o una mancha pueden seguir por fuera: se recortan al borde del mapa.
    if (!tilted) clipToMap(ctx, view);
    for (const { terrain, cells } of layers) this.paintPatch(ctx, view, terrainArt(pack, terrain), colorFor(terrain), cells);
    if (pack.path?.border && this.painter.usable(pack.path.border)) {
      this.paintPatch(ctx, view, pack.path, PATH.color, pathCells(map));
      return;
    }

    ctx.beginPath();
    for (const { points } of map.paths.values()) {
      points.forEach((point, i) => {
        const { x, y } = toScreen(view, point.x, point.y);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
    }
    // Todos los bordes antes que los rellenos: donde dos caminos se juntan no
    // queda una raya por medio.
    const width = pack.path?.width ?? PATH.width;
    const corners = pack.path?.corners ?? 'round';
    ctx.lineJoin = corners === 'square' ? 'miter' : corners;
    ctx.lineCap = corners === 'round' ? 'round' : 'square';
    ctx.lineWidth = (width + (pack.path?.edgeWidth ?? PATH.edgeWidth) * 2) * view.cell;
    ctx.strokeStyle = pack.path?.edge ?? PATH.edge;
    ctx.stroke();
    ctx.lineWidth = width * view.cell;
    ctx.strokeStyle = this.texture(ctx, view, pack.path) ?? pack.path?.color ?? PATH.color;
    ctx.stroke();
  }

  /** Una mancha de terreno sobre el de debajo, con su orilla. */
  private paintPatch(ctx: CanvasRenderingContext2D, view: View, art: TerrainArt, reserve: string, cells: Cell[]): void {
    const border = art.border && this.painter.raster(art.border, view.cell * 3, view.cell * 3);
    const { shoreWidth = SHORE.width, edgeWidth = SHORE.edgeWidth } = art;
    const corners = border ? 'round' : (art.corners ?? 'square');
    const shore = art.shore === undefined ? 0 : shoreWidth;
    ctx.beginPath();
    for (const loop of outline(cells)) {
      const steps = contour(border ? inset(loop, BORDER_INSET) : loop, corners).map(({ to, control }) => ({ to: toScreen(view, to.x, to.y), control: control && toScreen(view, control.x, control.y) }));
      const start = steps.at(-1)!.to;
      ctx.moveTo(start.x, start.y);
      for (const { to, control } of steps) {
        if (control) ctx.quadraticCurveTo(control.x, control.y, to.x, to.y);
        else ctx.lineTo(to.x, to.y);
      }
      ctx.closePath();
    }
    ctx.lineJoin = corners === 'square' || corners === 'bevel' ? 'miter' : 'round';
    // Las líneas van centradas en el contorno; el relleno tapa su mitad de dentro.
    if (art.edge !== undefined && !border) {
      ctx.lineWidth = (shore + edgeWidth) * 2 * view.cell;
      ctx.strokeStyle = art.edge;
      ctx.stroke();
    }
    if (art.shore !== undefined && !border) {
      ctx.lineWidth = shore * 2 * view.cell;
      ctx.strokeStyle = art.shore;
      ctx.stroke();
    }
    ctx.fillStyle = this.texture(ctx, view, art) ?? art.color ?? art.colors?.[0] ?? reserve;
    ctx.fill();
    if (!border) return;

    // Las piezas se eligen por cómo queda el mapa en pantalla, también traspuesto.
    const half = Math.floor(view.cell / 2);
    /** Dónde empieza una mitad de casilla, contando desde `start`. */
    const at = (index: number): number => Math.floor(index / 2) * view.cell + (index % 2 === 0 ? 0 : half);
    const size = (index: number): number => (index % 2 === 0 ? half : view.cell - half);
    const onScreen = cells.map(([col, row]): Cell => (view.transposed ? [row, col] : [col, row]));
    for (const { to: [x, y], from: [fromX, fromY] } of borderPieces(onScreen)) {
      ctx.drawImage(border, at(fromX), at(fromY), size(fromX), size(fromY), view.originX + at(x), view.originY + at(y), size(x), size(y));
    }
  }

  /** La textura de un terreno o del camino, encajada en las casillas. */
  private texture(ctx: CanvasRenderingContext2D, view: View, art: TerrainArt | PathArt | undefined): CanvasPattern | null {
    const size = view.cell * (art?.span ?? 1);
    const image = art && this.painter.raster(art, size, size);
    const pattern = image ? ctx.createPattern(image, 'repeat') : null;
    pattern?.setTransform(new DOMMatrix().translate(view.originX, view.originY));
    return pattern;
  }

  private paintSprite(sprite: SpriteDef | undefined, fallback: Fallback, at: Point, turn: Omit<Placement, 'x' | 'y' | 'cell'> = {}): void {
    const { ctx, cell } = this;
    if (sprite?.shadow && this.painter.usable(sprite)) {
      this.painter.drawShadow(ctx, at.x, at.y, (sprite.size ?? 1) * 0.34 * cell);
    }
    this.painter.draw(ctx, sprite, fallback, { x: at.x, y: at.y, cell, ...turn });
  }

  private paintTower(at: Point, id: string, angle?: number, shot: { since?: number | undefined; cooldown: number } = { cooldown: 0 }, level = 0): void {
    this.paintTowerBody(at, id, level, angle, shot);
    // Con dibujo propio, el nivel ya se ve.
    if (this.painter.usable(this.art.pack.towers?.[id]?.levels?.[level])) return;
    const { color, radius, gap, down } = LEVEL_MARK;
    for (let i = 0; i < level; i++) {
      const x = at.x + (i - (level - 1) / 2) * gap * this.cell;
      this.circle({ x, y: at.y + down * this.cell }, radius * this.cell);
      this.ctx.fillStyle = this.art.pack.ui?.colors?.highlight ?? color;
      this.ctx.fill();
      this.ctx.lineWidth = Math.max(1, this.cell * 0.03);
      this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      this.ctx.stroke();
    }
  }

  private paintTowerBody(at: Point, id: string, level: number, angle: number | undefined, shot: { since?: number | undefined; cooldown: number }): void {
    const recoil = recoilAt(shot.since);
    const { pack } = this.art;
    const turn = angle === undefined ? {} : { angle };
    const turret = pack.towers?.[id]?.turret;
    if (!this.painter.usable(turret)) {
      this.paintSprite(towerSprite(pack, id, level), this.towerFallback(id), at, { ...turn, recoil });
      return;
    }
    this.paintSprite(towerSprite(pack, id, level), this.towerFallback(id), at, turn);
    if (turret.shot) {
      this.paintSprite(turret, this.towerFallback(id), at, { ...turn, step: shotFrame(turret, shot.since, shot.cooldown) });
      return;
    }
    // Solo retrocede la pieza que dispara, en contra de donde apunta.
    const kick = angle === undefined ? 0 : recoil * RECOIL * this.cell;
    const back = { x: at.x - Math.cos(angle ?? 0) * kick, y: at.y - Math.sin(angle ?? 0) * kick };
    this.paintSprite(turret, this.towerFallback(id), back, turn);
  }

  /** Recorta por los lados y por abajo a quien está junto al borde: el que entra no se ve hasta que pisa el mapa. */
  private paintInside(at: Point, { area, cell }: View, paint: () => void): void {
    const near = at.x < area.x + cell || at.x > area.x + area.width - cell || at.y < area.y || at.y > area.y + area.height - cell / 2;
    if (!near) return paint();
    this.ctx.save();
    this.ctx.beginPath();
    // Por arriba, a los de dentro no: la cabeza asoma por encima de la primera fila.
    const top = at.y < area.y ? area.y : 0;
    this.ctx.rect(area.x, top, area.width, area.y + area.height - top);
    this.ctx.clip();
    paint();
    this.ctx.restore();
  }

  private paintEnemy({ x, y }: Point, enemy: Enemy, view: View): void {
    const direction = screenDirection(view, enemy.dirX, enemy.dirY);
    const sprite = this.enemySprite(enemy, direction);
    const left = facesLeft(direction.x, this.lookingLeft.get(enemy) ?? false);
    this.lookingLeft.set(enemy, left);
    const lift = sprite ? bobOffset(sprite, enemy.traveled) * view.cell : 0;
    const angle = Math.atan2(direction.y, direction.x);
    this.paintSprite(sprite, enemyFallback(enemy), { x, y: y + lift }, { left, angle, step: walkFrame(sprite ?? {}, enemy.traveled), tint: this.tintOf(enemy) });
  }

  /** Lo que se eleva del suelo, en casillas. */
  private altitudeOf({ layer, defId }: Enemy): number {
    return layer === 'air' ? (this.art.pack.enemies?.[defId]?.altitude ?? ALTITUDE) : 0;
  }

  private paintAirShadow({ x, y }: Point, enemy: Enemy): void {
    const sprite = this.art.pack.enemies?.[enemy.defId];
    const size = (this.painter.usable(sprite) ? sprite.size : enemyFallback(enemy).size) ?? 1;
    this.painter.drawShadow(this.ctx, x, y, size * AIR_SHADOW * this.cell);
  }

  private paintAirborne({ x, y }: Point, enemy: Enemy, view: View): void {
    this.ctx.save();
    this.ctx.globalAlpha = Math.min(1, enemy.traveled / FADE_IN);
    this.paintEnemy({ x, y: y - this.altitudeOf(enemy) * view.cell }, enemy, view);
    this.ctx.restore();
  }

  /** El color de su último efecto, si lleva alguno. */
  private tintOf({ statuses }: Enemy): string | undefined {
    const type = statuses?.at(-1)?.effect.type;
    if (type === undefined) return undefined;
    const { statuses: colors = {} } = this.art.pack;
    return colors[type] ?? colors['*'] ?? colorFor(type);
  }

  /** El dibujo de su dirección, o el de perfil si el paquete no lo tiene. */
  private enemySprite({ defId }: Enemy, direction: Point): SpriteDef | undefined {
    const art = this.art.pack.enemies?.[defId];
    const facing = enemyView(direction);
    const own = facing === 'side' ? undefined : art?.[facing];
    return this.painter.usable(own) ? own : art;
  }

  private paintProjectile(projectile: Projectile, view: View): void {
    const { tower, targetX, targetY, attack } = projectile;
    const end = this.flightPoint(projectile, targetX, targetY, view);
    const start = this.flightPoint(projectile, tower.x, tower.y, view);
    const aim = screenDirection(view, targetX - tower.x, targetY - tower.y);
    // Con el enemigo pegado por arriba, la boca del arma queda a su altura o más
    // allá: no hay vuelo que pintar, y el proyectil va directo al impacto.
    const along = ((end.x - start.x) * aim.x + (end.y - start.y) * aim.y) / (Math.hypot(aim.x, aim.y) || 1);
    const flies = along >= MIN_FLIGHT * view.cell || !this.art.pack.towers?.[tower.defId]?.muzzle;
    const at = flies ? this.flightPoint(projectile, projectile.x, projectile.y, view) : end;
    const direction = flies ? { x: end.x - at.x, y: end.y - at.y } : aim;
    const sprite = projectileSprite(this.art.pack, attack.projectile);
    this.paintSprite(sprite, PROJECTILE, at, {
      angle: Math.atan2(direction.y, direction.x),
      left: direction.x < 0,
    });
  }

  private addEffects(moment: Moment, enemy: Enemy | null): void {
    const { pack } = this.art;
    const altitude = enemy ? this.altitudeOf(enemy) : 0;
    for (const effect of effectsFor(moment)) {
      if (effect.kind !== 'blast' && effect.kind !== 'strike' && pack.effects?.[effect.kind] === false) continue;
      const above =
        effect.kind === 'leak'
          ? this.painter.heightAbove(pack.goal, GOAL, 1) / 2
          : enemy
            ? this.painter.heightAbove(pack.enemies?.[enemy.defId], enemyFallback(enemy), 1)
            : 0;
      addEffect<Running>(this.effects, { ...effect, start: this.game.time, altitude: effect.kind === 'leak' ? 0 : altitude, above });
    }
  }

  private effectColor(kind: keyof typeof EFFECT_COLORS): string {
    const { effects, ui } = this.art.pack;
    const theme = kind === 'kill' ? ui?.colors?.highlight : kind === 'leak' || kind === 'incoming' ? ui?.colors?.danger : undefined;
    return effects?.[kind] || (theme ?? EFFECT_COLORS[kind]);
  }

  /** Flechas hacia dentro del mapa, que se mueven con el tiempo de la partida: en pausa se quedan quietas. */
  private paintIncoming({ x, y, dirX, dirY }: IncomingMark, view: View): void {
    const { ctx, cell } = this;
    const { arrows, gap, reach, half, width, edge, sway, period } = INCOMING;
    const at = toScreen(view, x, y);
    const direction = screenDirection(view, dirX, dirY);
    const shift = Math.sin((this.game.time / period) * Math.PI * 2) * sway;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(Math.atan2(direction.y, direction.x));
    ctx.beginPath();
    for (let i = 0; i < arrows; i++) {
      const tip = ((i - (arrows - 1) / 2) * gap + reach / 2 + shift) * cell;
      ctx.moveTo(tip - reach * cell, -half * cell);
      ctx.lineTo(tip, 0);
      ctx.lineTo(tip - reach * cell, half * cell);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = (width + edge) * cell;
    ctx.strokeStyle = 'rgba(20, 16, 10, 0.85)';
    ctx.stroke();
    ctx.lineWidth = width * cell;
    ctx.strokeStyle = this.effectColor('incoming');
    ctx.stroke();
    ctx.restore();
  }

  /** Un destello en el cuerpo del enemigo, donde llega el proyectil. */
  private paintHit({ x, y, altitude, projectile, start, kind }: RunningOf<'hit'>, view: View): void {
    const { ctx, cell } = this;
    const progress = progressOf(kind, start, this.now) ?? 1;
    const own = projectileSprite(this.art.pack, projectile)?.hit;
    const at = toScreen(view, x, y);
    ctx.save();
    ctx.translate(at.x, at.y - (altitude + BODY) * cell);
    ctx.globalAlpha = 1 - progress ** 2;
    if (typeof own === 'object' && this.painter.usable(own)) {
      this.painter.draw(ctx, own, PROJECTILE, { x: 0, y: 0, cell, step: Math.floor(progress * (own.frames ?? 1)) });
    } else {
      const reach = FLASH.radius * cell * (0.5 + 0.5 * progress);
      ctx.beginPath();
      for (let i = 0; i < FLASH.rays; i++) {
        const angle = (i / FLASH.rays) * Math.PI * 2 + 0.4;
        ctx.moveTo(Math.cos(angle) * reach * (0.35 + 0.4 * progress), Math.sin(angle) * reach * (0.35 + 0.4 * progress));
        ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5 * view.density, cell * 0.06);
      ctx.strokeStyle = typeof own === 'string' ? own : this.effectColor('hit');
      ctx.stroke();
      this.circle({ x: 0, y: 0 }, reach * 0.45 * (1 - progress));
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    ctx.restore();
  }

  private paintBeam({ x, y, altitude, tower, start, kind }: RunningOf<'beam'>, view: View): void {
    const { ctx, cell } = this;
    const aim = screenDirection(view, x - tower.x, y - tower.y);
    const length = Math.hypot(aim.x, aim.y) || 1;
    const muzzle = this.art.pack.towers?.[tower.defId]?.muzzle;
    const offset = muzzle ? flightOffset(muzzle, { x: aim.x / length, y: aim.y / length }, 0) : { x: 0, y: 0 };
    const from = toScreen(view, tower.x, tower.y);
    const to = toScreen(view, x, y);
    ctx.save();
    ctx.globalAlpha = 1 - (progressOf(kind, start, this.now) ?? 1);
    ctx.beginPath();
    ctx.moveTo(from.x + offset.x * cell, from.y + offset.y * cell);
    ctx.lineTo(to.x, to.y - (altitude + BODY) * cell);
    ctx.lineCap = 'round';
    ctx.lineWidth = BEAM_WIDTH * cell;
    ctx.strokeStyle = this.effectColor('beam');
    ctx.stroke();
    ctx.lineWidth = (BEAM_WIDTH / 3) * cell;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  /** Lo que se cobra o las vidas que se pierden: sube y al final se desvanece, sin salirse del lienzo. */
  private paintLabel({ x, y, kind, amount, start, altitude, above }: RunningOf<'kill' | 'leak'>, view: View): void {
    const { ctx, cell } = this;
    const { size, least, rise } = LABEL[kind];
    const progress = progressOf(kind, start, this.now) ?? 1;
    const label = this.label(kind, amount, Math.round(Math.max(size * cell, least * view.density)));
    const at = toScreen(view, x, y);
    const left = Math.min(Math.max(at.x - label.width / 2, 0), view.width - label.width);
    const top = Math.min(Math.max(at.y - (altitude + above + rise * (1 - (1 - progress) ** 2)) * cell - label.height, 0), view.height - label.height);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - progress) * 2.5);
    ctx.drawImage(label, Math.round(left), Math.round(top));
    ctx.restore();
  }

  private label(kind: 'kill' | 'leak', amount: number, size: number): HTMLCanvasElement {
    const { say } = this.game;
    const { ui } = this.art.pack;
    const text = kind === 'kill' ? say('gain', { money: formatNumber(amount) }) : say('livesLost', { lives: formatNumber(amount) });
    const key = `${kind} ${text} ${size}`;
    const done = this.labels.get(key);
    if (done) return done;
    const canvas = this.createCanvas();
    const icon = kind === 'leak' && ui?.icons?.lives ? this.painter.raster(ui.icons.lives, size, size) : undefined;
    const shown = kind === 'leak' && !icon ? `${text} ♥` : text;
    // Las cifras y sus signos ocupan poco más de media letra.
    const width = Math.ceil([...shown].length * size * 0.62);
    const margin = Math.ceil(size * 0.2);
    canvas.width = width + margin * 2 + (icon ? size : 0);
    canvas.height = size + margin * 2;
    const ctx = contextOf(canvas);
    ctx.font = `800 ${size}px ${ui?.font ?? 'system-ui, sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.24;
    ctx.strokeStyle = 'rgba(20, 16, 10, 0.85)';
    ctx.strokeText(shown, margin + width / 2, canvas.height / 2);
    ctx.fillStyle = this.effectColor(kind);
    ctx.fillText(shown, margin + width / 2, canvas.height / 2);
    if (icon) ctx.drawImage(icon, margin + width, margin, size, size);
    this.labels.set(key, canvas);
    return canvas;
  }

  /** Con `falls`, una lluvia de proyectiles; si no, la misma explosión que un disparo con área. */
  private paintStrike(effect: RunningOf<'strike'>, view: View): void {
    const { kind, x, y, radius, start, projectile } = effect;
    const sprite = projectileSprite(this.art.pack, projectile);
    const { falls } = sprite ?? {};
    if (!falls) {
      this.paintBlast({ ...effect, kind: 'blast' }, view);
      return;
    }
    const angle = Math.atan2(FALL.height, FALL.drift);
    for (const fall of fallingOver(falls, progressOf(kind, start, this.now) ?? 1, start * 5)) {
      const at = toScreen(view, x + fall.x * radius, y + fall.y * radius);
      this.ctx.save();
      this.ctx.globalAlpha = fall.alpha;
      this.paintSprite(sprite, PROJECTILE, { x: at.x - fall.height * FALL.drift * view.cell, y: at.y - fall.height * FALL.height * view.cell }, { angle, left: false });
      this.ctx.restore();
    }
  }

  /** Ocupa justo el área a la que daña. */
  private paintBlast({ kind, x, y, altitude, radius, start, projectile }: RunningOf<'blast'>, view: View): void {
    const since = this.now - start;
    const sprite = projectileSprite(this.art.pack, projectile)?.blast;
    const step = blastFrame(sprite ?? {}, since);
    if (step === null) return;
    if (this.painter.usable(sprite)) {
      const at = toScreen(view, x, y);
      this.ctx.save();
      this.ctx.translate(at.x, at.y - altitude * view.cell);
      if (view.frame) this.ctx.scale(1, BLAST_TILT);
      this.painter.draw(this.ctx, sprite, PROJECTILE, { x: 0, y: 0, cell: radius * 2 * view.cell, step });
      this.ctx.restore();
      return;
    }
    const progress = progressOf(kind, start, this.now) ?? 1;
    onFloor(this.ctx, view, (floor) => {
      const at = toScreen(floor, x, y);
      this.circle({ x: at.x, y: at.y - altitude * floor.cell }, radius * floor.cell * (0.3 + 0.7 * progress));
      this.ctx.lineWidth = floor.cell * 0.12 * (1 - progress);
      this.ctx.strokeStyle = 'rgba(255, 170, 60, 0.9)';
      this.ctx.stroke();
    });
  }

  /** Dónde se ve un proyectil que está en `x`, `y`: baja desde la boca del arma, si el paquete dice dónde está. */
  private flightPoint(projectile: Projectile, x: number, y: number, view: View): Point {
    const { tower, target, targetX, targetY } = projectile;
    if (target) this.heading.set(projectile, this.altitudeOf(target));
    const total = Math.hypot(targetX - tower.x, targetY - tower.y);
    const progress = total === 0 ? 1 : 1 - Math.hypot(targetX - x, targetY - y) / total;
    const ground = toScreen(view, x, y);
    ground.y -= (this.heading.get(projectile) ?? 0) * progress * view.cell;
    const muzzle = this.art.pack.towers?.[tower.defId]?.muzzle;
    if (!muzzle) return ground;
    const aim = screenDirection(view, targetX - tower.x, targetY - tower.y);
    const length = Math.hypot(aim.x, aim.y) || 1;
    const direction = { x: aim.x / length, y: aim.y / length };
    const offset = flightOffset(muzzle, direction, progress);
    return { x: ground.x + offset.x * view.cell, y: ground.y + offset.y * view.cell };
  }

  /** Hacia dónde apunta una torre en pantalla: a su objetivo, al enemigo que viene o, si no hay, donde miraba. */
  private aimOf(tower: Tower, view: View): number | undefined {
    const target = tower.target ?? this.incoming(tower);
    const { time } = this.game;
    const last = this.aim.get(tower);
    if (target) {
      const direction = screenDirection(view, target.x - tower.x, target.y - tower.y);
      const wanted = Math.atan2(direction.y, direction.x);
      const angle = last ? turnToward(last.angle, wanted, (time - last.time) * TURN_SPEED) : wanted;
      this.aim.set(tower, { angle, time });
    } else if (last) {
      // El tiempo sin objetivo no cuenta como tiempo de giro.
      last.time = time;
    }
    return this.aim.get(tower)?.angle;
  }

  /** El próximo enemigo que le va a llegar a tiro. */
  private incoming(tower: Tower): Enemy | null {
    const { enemies, hooks } = this.game;
    const targets = enemies.filter((enemy) => enemy.alive && hooks.apply('canTarget', true, tower, enemy));
    return nextToArrive(targets, { x: tower.x, y: tower.y, range: tower.stats.range });
  }

  private towerFallback(id: string): Fallback {
    return { shape: 'square', color: colorFor(id), size: 0.76, label: initial(this.game.def.towers[id]?.name ?? '') };
  }

  private paintHealth(enemy: Enemy, view: View): void {
    const bar = healthBar(enemy);
    if (!bar) return;
    const { x, y } = toScreen(view, enemy.x, enemy.y);
    const width = 0.66 * view.cell;
    const height = Math.max(3, 0.08 * view.cell);
    const left = x - width / 2;
    // Siempre la altura de perfil: la barra no salta al doblar una esquina.
    const sprite = this.art.pack.enemies?.[enemy.defId];
    const top = y - this.altitudeOf(enemy) * view.cell - this.painter.heightAbove(sprite, enemyFallback(enemy), view.cell) - height * 2;
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    this.ctx.fillRect(left - 1, top - 1, width + 2, height + 2);
    this.ctx.fillStyle = bar.color;
    this.ctx.fillRect(left, top, width * bar.fraction, height);
  }

  private paintRange(range: Point & { range: number }, view: View): void {
    onFloor(this.ctx, view, (floor) => this.paintCircle(range, floor));
  }

  private paintCircle({ x, y, range }: Point & { range: number }, view: View): void {
    const { ctx } = this;
    ctx.save();
    if (!this.view!.frame) clipToMap(ctx, view);
    this.circle(toScreen(view, x, y), range * view.cell);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.setLineDash([view.cell * 0.16, view.cell * 0.12]);
    ctx.lineWidth = Math.max(1.5, view.cell * 0.035);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();
    ctx.restore();
  }

  /** El tiempo de los efectos: el de la partida, que al acabar sigue un poco. */
  private get now(): number {
    return this.game.time + this.sinceEnd;
  }

  private get cell(): number {
    return this.view!.cell;
  }

  private circle({ x, y }: Point, radius: number): void {
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
  }
}

const enemyFallback = ({ defId, def }: Enemy): Fallback => ({
  shape: 'circle',
  color: colorFor(defId),
  size: 0.6,
  label: initial(def.name),
});

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no permite dibujar en un lienzo.');
  return ctx;
}

/** El resto de dividir, siempre de 0 a `size`. */
const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** Pinta algo tumbado en el suelo. En isométrica ya sale recortado al mapa. `paint` lo hace siempre en una vista rectangular. */
function onFloor(ctx: CanvasRenderingContext2D, view: View, paint: (floor: View) => void): void {
  if (!view.frame) return paint(view);
  const floor = slantedFloor(view);
  ctx.save();
  clipToMap(ctx, view);
  ctx.transform(...floor.slant);
  paint(floor.view);
  ctx.restore();
}

function clipToMap(ctx: CanvasRenderingContext2D, view: View): void {
  const { x, y, width, height } = view.area;
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
}
