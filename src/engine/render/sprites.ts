import type { Frame, LoadedArt, Shape, SpriteDef } from './art';
import { angleView } from './motion';

/** Dónde se pinta un dibujo, en píxeles del lienzo. */
export interface Placement {
  x: number;
  y: number;
  /** Píxeles por casilla. */
  cell: number;
  /** Dirección en pantalla, en radianes. Solo la usan los dibujos con `rotate` o `angles`. */
  angle?: number;
  /** Va hacia la izquierda de la pantalla. Solo lo usan los dibujos con `flip`. */
  left?: boolean;
  /** Qué fotograma de la tira toca. Por defecto, el primero. */
  step?: number;
  /** Cuánto se encoge, de 0 a 1, por el retroceso de un disparo. */
  recoil?: number;
  /** Color con el que se tiñe entero. */
  tint?: string | undefined;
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
  const [, , frameWidth, frameHeight] = frameOf(sprite, imageWidth, imageHeight);
  const width = (sprite.size ?? 1) * cell;
  const height = (width * frameHeight) / frameWidth;
  const [anchorX, anchorY] = sprite.anchor ?? [0.5, 0.5];
  return { x: -width * anchorX, y: -height * anchorY, width, height };
}

/** Cuánto tapa el tinte al dibujo, de 0 a 1. */
const TINT = 0.5;

type Source = Pick<SpriteDef, 'image' | 'frame' | 'frames' | 'angles'>;

/** El trozo de la imagen que se pinta: el recorte, o el fotograma `step` del ángulo `row` si es una tira o una tabla. */
function frameOf({ frame, frames = 1, angles = 1 }: Source, imageWidth: number, imageHeight: number, step = 0, row = 0): Frame {
  const [x, y, width, height] = frame ?? [0, 0, imageWidth, imageHeight];
  return [x + (width / frames) * step, y + (height / angles) * row, width / frames, height / angles];
}

