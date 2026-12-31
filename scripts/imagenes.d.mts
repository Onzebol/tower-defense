export interface ImageFile {
  /** Desde la raíz del repo, con barras normales. */
  path: string;
  bytes: number;
}

export const IMAGE_FOLDERS: string[];

/** Las imágenes de los juegos y sus hojas originales, por orden de ruta. */
export function listImages(root: string): Promise<ImageFile[]>;
