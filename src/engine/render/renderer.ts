import type { Enemy, Game } from '../core/game';
import type { Point } from '../core/map';
import type { Cell } from '../core/types';
import { colorFor, drawOrder, healthBar, initial } from './shapes';
import { fitView, toScreen, type View } from './view';

const COLORS = {
  outside: '#22301f',
  ground: ['#6fae52', '#68a44c'],
  pathEdge: '#8f7443',
  path: '#d9bd84',
  prop: '#3d7a3a',
  goal: '#3f6fc4',
  projectile: '#2b2b2b',
  outline: 'rgba(0, 0, 0, 0.55)',
} as const;

/** Medidas en casillas. */
const SIZE = { tower: 0.76, enemy: 0.3, goal: 0.52, prop: 0.34, projectile: 0.09, path: 0.72, pathEdge: 0.07 } as const;

export interface RenderOptions {
  /** Círculo de alcance: su centro y su radio, en casillas. */
  range?: Point & { range: number };
  /** Torre que se está colocando. Sin `cell` solo se señalan las casillas libres. */
  placing?: { towerId: string; cell: Cell | null; valid: boolean };
}

/** Algo que se pinta de pie sobre el mapa, en el orden que toque. */
interface Standing extends Point {
  paint(at: Point): void;
}

/**
 * Pinta la partida con formas y la inicial de cada nombre. Solo lee el estado
 * del juego.
 */
export class Renderer {
  /** Cómo está colocado el mapa, o `null` hasta la primera llamada a `resize`. */
  view: View | null = null;

