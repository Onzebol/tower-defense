import type { GameDefinition } from '../core/types';
import { checkStrings, type Strings } from '../strings';
import { isHex } from './colors';
import { checkSounds, type ArtSounds } from '../audio/sounds';
import { Checker, isObject, type JsonObject, type Problem } from '../core/validate';

/**
 * Formato de un paquete de arte (`art.json`) y su carga.
 *
 * Todo es opcional salvo `id` y `name`: lo que el paquete no define se pinta
 * con una forma y la inicial del nombre. Las medidas van en casillas.
 */
export interface ArtPack {
  id: string;
  name: string;
  /** Autoría y licencia de las imágenes. */
  credits?: string;
  /** Color de fuera del mapa. */
  background?: string;
  /** Por el id de terreno de la leyenda. `*` vale para los no listados. */
  terrain?: Record<string, TerrainArt>;
  path?: PathArt;
  towers?: Record<string, TowerArt>;
  enemies?: Record<string, EnemyArt>;
  /** Por la clave `attack.projectile`. `*` vale para los no listados. */
  projectiles?: Record<string, ProjectileArt>;
  /** De qué color se tiñe un enemigo con un efecto, por su `type`. `*` vale para los no listados. */
  statuses?: Record<string, string>;
  /** El color de los efectos de la partida, o `false` para que uno no salga. */
  effects?: ArtEffects;
  /** Por la clave `prop` de la leyenda. */
  props?: Record<string, SpriteDef>;
  /** Lo que se defiende, al final de cada camino. */
  goal?: SpriteDef;
  /** Por donde entran, al principio de cada camino. */
  spawn?: SpriteDef;
  ui?: UiArt;
  /** Cómo suena la partida. Lo que falte suena como en el motor. */
  sounds?: ArtSounds;
  /** Sustituyen a los del juego: las mismas reglas con otra ambientación. */
  texts?: ArtTexts;
}

/** Recorte dentro de una imagen, en sus píxeles. */
export type Frame = [x: number, y: number, width: number, height: number];

export const SHAPES = ['circle', 'square', 'diamond', 'triangle', 'hexagon'] as const;
export type Shape = (typeof SHAPES)[number];

/** Un dibujo: una imagen, o una forma si no la tiene. */
export interface SpriteDef {
  image?: string;
  frame?: Frame;
  /** Ancho en casillas; el alto sale de la proporción. Por defecto, 1. */
  size?: number;
  /** Punto de la imagen (0–1) que se apoya en la posición. Por defecto, el centro. */
  anchor?: [x: number, y: number];
  /** Se voltea al ir hacia la izquierda (vista 3/4 o de perfil). */
  flip?: boolean;
  /** Gira con la dirección (vista cenital). */
  rotate?: boolean;
  /** Hacia dónde mira la imagen original, en grados: 0 derecha, -90 arriba. */
  facing?: number;
  /** La imagen, o su recorte, es una tira de tantos fotogramas iguales, en fila. */
  frames?: number;
  /**
   * La imagen es una tabla con una fila por ángulo, de arriba a abajo por la
   * derecha; la izquierda se pinta en espejo. Con 5 hay 8 direcciones.
   */
  angles?: number;
  /** Segundos desde el disparo en los que acaba cada fotograma, a partir del segundo. El primero es el de reposo. */
  shot?: number[];
  /** Casillas que se andan en una vuelta de `frames`. Por defecto, 1. */
  stride?: number;
  /** Desplazamiento en casillas, que no gira con el dibujo: dónde va una torreta sobre su torre. */
  offset?: [x: number, y: number];
  /** Balanceo al andar, en casillas. */
  bob?: number;
  /** Sombra en el suelo. */
  shadow?: boolean;
  /** Segundo dibujo encima, con la misma colocación. */
  over?: SpriteDef;
  shape?: Shape;
  /** Color de la forma. */
  color?: string;
}

/** La boca de un arma, en casillas: a qué altura del suelo está y cuánto se separa del centro hacia donde apunta. */
export interface Muzzle {
  height: number;
  reach: number;
}

