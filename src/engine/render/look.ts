import { SHAPES_PACK, type ArtPack, type ProjectileArt, type SpriteDef, type TerrainArt } from './art';
import { colorFor } from './shapes';

/** Qué se pinta con cada paquete de arte. Las decisiones que no necesitan un lienzo. */

/** El dibujo de una torre en un nivel de mejora; 0 es sin mejoras. */
export function towerSprite(pack: ArtPack, id: string, level = 0): SpriteDef | undefined {
  const art = pack.towers?.[id];
  return art?.levels?.[level] ?? art;
}

export function terrainArt(pack: ArtPack, terrain: string): TerrainArt {
  const reserve = terrain === 'ground' ? { colors: ['#6fae52', '#68a44c'] as [string, string] } : { color: colorFor(terrain) };
  return pack.terrain?.[terrain] ?? pack.terrain?.['*'] ?? reserve;
}

export function projectileSprite(pack: ArtPack, key: string | undefined): ProjectileArt | undefined {
  return (key === undefined ? undefined : pack.projectiles?.[key]) ?? pack.projectiles?.['*'];
}

/** Si mira a la izquierda al avanzar `dirX` en pantalla. En vertical sigue como estaba. */
export function facesLeft(dirX: number, before: boolean): boolean {
  return dirX === 0 ? before : dirX < 0;
}

/** La vista de un enemigo que avanza hacia `direction` en pantalla: de espaldas, de frente o de perfil. */
export function enemyView({ x, y }: { x: number; y: number }): 'up' | 'down' | 'side' {
  if (Math.abs(y) <= Math.abs(x)) return 'side';
  return y < 0 ? 'up' : 'down';
}

/** Los aspectos que se pueden elegir en un juego: sus paquetes y las formas. */
export function artChoices(packs: readonly string[]): string[] {
  return [...packs, SHAPES_PACK.id];
}

/** El aspecto con el que se juega. `missing`: se ha pedido uno que no existe. */
export function chooseArt(packs: readonly string[], requested: string | null): { id: string; missing: boolean } {
  const choices = artChoices(packs);
  if (requested !== null && choices.includes(requested)) return { id: requested, missing: false };
  return { id: choices[0]!, missing: requested !== null };
}
