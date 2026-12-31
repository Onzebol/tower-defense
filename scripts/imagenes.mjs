import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

/** Carpetas con imágenes de los juegos, desde la raíz del repo. */
export const IMAGE_FOLDERS = ['public/games', 'arte-original'];

const IMAGE = /\.(png|jpe?g|webp|svg)$/i;

export async function listImages(root) {
  const found = await Promise.all(
    IMAGE_FOLDERS.map(async (folder) => {
      const entries = await readdir(path.join(root, folder), { recursive: true }).catch((error) => {
        if (error.code === 'ENOENT') return [];
        throw error;
      });
      return entries.filter((file) => IMAGE.test(file)).map((file) => `${folder}/${file.replaceAll('\\', '/')}`);
    }),
  );
  return Promise.all(
    found.flat().sort().map(async (file) => ({ path: file, bytes: (await stat(path.join(root, file))).size })),
  );
}
