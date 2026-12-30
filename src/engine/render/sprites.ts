import type { Frame, LoadedArt, Shape, SpriteDef } from './art';

/** Dónde se pinta un dibujo, en píxeles del lienzo. */
export interface Placement {
  x: number;
  y: number;
  /** Píxeles por casilla. */
  cell: number;
  /** Dirección en pantalla, en radianes. Solo la usan los dibujos con `rotate`. */
  angle?: number;
  /** Va hacia la izquierda de la pantalla. Solo lo usan los dibujos con `flip`. */
  left?: boolean;
}

/** La forma que se pinta cuando el paquete no trae dibujo para algo. */
export interface Fallback {
  shape: Shape;
  color: string;
  /** Ancho en casillas. */
  size: number;
  label?: string;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Caja de una imagen respecto a la posición en la que se apoya, en píxeles. */
export function placeImage(sprite: SpriteDef, imageWidth: number, imageHeight: number, cell: number): Box {
  const [, , frameWidth, frameHeight] = sprite.frame ?? [0, 0, imageWidth, imageHeight];
  const width = (sprite.size ?? 1) * cell;
  const height = (width * frameHeight) / frameWidth;
  const [anchorX, anchorY] = sprite.anchor ?? [0.5, 0.5];
  return { x: -width * anchorX, y: -height * anchorY, width, height };
}

/** Cuánto se gira, en radianes, y si se pinta en espejo. */
export function orient(
  { flip = false, rotate = false, facing = 0 }: SpriteDef,
  { angle, left = false }: Pick<Placement, 'angle' | 'left'>,
): { angle: number; mirror: boolean } {
  const drawnLeft = Math.abs(facing) > 90;
  return {
    angle: rotate && angle !== undefined ? angle - (facing * Math.PI) / 180 : 0,
    mirror: flip && left !== drawnLeft,
  };
}

/** Lo que sube un dibujo al andar, en casillas (negativo es hacia arriba). Da dos pasos por casilla. */
export function bobOffset({ bob = 0 }: SpriteDef, distance: number): number {
  return bob === 0 ? 0 : -Math.abs(Math.sin(distance * Math.PI * 2)) * bob;
}

/** Pinta los dibujos de un paquete de arte, y su forma de reserva si falta alguno. */
export class SpritePainter {
  /** Imágenes ya escaladas: reducir una grande o pintar un SVG en cada fotograma es caro. */
  private readonly scaled = new Map<string, HTMLCanvasElement>();

  constructor(
    private readonly art: LoadedArt,
    private readonly createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
  ) {}

  /** Olvida las imágenes escaladas. Conviene al cambiar el tamaño de casilla. */
  clear(): void {
    this.scaled.clear();
  }

  draw(ctx: CanvasRenderingContext2D, sprite: SpriteDef | undefined, fallback: Fallback, at: Placement): void {
    const own = this.usable(sprite);
    const { angle, mirror } = own ? orient(sprite, at) : { angle: 0, mirror: false };
    ctx.save();
    ctx.translate(at.x, at.y);
    if (angle !== 0) ctx.rotate(angle);
    if (mirror) ctx.scale(-1, 1);
    if (own) this.paint(ctx, sprite, at.cell);
    else paintShape(ctx, fallback, at.cell);
    ctx.restore();
  }

  /** Miniatura para un botón: el dibujo entero, centrado en un cuadrado de `size` píxeles de lienzo. */
  icon(sprite: SpriteDef | undefined, fallback: Fallback, size: number): HTMLCanvasElement {
    const canvas = this.createCanvas();
    canvas.width = size;
    canvas.height = size;
    // Primero se mide con casillas de un píxel, para saber cuánto ampliar.
    const unit = this.boxOf(sprite, fallback);
    const cell = size / Math.max(unit.width, unit.height);
    this.draw(contextOf(canvas), sprite, fallback, {
      x: size / 2 - (unit.x + unit.width / 2) * cell,
      y: size / 2 - (unit.y + unit.height / 2) * cell,
      cell,
    });
    return canvas;
  }

  /** Si el dibujo tiene algo que pintar: una imagen cargada o una forma. */
  usable(sprite: SpriteDef | undefined): sprite is SpriteDef {
    return sprite !== undefined && (sprite.shape !== undefined || this.imageOf(sprite) !== undefined);
  }

  private imageOf({ image }: { image?: string }): HTMLImageElement | undefined {
    return image === undefined ? undefined : this.art.images.get(image);
  }

  /** Lo que un dibujo sobresale por encima de su posición, en píxeles. */
  heightAbove(sprite: SpriteDef | undefined, fallback: Fallback, cell: number): number {
    return -this.boxOf(sprite, fallback).y * cell;
  }

  private boxOf(sprite: SpriteDef | undefined, fallback: Fallback): Box {
    const image = sprite && this.imageOf(sprite);
    if (image) return placeImage(sprite, image.naturalWidth, image.naturalHeight, 1);
    const size = (this.usable(sprite) ? sprite.size : fallback.size) ?? 1;
    return { x: -size / 2, y: -size / 2, width: size, height: size };
  }

  private paint(ctx: CanvasRenderingContext2D, sprite: SpriteDef, cell: number): void {
    const image = this.imageOf(sprite);
    if (image) {
      const { x, y, width, height } = placeImage(sprite, image.naturalWidth, image.naturalHeight, cell);
      ctx.drawImage(this.raster(sprite, width, height)!, x, y, width, height);
    } else if (sprite.shape) {
      paintShape(ctx, { shape: sprite.shape, color: sprite.color ?? '#888888', size: sprite.size ?? 1 }, cell);
    }
    if (sprite.over) this.paint(ctx, sprite.over, cell);
  }

  /** La imagen, o su recorte, ya escalada a ese tamaño. `undefined` si no se ha cargado. */
  raster(source: { image?: string; frame?: Frame }, width: number, height: number): HTMLCanvasElement | undefined {
    const image = this.imageOf(source);
    if (!image) return undefined;
    const frame: Frame = source.frame ?? [0, 0, image.naturalWidth, image.naturalHeight];
    const pixelWidth = Math.max(1, Math.round(width));
    const pixelHeight = Math.max(1, Math.round(height));
    const key = `${source.image}|${frame}|${pixelWidth}x${pixelHeight}`;
    let canvas = this.scaled.get(key);
    if (!canvas) {
      canvas = this.createCanvas();
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      const ctx = contextOf(canvas);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, ...frame, 0, 0, pixelWidth, pixelHeight);
      this.scaled.set(key, canvas);
    }
    return canvas;
  }
}

/** Lados y ángulo del primer vértice de las formas que son polígonos. */
const POLYGONS = { diamond: [4, 0], triangle: [3, -Math.PI / 2], hexagon: [6, 0] } as const;

function paintShape(ctx: CanvasRenderingContext2D, { shape, color, size, label }: Fallback, cell: number): void {
  const width = size * cell;
  const radius = width / 2;
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(0, 0, radius, 0, Math.PI * 2);
  else if (shape === 'square') ctx.roundRect(-radius, -radius, width, width, width * 0.15);
  else {
    const [sides, start] = POLYGONS[shape];
    for (let i = 0; i < sides; i++) {
      const angle = start + (i * Math.PI * 2) / sides;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = Math.max(1, cell * 0.04);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.stroke();
  if (label === undefined) return;
  ctx.font = `700 ${Math.round(radius)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 0, radius * 0.06);
}

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no permite dibujar en un lienzo.');
  return ctx;
}
