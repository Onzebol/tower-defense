import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { headTags, manifestOf, validateApp, type AppConfig } from '../../src/pwa/identity';
import { drawIcons } from '../../src/pwa/icons';

const publicFolder = fileURLToPath(new URL('../../public/', import.meta.url));
const app: AppConfig = { name: 'Base <Lunar>', description: 'Defiende "la base".', color: '#102030' };

describe('la identidad de la aplicación', () => {
  it('la de este repo es válida y su dibujo existe', () => {
    const own = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8')) as AppConfig;
    expect(validateApp(own).filter(({ level }) => level === 'error')).toEqual([]);
    if (own.icon?.image) expect(existsSync(publicFolder + own.icon.image)).toBe(true);
  });

  it('da los datos de instalación', () => {
    const manifest = manifestOf(app);
    expect(manifest).toMatchObject({
      name: 'Base <Lunar>',
      short_name: 'Base <Lunar>',
      description: 'Defiende "la base".',
      lang: 'es',
      start_url: './',
      scope: './',
      display: 'standalone',
      theme_color: '#102030',
      background_color: '#102030',
    });
    expect(manifest.icons.map(({ sizes }) => sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifest.icons.some(({ purpose }) => purpose === 'maskable')).toBe(true);
    expect(manifestOf({ ...app, shortName: 'Base' }).short_name).toBe('Base');
  });

  it('y la cabecera de la página', () => {
    const tags = headTags(app);
    expect(tags.find(({ tag }) => tag === 'title')?.children).toBe('Base &lt;Lunar&gt;');
    expect(tags.find(({ attrs }) => attrs?.name === 'theme-color')?.attrs?.content).toBe('#102030');
    expect(tags.find(({ attrs }) => attrs?.rel === 'manifest')?.attrs?.href).toBe('./manifest.webmanifest');
  });

  it('señala lo que falta o está mal', () => {
    const where = (input: unknown) => validateApp(input).map((problem) => problem.where);
    expect(where({})).toEqual(['name', 'description', 'color']);
    expect(where({ ...app, color: 'azul', icon: { background: ['#fff'], size: 2 }, texts: { nada: 'x' } })).toEqual([
      'color',
      'icon.background',
      'icon.size',
      'texts.nada',
    ]);
    expect(where(3)).toEqual(['(raíz)']);
  });
});

it('los iconos salen a su tamaño, con dibujo o sin él', async () => {
  const icons = await drawIcons(app, publicFolder);
  for (const { src, sizes } of manifestOf(app).icons) {
    const png = icons.get(src)!;
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, src).toBe(sizes);
  }
  expect(icons.has('iconos/icono-apple-180.png')).toBe(true);
  await expect(drawIcons({ ...app, icon: { image: 'no-existe.png' } }, publicFolder)).rejects.toThrow('icon.image');
});