export interface TowerArt extends SpriteDef {
  /** De dónde salen sus proyectiles. Sin él, del centro de la casilla. */
  muzzle?: Muzzle;
  /** Pieza de encima que apunta al objetivo. */
  turret?: SpriteDef;
  /** Aspecto en cada nivel de mejora; el primero es sin mejoras. */
  levels?: SpriteDef[];
}

/** Los que no se nombran salen con su color de siempre. */
export interface ArtEffects {
  /** El destello de un impacto sin área. */
  hit?: string | false;
  /** El rayo de un ataque sin proyectil. */
  beam?: string | false;
  /** Lo que se cobra por una baja. */
  kill?: string | false;
  /** Las vidas que quita quien llega a la meta. */
  leak?: string | false;
  /** Las flechas de por dónde viene la siguiente oleada, si hay varias entradas. */
  incoming?: string | false;
}

export interface ProjectileArt extends SpriteDef {
  /**
   * La explosión, si el ataque daña en área. Su `size` es respecto al diámetro
   * del área, no en casillas. Sin ella se pinta un anillo.
   */
  blast?: SpriteDef;
  /** Su impacto, si no daña en área: el color del destello o un dibujo. */
  hit?: string | SpriteDef;
  /** En un golpe a una zona, cuántos caen repartidos por ella en vez de explotar. */
  falls?: number;
}

/** De perfil. Las otras vistas son dibujos completos; la que falte se pinta de perfil. */
export interface EnemyArt extends SpriteDef {
  /** De espaldas: al subir por la pantalla. */
  up?: SpriteDef;
  /** De frente: al bajar por la pantalla. */
  down?: SpriteDef;
  /** Lo que se eleva del suelo si vuela, en casillas. Por defecto, 0.6. */
  altitude?: number;
}

/** Lleva al menos uno de los tres: color, damero de dos colores o imagen. */
/** Cómo son las esquinas del suelo: rectas, cortadas, redondas o, solo en los terrenos, un borde irregular. */
export const CORNERS = ['square', 'bevel', 'round', 'wavy'] as const;
export type Corners = (typeof CORNERS)[number];

export interface TerrainArt {
  /**
   * Borde dibujado, en lugar de `edge` y compañía: un marco de 3×3 casillas con
   * el hueco en la del centro y sin relleno. Con él, el camino ocupa la casilla entera.
   */
  border?: { image: string; frame?: Frame };
  color?: string;
  colors?: [string, string];
  image?: string;
  frame?: Frame;
  /** Casillas de lado que cubre la imagen antes de repetirse. Por defecto, 1. */
  span?: number;
  /** Color de la orilla, donde se junta con el terreno que tiene debajo. Sin él no hay orilla. */
  shore?: string;
  /** Color de la línea que remata la orilla por fuera. */
  edge?: string;
  /** Anchos de la orilla y de esa línea, en casillas. Por defecto, 0.1 y 0.04. */
  shoreWidth?: number;
  edgeWidth?: number;
  /** La forma del borde. Por defecto, `square`. */
  corners?: Corners;
}

export interface PathArt {
  /**
   * Borde dibujado, en lugar de `edge` y compañía: un marco de 3×3 casillas con
   * el hueco en la del centro y sin relleno. Con él, el camino ocupa la casilla entera.
   */
  border?: { image: string; frame?: Frame };
  color?: string;
  edge?: string;
  /** Ancho del borde, en casillas. Por defecto, 0.07. */
  edgeWidth?: number;
  /** Las esquinas. Por defecto, `round`. */
  corners?: Exclude<Corners, 'wavy'>;
  /** Ancho en casillas, hasta 1. */
  width?: number;
  /** Imagen que se repite como textura. */
  image?: string;
  frame?: Frame;
  /** Casillas de lado que cubre la imagen antes de repetirse. Por defecto, 1. */
  span?: number;
}

export interface IconDef {
  image: string;
  frame?: Frame;
}

export interface UiArt {
  font?: string;
  /** Un fichero de letra del paquete. Se usa con `font` de reserva. */
  fontFile?: string;
  /** `panel`, `text`, `accent`, `highlight`, `good`, `danger`, `border`, en hexadecimal. Los demás tonos salen de estos. */
  colors?: Record<string, string>;
  /** Dibujos de los marcadores, en lugar de su nombre. */
  icons?: { lives?: IconDef; money?: IconDef; wave?: IconDef };
  /** Radio de las esquinas, en píxeles. */
  radius?: number;
}

