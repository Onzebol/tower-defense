import type { HtmlTagDescriptor } from 'vite';
import { Checker, isObject, type Problem } from '../engine/core/validate';
import { isHex } from '../engine/render/colors';
import { checkStrings, type Strings } from '../engine/strings';

/** `app.json`: quién es la aplicación. De ahí salen el título, los iconos y los datos para instalarla. */
export interface AppConfig {
  name: string;
  /** El de debajo del icono. Por defecto, `name`. */
  shortName?: string;
  description: string;
  /** Idioma de los textos. Por defecto, `es`. */
  lang?: string;
  /** Fondo mientras se abre, y color de la barra del navegador. */
  color: string;
  icon?: {
    /** Un dibujo de `public/`. Sin él se dibuja una torre. */
    image?: string;
    /** Del centro y del borde. */
    background?: [string, string];
    /** Parte del icono que ocupa el dibujo, hasta 1. */
    size?: number;
  };
  /** Cambios en los textos de la interfaz: ver `STRINGS`. */
  texts?: Strings;
}

export function validateApp(input: unknown): Problem[] {
  const check = new Checker();
  if (!isObject(input)) {
    check.error('(raíz)', 'debe ser un objeto.');
    return check.problems;
  }
  check.text(input, 'name', '');
  check.text(input, 'description', '');
  if (!isHex(input.color)) check.expected('color', input.color, 'un color como `#1a2b3c`');
  for (const key of ['shortName', 'lang']) check.text(input, key, '', { optional: true });
  const { icon } = input;
  if (icon !== undefined && check.object(icon, 'icon')) {
    check.text(icon, 'image', 'icon', { optional: true });
    const { background } = icon;
    if (background !== undefined && !(Array.isArray(background) && background.length === 2 && background.every(isHex))) {
      check.expected('icon.background', background, 'una lista con dos colores como `#1a2b3c`');
    }
    const size = check.number(icon, 'size', 'icon', { above: 0, optional: true });
    if (size !== undefined && size > 1) check.error('icon.size', 'debe ser 1 como mucho.');
  }
  if (input.texts !== undefined) checkStrings(input.texts, 'texts', check);
  return check.problems;
}

interface ManifestIcon {
  src: string;
  sizes: string;
  type: 'image/png';
  purpose?: 'maskable';
}

export function manifestOf({ name, shortName = name, description, lang = 'es', color }: AppConfig) {
  const icon = (file: string, size: number): ManifestIcon => ({ src: `iconos/${file}.png`, sizes: `${size}x${size}`, type: 'image/png' });
  return {
    name,
    short_name: shortName,
    description,
    lang,
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: color,
    theme_color: color,
    categories: ['games'],
    icons: [icon('icono-192', 192), icon('icono-512', 512), { ...icon('icono-recortable-512', 512), purpose: 'maskable' as const }],
  };
}

const escapeHtml = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function headTags({ name, description, color }: AppConfig): HtmlTagDescriptor[] {
  const link = (rel: string, href: string, attrs = {}): HtmlTagDescriptor => ({ tag: 'link', attrs: { rel, href, ...attrs }, injectTo: 'head' });
  return [
    { tag: 'title', children: escapeHtml(name), injectTo: 'head' },
    { tag: 'meta', attrs: { name: 'description', content: description }, injectTo: 'head' },
    { tag: 'meta', attrs: { name: 'theme-color', content: color }, injectTo: 'head' },
    link('manifest', './manifest.webmanifest'),
    link('icon', './iconos/icono-192.png', { type: 'image/png' }),
    link('apple-touch-icon', './iconos/icono-apple-180.png'),
  ];
}