/** Cuánto se gira, en radianes, y si se pinta en espejo. */
export function orient(
  { flip = false, rotate = false, facing = 0, angles }: SpriteDef,
  { angle, left = false }: Pick<Placement, 'angle' | 'left'>,
): { angle: number; mirror: boolean } {
  // Ya hay un dibujo para cada ángulo.
  if (angles !== undefined) return { angle: 0, mirror: angleView(angles, angle).mirror };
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
  private scaled = new WeakMap<Source, HTMLCanvasElement[]>();
  /** Las mismas, teñidas, por su color. */
  private readonly tinted = new Map<string, WeakMap<HTMLCanvasElement, HTMLCanvasElement>>();
  /** Sombras ya pintadas, por su radio. */
  private readonly shadows = new Map<number, HTMLCanvasElement>();

  constructor(
    private readonly art: LoadedArt,
    private readonly createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
  ) {}

  /** Olvida las imágenes escaladas. Conviene al cambiar el tamaño de casilla. */
  clear(): void {
    this.scaled = new WeakMap();
    this.shadows.clear();
    this.tinted.clear();
  }

  /** Una sombra en el suelo. Copiarla cuesta mucho menos que pintar una elipse por enemigo. */
  drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
    const width = Math.max(1, Math.round(radius * 2));
    const height = Math.max(1, Math.round(radius * 0.8));
    let canvas = this.shadows.get(width);
    if (!canvas) {
      canvas = this.createCanvas();
      canvas.width = width;
      canvas.height = height;
      const own = contextOf(canvas);
      own.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
      own.fillStyle = 'rgba(0, 0, 0, 0.28)';
      own.fill();
      this.shadows.set(width, canvas);
    }
    ctx.drawImage(canvas, x - width / 2, y - height / 2);
  }

  draw(ctx: CanvasRenderingContext2D, sprite: SpriteDef | undefined, fallback: Fallback, at: Placement): void {
    const own = this.usable(sprite);
    const { angle, mirror } = own ? orient(sprite, at) : { angle: 0, mirror: false };
    ctx.save();
    const [offsetX, offsetY] = (own && sprite.offset) || [0, 0];
    ctx.translate(at.x + offsetX * at.cell, at.y + offsetY * at.cell);
    if (angle !== 0) ctx.rotate(angle);
    const recoil = at.recoil ?? 0;
    if (mirror || recoil > 0) ctx.scale((mirror ? -1 : 1) * (1 + recoil * 0.05), 1 - recoil * 0.08);
    if (own) this.paint(ctx, sprite, at.cell, at.step, at.angle, at.tint);
    else paintShape(ctx, at.tint === undefined ? fallback : { ...fallback, color: at.tint }, at.cell);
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
    const own = this.usable(sprite);
    const size = (own ? sprite.size : fallback.size) ?? 1;
    const box = image
      ? placeImage(sprite!, image.naturalWidth, image.naturalHeight, 1)
      : { x: -size / 2, y: -size / 2, width: size, height: size };
    if (!own) return box;
    const over = this.usable(sprite.over) ? this.boxOf(sprite.over, fallback) : box;
    const x = Math.min(box.x, over.x);
    const y = Math.min(box.y, over.y);
    const [offsetX, offsetY] = sprite.offset ?? [0, 0];
    return {
      x: x + offsetX,
      y: y + offsetY,
      width: Math.max(box.x + box.width, over.x + over.width) - x,
      height: Math.max(box.y + box.height, over.y + over.height) - y,
    };
  }

  private paint(ctx: CanvasRenderingContext2D, sprite: SpriteDef, cell: number, step = 0, angle?: number, tint?: string): void {
    const image = this.imageOf(sprite);
    if (image) {
      const { x, y, width, height } = placeImage(sprite, image.naturalWidth, image.naturalHeight, cell);
      const raster = this.raster(sprite, width, height, step, sprite.angles === undefined ? 0 : angleView(sprite.angles, angle).row)!;
      ctx.drawImage(tint === undefined ? raster : this.tint(raster, tint), x, y, width, height);
    } else if (sprite.shape) {
      paintShape(ctx, { shape: sprite.shape, color: tint ?? sprite.color ?? '#888888', size: sprite.size ?? 1 }, cell);
    }
    if (!sprite.over) return;
    const [offsetX, offsetY] = sprite.over.offset ?? [0, 0];
    if (offsetX !== 0 || offsetY !== 0) ctx.translate(offsetX * cell, offsetY * cell);
    this.paint(ctx, sprite.over, cell, step % (sprite.over.frames ?? 1), angle, tint);
  }

  /** Una copia teñida, que se guarda: hacerla en cada fotograma es caro. */
  private tint(raster: HTMLCanvasElement, color: string): HTMLCanvasElement {
    let copies = this.tinted.get(color);
    if (!copies) this.tinted.set(color, (copies = new WeakMap()));
    let canvas = copies.get(raster);
    if (!canvas) {
      canvas = this.createCanvas();
      canvas.width = raster.width;
      canvas.height = raster.height;
      const ctx = contextOf(canvas);
      ctx.drawImage(raster, 0, 0);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = TINT;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      copies.set(raster, canvas);
    }
    return canvas;
  }

  /** La imagen, o su recorte, ya escalada a ese tamaño. `undefined` si no se ha cargado. */
  raster(source: Source, width: number, height: number, step = 0, row = 0): HTMLCanvasElement | undefined {
    const image = this.imageOf(source);
    if (!image) return undefined;
    const pixelWidth = Math.max(1, Math.round(width));
    const pixelHeight = Math.max(1, Math.round(height));
    // Se llama cientos de veces por fotograma: la búsqueda no crea nada.
    let copies = this.scaled.get(source);
    if (!copies) this.scaled.set(source, (copies = []));
    const index = row * (source.frames ?? 1) + step;
    let canvas = copies[index];
    if (canvas?.width !== pixelWidth || canvas.height !== pixelHeight) {
      const frame = frameOf(source, image.naturalWidth, image.naturalHeight, step, row);
      canvas = this.createCanvas();
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      const ctx = contextOf(canvas);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, ...frame, 0, 0, pixelWidth, pixelHeight);
      copies[index] = canvas;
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