export interface ArtTexts {
  /** Los de la interfaz: ver `STRINGS`. */
  ui?: Strings;
  name?: string;
  description?: string;
  towers?: Record<string, { name?: string; description?: string }>;
  enemies?: Record<string, { name?: string; description?: string }>;
  levels?: Record<string, { name?: string; description?: string }>;
  difficulties?: Record<string, { name?: string; description?: string }>;
  spells?: Record<string, { name?: string; description?: string }>;
  perks?: Record<string, { name?: string; description?: string }>;
  /** Las que se ven en el menú. */
  mechanics?: Record<string, { name?: string; description?: string }>;
}

export interface LoadedArt<Image = HTMLImageElement> {
  pack: ArtPack;
  /** Por el nombre que tienen en `art.json`. Las que han fallado no están. */
  images: Map<string, Image>;
  problems: Problem[];
}

/** El aspecto integrado: no define nada, así que todo se pinta con formas. */
export const SHAPES_PACK: ArtPack = { id: 'formas', name: 'Formas' };

/** Lee y comprueba un paquete, sin sus imágenes. Nunca falla: si no sirve devuelve el de formas. */
export async function loadPack(
  folder: string,
  game: GameDefinition,
  readJson: (url: string) => Promise<unknown>,
): Promise<{ pack: ArtPack; problems: Problem[] }> {
  let input: unknown;
  try {
    input = await readJson(`${folder}/art.json`);
  } catch (error) {
    return { pack: SHAPES_PACK, problems: [{ level: 'error', where: 'art.json', message: `no se ha podido cargar (${reason(error)}).` }] };
  }
  const problems = validateArt(input, game);
  return { pack: problems.some(({ level }) => level === 'error') ? SHAPES_PACK : (input as ArtPack), problems };
}

/** Lo mismo, con sus imágenes. Si falta una, ese dibujo cae a su forma. `problems` cuenta lo que ha pasado. */
export async function loadArt<Image = HTMLImageElement>(
  folder: string,
  game: GameDefinition,
  readJson: (url: string) => Promise<unknown>,
  readImage: (url: string) => Promise<Image>,
): Promise<LoadedArt<Image>> {
  const { pack, problems } = await loadPack(folder, game, readJson);
  const images = new Map<string, Image>();
  await Promise.all(
    [...imageFiles(pack)].map(async (file) => {
      try {
        images.set(file, await readImage(`${folder}/${file}`));
      } catch (error) {
        const message = `no se ha podido cargar (${reason(error)}): se dibuja su forma de reserva.`;
        problems.push({ level: 'note', where: file, message });
      }
    }),
  );
  return { pack, images, problems };
}

const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Descarga una imagen y espera a que se pueda pintar. */
export async function fetchImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Los ficheros de imagen que nombra un paquete, a cualquier profundidad. */
export function imageFiles(pack: ArtPack): Set<string> {
  const files = new Set<string>();
  const visit = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return;
    for (const [key, child] of Object.entries(value)) {
      if (key === 'image' && typeof child === 'string') files.add(child);
      else visit(child);
    }
  };
  visit(pack);
  return files;
}

/** Todos los ficheros que nombra un paquete. */
export const packFiles = (pack: ArtPack): Set<string> => new Set([...imageFiles(pack), ...(pack.ui?.fontFile === undefined ? [] : [pack.ui.fontFile])]);

