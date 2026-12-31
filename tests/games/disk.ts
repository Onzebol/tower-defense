import { readFileSync } from 'node:fs';
import { readGame, type AssembledGame, type ReadJson } from '../../src/engine/core/levels';
import { mechanicsCheck } from '../../src/engine/core/mechanics';

/** Lee los juegos de una carpeta pública igual que la aplicación, con sus niveles. */
export const loaderOf = (publicFolder: URL): ((id: string) => Promise<AssembledGame>) => {
  const read: ReadJson = async (path) => JSON.parse(readFileSync(new URL(path, publicFolder), 'utf8'));
  return (id) => readGame(read, id, [mechanicsCheck()]);
};
