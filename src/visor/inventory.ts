import type { GameDefinition } from '../engine/core/types';
import { isObject } from '../engine/core/validate';
import type { ArtPack } from '../engine/render/art';
import { projectileSprite } from '../engine/render/look';

/** Qué imágenes tiene un paquete de arte y qué le falta. */

export interface ImageUse {
  file: string;
  /** Ruta dentro de `art.json`: `enemies.peon.up`. */
  where: string;
  frames: number;
  angles: number;
}

/** Cada sitio de `art.json` que nombra una imagen, a cualquier profundidad. */
export function imageUses(pack: ArtPack): ImageUse[] {
  const uses: ImageUse[] = [];
  const visit = (value: unknown, path: string[]): void => {
    if (Array.isArray(value)) value.forEach((item, i) => visit(item, [...path, String(i)]));
    if (!isObject(value)) return;
    if (typeof value.image === 'string') {
      const count = (key: string): number => (typeof value[key] === 'number' ? value[key] : 1);
      uses.push({ file: value.image, where: path.join('.'), frames: count('frames'), angles: count('angles') });
    }
    for (const [key, child] of Object.entries(value)) visit(child, [...path, key]);
  };
  visit(pack, []);
  return uses;
}

/** Lo que el juego usa y el paquete no dibuja, con la ruta que tendría en `art.json`. */
export function missingArt(def: GameDefinition, pack: ArtPack): string[] {
  const missing: string[] = [];
  const need = (drawn: unknown, where: string): void => {
    if (drawn === undefined) missing.push(where);
  };
  for (const id of Object.keys(def.towers)) need(pack.towers?.[id], `towers.${id}`);
  for (const id of Object.keys(def.enemies)) {
    const art = pack.enemies?.[id];
    need(art, `enemies.${id}`);
    if (!art) continue;
    need(art.up, `enemies.${id}.up`);
    need(art.down, `enemies.${id}.down`);
  }
  const projectiles = Object.values(def.towers).flatMap(({ attack }) => attack.projectile ?? []);
  for (const key of new Set(projectiles)) need(projectileSprite(pack, key), `projectiles.${key}`);
  const props = def.levels.flatMap(({ map }) => Object.values(map.legend ?? {}).flatMap(({ prop }) => prop ?? []));
  for (const prop of new Set(props)) need(pack.props?.[prop], `props.${prop}`);
  need(pack.goal, 'goal');
  return missing;
}

const PARTS: Record<string, string> = { turret: 'pieza que apunta', over: 'pieza de encima', up: 'de espaldas', down: 'de frente' };

/** Una ruta de `art.json`, dicha con los nombres del juego. Las que no conoce se quedan como están. */
export function labelOf(where: string, def: GameDefinition): string {
  const [group, id = '', part, index] = where.split('.');
  if (group === 'goal') return 'Meta';
  if (group === 'spawn') return 'Entrada';
  if (group === 'path') return 'Camino';
  if (group === 'props') return `Adorno «${id}»`;
  if (group === 'projectiles' && part === 'blast') return `Explosión de «${id}»`;
  if (group === 'projectiles') return `Proyectil «${id}»`;
  const name = group === 'towers' ? def.towers[id]?.name : group === 'enemies' ? def.enemies[id]?.name : undefined;
  if (name === undefined) return where;
  if (part === 'levels') return index === '0' ? `${name}, sin mejoras` : `${name}, mejora ${index}`;
  if (part === undefined) return group === 'enemies' ? `${name}, de perfil` : name;
  return `${name}, ${PARTS[part] ?? part}`;
}