/** Comprueba un `art.json` contra su juego. Nunca lanza por la forma de los datos. */
export function validateArt(input: unknown, game: GameDefinition): Problem[] {
  const check = new Checker();
  if (!isObject(input)) {
    check.error('(raíz)', 'debe ser un objeto.');
    return check.problems;
  }
  check.text(input, 'id', '');
  check.text(input, 'name', '');
  checkTexts(input, ['credits', 'background'], '', check);

  const legend = game.levels.flatMap(({ map }) => Object.values(map.legend ?? {}));
  const known = {
    terrain: ['*', 'ground', ...legend.map(({ terrain }) => terrain)],
    towers: Object.keys(game.towers),
    enemies: Object.keys(game.enemies),
    levels: game.levels.map(({ id }) => id),
    difficulties: (game.difficulties ?? []).map(({ id }) => id),
    spells: Object.keys(game.spells ?? {}),
    perks: (game.perks ?? []).map(({ id }) => id),
    projectiles: ['*', ...[...Object.values(game.towers), ...Object.values(game.spells ?? {})].map(({ attack }) => attack.projectile)],
    props: legend.map(({ prop }) => prop),
    statuses: ['*', ...Object.values(game.towers).flatMap(({ attack, upgrades = [] }) => [attack, ...upgrades.map((upgrade) => upgrade.attack)]).flatMap((attack) => attack?.effects ?? []).map(({ type }) => type)],
  };
  checkGroup(input, 'terrain', known.terrain, check, checkTerrain);
  if (input.path !== undefined) checkPath(input.path, check);
  checkGroup(input, 'towers', known.towers, check, checkTower);
  checkGroup(input, 'enemies', known.enemies, check, checkEnemy);
  checkGroup(input, 'projectiles', known.projectiles, check, checkProjectile);
  checkEffects(input.effects, check);
  checkGroup(input, 'props', known.props, check, checkSprite);
  checkGroup(input, 'statuses', known.statuses, check, (color, where) => {
    if (typeof color !== 'string' || color === '') check.expected(where, color, 'un color');
  });
  for (const key of ['goal', 'spawn']) {
    if (input[key] !== undefined) checkSprite(input[key], key, check);
  }
  checkUi(input.ui, check);
  checkSounds(input.sounds, known.projectiles, check);
  checkArtTexts(input.texts, known, check);
  return check.problems;
}

type CheckPart = (value: unknown, where: string, check: Checker) => void;

/** Un dibujo por id. Uno que el juego no tiene no estorba: solo se avisa. */
function checkGroup(
  parent: JsonObject,
  key: string,
  known: readonly (string | undefined)[],
  check: Checker,
  part: CheckPart,
  path = key,
): void {
  const group = parent[key];
  if (group === undefined || !check.object(group, path)) return;
  for (const [id, value] of Object.entries(group)) {
    if (!known.includes(id)) check.note(`${path}.${id}`, 'no se usa: el juego no tiene ese id.');
    part(value, `${path}.${id}`, check);
  }
}

function checkSprite(value: unknown, where: string, check: Checker): void {
  if (!check.object(value, where)) return;
  if (value.image === undefined && value.shape === undefined) check.error(where, 'debe tener `image` o `shape`.');
  if (value.image !== undefined) check.text(value, 'image', where);
  checkFrame(value, where, check);
  check.number(value, 'size', where, { above: 0, optional: true });
  if (value.anchor !== undefined && !areNumbers(value.anchor, 2)) {
    check.expected(`${where}.anchor`, value.anchor, '[x, y], con números de 0 a 1');
  }
  for (const key of ['flip', 'rotate', 'shadow']) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      check.expected(`${where}.${key}`, value[key], 'true o false');
    }
  }
  check.number(value, 'facing', where, { optional: true });
  check.number(value, 'frames', where, { above: 0, integer: true, optional: true });
  check.number(value, 'angles', where, { above: 2, integer: true, optional: true });
  if (value.shot !== undefined && !isTimeline(value.shot)) {
    check.expected(`${where}.shot`, value.shot, 'una lista de segundos, de menor a mayor');
  } else if (Array.isArray(value.shot) && value.shot.length !== Number(value.frames ?? 1) - 1) {
    check.error(`${where}.shot`, 'debe tener un tiempo menos que `frames`: el primer fotograma es el de reposo.');
  }
  check.number(value, 'stride', where, { above: 0, optional: true });
  if (value.offset !== undefined && !areNumbers(value.offset, 2)) {
    check.expected(`${where}.offset`, value.offset, '[x, y], en casillas');
  }
  check.number(value, 'bob', where, { min: 0, optional: true });
  if (value.shape !== undefined && !SHAPES.some((shape) => shape === value.shape)) {
    check.expected(`${where}.shape`, value.shape, `una de estas formas: ${SHAPES.join(', ')}`);
  }
  checkTexts(value, ['color'], where, check);
  if (value.over !== undefined) checkSprite(value.over, `${where}.over`, check);
}

