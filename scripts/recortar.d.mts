export interface Picture {
  width: number;
  height: number;
  /** RGBA, cuatro bytes por píxel. */
  data: Uint8Array | Uint8ClampedArray;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Copia de la imagen con el fondo transparente. Lanza si el fondo no es liso o
 * no es de un color vivo. Con `interior` quita su color también de dentro de los
 * dibujos: huecos cerrados y resplandores.
 */
export function removeBackground(picture: Picture, options?: { tolerance?: number; interior?: boolean }): Picture;
/** Caja de cada dibujo, en orden de lectura. Las piezas a `join` píxeles o menos son del mismo. */
export function findDrawings(picture: Picture, options?: { join?: number }): Box[];
/** Tira de fotogramas en columnas iguales, apoyados abajo y con el peso del dibujo en el centro. */
export function joinFrames(frames: Picture[]): Picture;
/**
 * Tira de fotogramas que conservan su sitio en la celda de una hoja de
 * `[columnas, filas]`: para lo que no se apoya en el suelo, como lo que vuela.
 * Lanza si un dibujo se sale de su celda.
 */
export function joinCells(picture: Picture, boxes: Box[], grid: readonly [cols: number, rows: number], margin?: number): Picture;
/**
 * Tabla de una pieza que gira: una fila por ángulo y una columna por fotograma,
 * con la peana de todos en el mismo sitio. Los dibujos vienen en orden de
 * lectura de una hoja con un ángulo por columna.
 */
export function joinAngles(cuts: Picture[], angles: number): Picture;
/** Recorte con `margin` píxeles transparentes alrededor. */
export function crop(picture: Picture, box: Box, margin?: number): Picture;
