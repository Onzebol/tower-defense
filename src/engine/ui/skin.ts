import type { ArtPack } from '../render/art';
import { isHex, longHex, mix } from '../render/colors';

export { contrast, mix } from '../render/colors';

/**
 * La piel de la interfaz: lo que un estilo cambia, como variables de CSS. Los
 * valores por defecto están en `skin.css`; estos, los de base, tienen que
 * coincidir con aquellos.
 */
export const DEFAULT_COLORS = {
  panel: '#232a36',
  text: '#f4f6fa',
  accent: '#c9952a',
  highlight: '#ffd84a',
  good: '#4f9a55',
  danger: '#b0493f',
  border: '#4a566b',
};
type ColorKey = keyof typeof DEFAULT_COLORS;

/** Los tonos que salen de los de base: de cuáles, y cómo. Así basta con elegir unos pocos. */
const DERIVED: Record<string, { from: ColorKey[]; make(colors: Record<ColorKey, string>): string }> = {
  '--page': { from: ['panel'], make: ({ panel }) => mix(panel, '#000000', 0.7) },
  '--overlay': { from: ['panel'], make: ({ panel }) => `${panel}e6` },
  '--raised': { from: ['panel', 'text'], make: ({ panel, text }) => mix(text, panel, 0.08) },
  '--selected': { from: ['panel', 'text'], make: ({ panel, text }) => mix(text, panel, 0.18) },
  '--selected-border': { from: ['text'], make: ({ text }) => text },
  '--muted': { from: ['panel', 'text'], make: ({ panel, text }) => mix(text, panel, 0.7) },
  '--soft': { from: ['panel', 'text'], make: ({ panel, text }) => mix(text, panel, 0.8) },
  '--accent-fill': { from: ['panel', 'accent'], make: ({ panel, accent }) => mix(accent, panel, 0.4) },
  '--accent-hover': { from: ['panel', 'accent'], make: ({ panel, accent }) => mix(accent, panel, 0.5) },
  '--good-fill': { from: ['panel', 'good'], make: ({ panel, good }) => mix(good, panel, 0.4) },
  '--danger-fill': { from: ['panel', 'danger'], make: ({ panel, danger }) => mix(danger, panel, 0.4) },
};

const COLOR_KEYS = Object.keys(DEFAULT_COLORS) as ColorKey[];

/** Todas las que puede cambiar un estilo. */
export const SKIN_VARIABLES: string[] = [...COLOR_KEYS.map((key) => `--${key}`), ...Object.keys(DERIVED), '--font', '--radius'];

/** El nombre con el que se carga la letra de un estilo. */
export const fontFamily = ({ id }: ArtPack): string => `estilo-${id.replace(/["\\]/g, '')}`;

/** Solo lo que el estilo cambia. Un color mal escrito se salta. */
export function uiVariables(pack: ArtPack): Record<string, string> {
  const { colors = {}, font, fontFile, radius } = pack.ui ?? {};
  const own = COLOR_KEYS.filter((key) => isHex(colors[key]));
  const palette = { ...DEFAULT_COLORS };
  for (const key of own) palette[key] = longHex(colors[key]!);

  const variables: Record<string, string> = {};
  for (const key of own) variables[`--${key}`] = palette[key];
  for (const [name, { from, make }] of Object.entries(DERIVED)) {
    if (from.some((key) => own.includes(key))) variables[name] = make(palette);
  }
  if (fontFile !== undefined) variables['--font'] = `"${fontFamily(pack)}", ${font ?? 'system-ui, sans-serif'}`;
  else if (font !== undefined) variables['--font'] = font;
  if (radius !== undefined) variables['--radius'] = `${radius}px`;
  return variables;
}

/** Viste un elemento y lo que tiene dentro, y le quita lo que quedara del estilo anterior. */
export function applySkin(target: HTMLElement, pack: ArtPack): void {
  const variables = uiVariables(pack);
  for (const name of SKIN_VARIABLES) {
    if (name in variables) target.style.setProperty(name, variables[name]!);
    else target.style.removeProperty(name);
  }
}

/** Carga la letra del estilo, si trae una. Si falla se usa la del sistema. */
export async function loadFont(folder: string, pack: ArtPack): Promise<void> {
  const file = pack.ui?.fontFile;
  const family = fontFamily(pack);
  if (file === undefined || [...document.fonts].some((font) => font.family.replace(/"/g, '') === family)) return;
  const font = new FontFace(family, `url(${JSON.stringify(`${folder}/${file}`)})`);
  document.fonts.add(font);
  await font.load().catch(() => console.warn(`[arte] ${folder} · ui.fontFile: no se ha podido cargar «${file}»: se usa la letra del sistema.`));
}