function checkTower(value: unknown, where: string, check: Checker): void {
  checkSprite(value, where, check);
  if (!isObject(value)) return;
  if (value.turret !== undefined) checkSprite(value.turret, `${where}.turret`, check);
  if (value.muzzle !== undefined && check.object(value.muzzle, `${where}.muzzle`)) {
    check.number(value.muzzle, 'height', `${where}.muzzle`, { min: 0 });
    check.number(value.muzzle, 'reach', `${where}.muzzle`, { min: 0 });
  }
  if (value.levels === undefined) return;
  check
    .list(value.levels, `${where}.levels`, 'un dibujo')
    .forEach((level, i) => checkSprite(level, `${where}.levels[${i}]`, check));
}

function checkProjectile(value: unknown, where: string, check: Checker): void {
  checkSprite(value, where, check);
  if (!isObject(value)) return;
  check.number(value, 'falls', where, { min: 1, integer: true, optional: true });
  if (value.blast !== undefined) checkSprite(value.blast, `${where}.blast`, check);
  if (value.hit === undefined || (typeof value.hit === 'string' && value.hit !== '')) return;
  if (isObject(value.hit)) checkSprite(value.hit, `${where}.hit`, check);
  else check.expected(`${where}.hit`, value.hit, 'un color o un dibujo');
}

const EFFECTS = ['hit', 'beam', 'kill', 'leak', 'incoming'];

function checkEffects(effects: unknown, check: Checker): void {
  if (effects === undefined || !check.object(effects, 'effects')) return;
  for (const [key, value] of Object.entries(effects)) {
    const where = `effects.${key}`;
    if (!EFFECTS.includes(key)) check.note(where, `no se usa: los efectos son ${EFFECTS.join(', ')}.`);
    else if (value !== false && (typeof value !== 'string' || value === '')) check.expected(where, value, 'un color, o `false` para quitarlo');
  }
}

function checkEnemy(value: unknown, where: string, check: Checker): void {
  checkSprite(value, where, check);
  if (!isObject(value)) return;
  check.number(value, 'altitude', where, { min: 0, optional: true });
  for (const view of ['up', 'down']) {
    if (value[view] !== undefined) checkSprite(value[view], `${where}.${view}`, check);
  }
}

function checkTerrain(value: unknown, where: string, check: Checker): void {
  if (!check.object(value, where)) return;
  const { color, colors, image } = value;
  if (color === undefined && colors === undefined && image === undefined) {
    check.error(where, 'debe tener `color`, `colors` o `image`.');
  }
  checkTexts(value, ['color', 'image', 'shore', 'edge'], where, check);
  if (colors !== undefined && !(Array.isArray(colors) && colors.length === 2 && colors.every((c) => typeof c === 'string'))) {
    check.expected(`${where}.colors`, colors, 'una lista con dos colores');
  }
  checkFrame(value, where, check);
  check.number(value, 'span', where, { above: 0, integer: true, optional: true });
  for (const key of ['shoreWidth', 'edgeWidth']) check.number(value, key, where, { min: 0, optional: true });
  checkCorners(value, where, CORNERS, check);
  checkBorder(value, where, check);
}

function checkBorder({ border }: JsonObject, where: string, check: Checker): void {
  if (border === undefined || !check.object(border, `${where}.border`)) return;
  if (border.image === undefined) check.error(`${where}.border`, 'debe tener `image`.');
  checkTexts(border, ['image'], `${where}.border`, check);
  checkFrame(border, `${where}.border`, check);
}

function checkCorners(value: JsonObject, where: string, allowed: readonly string[], check: Checker): void {
  if (value.corners !== undefined && !allowed.includes(value.corners as string)) {
    check.expected(`${where}.corners`, value.corners, allowed.map((name) => `\`${name}\``).join(', '));
  }
}

function checkPath(value: unknown, check: Checker): void {
  if (!check.object(value, 'path')) return;
  checkTexts(value, ['color', 'edge', 'image'], 'path', check);
  const width = check.number(value, 'width', 'path', { above: 0, optional: true });
  if (width !== undefined && width > 1) check.error('path.width', 'debe ser 1 como mucho: es el ancho en casillas.');
  checkFrame(value, 'path', check);
  check.number(value, 'span', 'path', { above: 0, integer: true, optional: true });
  check.number(value, 'edgeWidth', 'path', { min: 0, optional: true });
  checkBorder(value, 'path', check);
  checkCorners(value, 'path', CORNERS.filter((name) => name !== 'wavy'), check);
}