  private readonly ctx: CanvasRenderingContext2D;
  /** Lo que no se mueve de su sitio en toda la partida. */
  private readonly scenery: Standing[];
  /** Terreno y caminos ya pintados. */
  private background: HTMLCanvasElement | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly game: Game,
    private readonly createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
  ) {
    this.ctx = contextOf(canvas);
    this.scenery = [...this.props(), ...this.goals()];
  }

  /** Adapta el lienzo a su hueco, en píxeles CSS. */
  resize(width: number, height: number, density = 1): void {
    const { cols, rows } = this.game.map;
    const view = fitView({ width, height, cols, rows, density });
    const same = this.view?.width === view.width && this.view.height === view.height;
    this.view = view;
    // Cambiar el tamaño de un lienzo lo borra: si es el mismo, no se toca.
    if (same) return;
    this.canvas.width = view.width;
    this.canvas.height = view.height;
    this.background = null;
  }

  render({ range, placing }: RenderOptions = {}): void {
    const { ctx, game, view } = this;
    if (!view || view.width === 0 || view.height === 0) return;
    this.background ??= this.paintBackground(view);
    ctx.drawImage(this.background, 0, 0);
    if (placing) this.paintCells(placing.cell, placing.valid, view);

    const standing: Standing[] = [...this.scenery];
    for (const { x, y, defId, def } of game.towers) {
      standing.push({ x, y, paint: (at) => this.paintTower(at, defId, def.name) });
    }
    for (const enemy of game.enemies) {
      standing.push({ x: enemy.x, y: enemy.y, paint: (at) => this.paintEnemy(at, enemy) });
    }
    for (const item of drawOrder(standing, view)) item.paint(toScreen(view, item.x, item.y));

    for (const { x, y } of game.projectiles) {
      this.circle(toScreen(view, x, y), SIZE.projectile * view.cell);
      ctx.fillStyle = COLORS.projectile;
      ctx.fill();
    }
    // Encima de todo, para que ningún vecino las tape.
    for (const enemy of game.enemies) this.paintHealth(enemy, view);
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
    this.paintTower(toScreen(view, center.x, center.y), towerId, def.name);
    this.ctx.globalAlpha = 1;
  }

  private props(): Standing[] {
    const { map } = this.game;
    const props: Standing[] = [];
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        if (map.cell(col, row)?.prop === undefined) continue;
        props.push({ x: col + 0.5, y: row + 0.5, paint: (at) => this.paintProp(at) });
      }
    }
    return props;
  }

  /** Una por meta: varios caminos pueden acabar en la misma. */
  private goals(): Standing[] {
    const goals = new Map<string, Standing>();
    for (const { points } of this.game.map.paths.values()) {
      const { x, y } = points[points.length - 1]!;
      goals.set(`${x},${y}`, { x, y, paint: (at) => this.paintGoal(at) });
    }
    return [...goals.values()];
  }

  private paintBackground(view: View): HTMLCanvasElement {
    const { map } = this.game;
    const canvas = this.createCanvas();
    canvas.width = view.width;
    canvas.height = view.height;
    const ctx = contextOf(canvas);
    ctx.fillStyle = COLORS.outside;
    ctx.fillRect(0, 0, view.width, view.height);

    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        const { terrain } = map.cell(col, row)!;
        const { x, y } = toScreen(view, col, row);
        ctx.fillStyle = terrain === 'ground' ? COLORS.ground[(col + row) % 2]! : colorFor(terrain);
        ctx.fillRect(x, y, view.cell, view.cell);
      }
    }

    // Un camino puede venir de fuera: se recorta al borde del mapa.
    clipToMap(ctx, view);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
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
    ctx.lineWidth = (SIZE.path + SIZE.pathEdge * 2) * view.cell;
    ctx.strokeStyle = COLORS.pathEdge;
    ctx.stroke();
    ctx.lineWidth = SIZE.path * view.cell;
    ctx.strokeStyle = COLORS.path;
    ctx.stroke();
    return canvas;
  }

  private paintTower({ x, y }: Point, id: string, name: string): void {
    const size = SIZE.tower * this.cell;
    this.ctx.beginPath();
    this.ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.15);
    this.fillShape(colorFor(id));
    this.label(initial(name), x, y, size * 0.5);
  }

  private paintEnemy(at: Point, enemy: Enemy): void {
    const radius = SIZE.enemy * this.cell;
    this.circle(at, radius);
    this.fillShape(colorFor(enemy.defId));
    this.label(initial(enemy.def.name), at.x, at.y, radius);
  }

  private paintProp({ x, y }: Point): void {
    const radius = SIZE.prop * this.cell;
    this.polygon([[x, y - radius], [x + radius, y + radius * 0.8], [x - radius, y + radius * 0.8]]);
    this.fillShape(COLORS.prop);
  }

  private paintGoal({ x, y }: Point): void {
    const radius = SIZE.goal * this.cell;
    this.polygon(
      Array.from({ length: 6 }, (_, i): [number, number] => {
        const angle = (i * Math.PI) / 3;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      }),
    );
    this.fillShape(COLORS.goal);
    this.label('★', x, y, radius);
  }

  private paintHealth(enemy: Enemy, view: View): void {
    const bar = healthBar(enemy);
    if (!bar) return;
    const { x, y } = toScreen(view, enemy.x, enemy.y);
    const width = 0.66 * view.cell;
    const height = Math.max(3, 0.08 * view.cell);
    const left = x - width / 2;
    const top = y - SIZE.enemy * view.cell - height * 2;
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    this.ctx.fillRect(left - 1, top - 1, width + 2, height + 2);
    this.ctx.fillStyle = bar.color;
    this.ctx.fillRect(left, top, width * bar.fraction, height);
  }

  private paintRange({ x, y, range }: Point & { range: number }, view: View): void {
    const { ctx } = this;
    ctx.save();
    clipToMap(ctx, view);
    this.circle(toScreen(view, x, y), range * view.cell);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.setLineDash([view.cell * 0.16, view.cell * 0.12]);
    ctx.lineWidth = Math.max(1.5, view.cell * 0.035);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();
    ctx.restore();
  }

  private get cell(): number {
    return this.view!.cell;
  }

  private circle({ x, y }: Point, radius: number): void {
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
  }

  private polygon(corners: [x: number, y: number][]): void {
    this.ctx.beginPath();
    for (const [x, y] of corners) this.ctx.lineTo(x, y);
    this.ctx.closePath();
  }

  /** Rellena la forma en curso y le da el borde común a todas. */
  private fillShape(color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fill();
    this.ctx.lineWidth = Math.max(1, this.cell * 0.04);
    this.ctx.strokeStyle = COLORS.outline;
    this.ctx.stroke();
  }

  private label(text: string, x: number, y: number, size: number): void {
    this.ctx.font = `700 ${Math.round(size)}px system-ui, sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillText(text, x, y + size * 0.06);
  }
}

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no permite dibujar en un lienzo.');
  return ctx;
}

function clipToMap(ctx: CanvasRenderingContext2D, view: View): void {
  const end = toScreen(view, view.cols, view.rows);
  ctx.beginPath();
  ctx.rect(view.originX, view.originY, end.x - view.originX, end.y - view.originY);
  ctx.clip();
}