const UI_COLORS = ['panel', 'text', 'accent', 'highlight', 'good', 'danger', 'border'];
const ICONS = ['lives', 'money', 'wave'];

function checkUi(ui: unknown, check: Checker): void {
  if (ui === undefined || !check.object(ui, 'ui')) return;
  checkTexts(ui, ['font', 'fontFile'], 'ui', check);
  check.number(ui, 'radius', 'ui', { min: 0, optional: true });
  if (ui.colors !== undefined && check.object(ui.colors, 'ui.colors')) {
    checkTexts(ui.colors, Object.keys(ui.colors), 'ui.colors', check);
    for (const [key, color] of Object.entries(ui.colors)) {
      if (!UI_COLORS.includes(key)) check.note(`ui.colors.${key}`, `no se usa: los colores son ${UI_COLORS.join(', ')}.`);
      else if (typeof color === 'string' && !isHex(color)) check.note(`ui.colors.${key}`, 'no es un color como `#1a2b3c`: se usa el de siempre.');
    }
  }
  if (ui.icons !== undefined && check.object(ui.icons, 'ui.icons')) {
    for (const [key, icon] of Object.entries(ui.icons)) {
      const where = `ui.icons.${key}`;
      if (!ICONS.includes(key)) check.note(where, `no se usa: los iconos son ${ICONS.join(', ')}.`);
      else if (check.object(icon, where)) {
        if (icon.image === undefined) check.error(where, 'debe tener `image`.');
        checkTexts(icon, ['image'], where, check);
        checkFrame(icon, where, check);
      }
    }
  }
}

function checkArtTexts(texts: unknown, known: { towers: string[]; enemies: string[]; levels: string[]; difficulties: string[]; spells: string[]; perks: string[] }, check: Checker): void {
  if (texts === undefined || !check.object(texts, 'texts')) return;
  const keys = ['name', 'description'];
  if (texts.ui !== undefined) checkStrings(texts.ui, 'texts.ui', check);
  checkTexts(texts, keys, 'texts', check);
  const part: CheckPart = (value, where) => {
    if (check.object(value, where)) checkTexts(value, keys, where, check);
  };
  checkGroup(texts, 'towers', known.towers, check, part, 'texts.towers');
  checkGroup(texts, 'enemies', known.enemies, check, part, 'texts.enemies');
  checkGroup(texts, 'levels', known.levels, check, part, 'texts.levels');
  checkGroup(texts, 'spells', known.spells, check, part, 'texts.spells');
  checkGroup(texts, 'perks', known.perks, check, part, 'texts.perks');
  checkGroup(texts, 'difficulties', known.difficulties, check, part, 'texts.difficulties');
  // Sin mirar los ids: este fichero también lo usa la compilación, que no puede leer el catálogo.
  if (isObject(texts.mechanics)) checkGroup(texts, 'mechanics', Object.keys(texts.mechanics), check, part, 'texts.mechanics');
  else if (texts.mechanics !== undefined) check.object(texts.mechanics, 'texts.mechanics');
}

/** Campos de texto opcionales. */
function checkTexts(obj: JsonObject, keys: readonly string[], where: string, check: Checker): void {
  for (const key of keys) check.text(obj, key, where, { optional: true });
}

function checkFrame({ frame }: JsonObject, where: string, check: Checker): void {
  if (frame === undefined) return;
  if (!areNumbers(frame, 4) || frame[2]! <= 0 || frame[3]! <= 0) {
    check.expected(`${where}.frame`, frame, '[x, y, ancho, alto], con ancho y alto mayores que 0');
  }
}

const isTimeline = (value: unknown): boolean =>
  Array.isArray(value) && value.length > 0 && value.every((end, i) => Number.isFinite(end) && end > (i === 0 ? 0 : value[i - 1]));

const areNumbers = (value: unknown, count: number): value is number[] =>
  Array.isArray(value) && value.length === count && value.every((item) => Number.isFinite(item));
