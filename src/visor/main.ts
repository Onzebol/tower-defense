import { SoundPlayer } from '../engine/audio/player';
import { STEP, type Game } from '../engine/core/game';
import type { GameDefinition } from '../engine/core/types';
import { fetchImage, loadArt, SHAPES_PACK, type ArtPack, type LoadedArt, type SpriteDef } from '../engine/render/art';
import { artChoices, chooseArt } from '../engine/render/look';
import { Renderer } from '../engine/render/renderer';
import { button, element } from '../engine/ui/dom';
import { fetchJson, loadGames } from '../engine/ui/loadGames';
import { StepLoop } from '../engine/ui/loop';
import type { ImageFile } from '../../scripts/imagenes.mjs';
import { imageUses, labelOf, missingArt, soundList, type ImageUse } from './inventory';
import { AIMS, Closeup, CLOSEUP_SIZE, DIRECTIONS, startShowcase, TowerCloseup, type Direction } from './showcase';
import './visor.css';

/** Visor local de animaciones e imágenes. Se abre con `npm run visor`; no entra en la compilación. */

const SPEEDS = [0.1, 0.25, 0.5, 1, 2];
/** Pasos de cada pulsación de «Avanzar»: 0,05 segundos. */
const NUDGE = 3;
/** Lado de una casilla en los primeros planos, en píxeles CSS. */
const CLOSEUP_CELL = 112;
const VIEWS = { derecha: undefined, izquierda: undefined, abajo: 'down', arriba: 'up' } as const;

/** Para la meta y la entrada: el pintor siempre dibuja la meta, y aquí taparía a los enemigos. */
const OFFSTAGE: SpriteDef = { shape: 'circle', offset: [-1000, -1000] };

/** Algo que se mueve en la página. */
interface Scene {
  step(dt: number): void;
  renderer: Renderer;
  resize(): void;
}

const root = document.querySelector<HTMLElement>('#visor')!;
const loaded = await loadGames(fetchJson);
const files = (await fetchJson('/visor/imagenes.json').catch(() => null)) as ImageFile[] | null;

/** Aquí suena siempre, aunque en el juego se haya quitado el sonido. */
const sound = new SoundPlayer({ value: false });
const playback = { paused: false, speed: 1 };
const loop = new StepLoop();
let scenes: Scene[] = [];
/** Cada vez que se elige un juego o un aspecto; si llega otra mientras se carga, la primera se abandona. */
let visit = 0;
let last = performance.now();

const params = new URLSearchParams(location.search);
let gameId = loaded.games.find(({ id }) => id === params.get('game'))?.id ?? loaded.games[0]?.id;
let artId = params.get('art');

const content = element('main', 'visor-content');
const dialog = createDialog();
const bar = element('header', 'visor-bar');
root.append(bar, content, dialog.node);
await show();
requestAnimationFrame(tick);
window.addEventListener('resize', () => scenes.forEach((scene) => scene.resize()));

function tick(now: number): void {
  const steps = loop.steps((now - last) / 1000, playback);
  last = now;
  advance(steps);
  requestAnimationFrame(tick);
}
function advance(steps: number): void {
  for (const scene of scenes) {
    for (let i = 0; i < steps; i++) scene.step(STEP);
    scene.renderer.render();
  }
}

async function show(): Promise<void> {
  const current = ++visit;
  const def = loaded.games.find(({ id }) => id === gameId);
  const problems = loaded.failures.flatMap(({ id, problems }) => problems.map((text) => `${id}: ${text}`));
  if (!def) {
    content.replaceChildren(problemList(problems.length > 0 ? problems : ['No hay ningún juego en public/games/index.json.']));
    return;
  }
  const packs = loaded.art[def.id] ?? [];
  artId = chooseArt(packs, artId).id;
  const folder = `games/${def.id}/art/${artId}`;
  const art: LoadedArt =
    artId === SHAPES_PACK.id ? { pack: SHAPES_PACK, images: new Map(), problems: [] } : await loadArt(folder, def, fetchJson, fetchImage);
  if (current !== visit) return;

  history.replaceState(null, '', `?${new URLSearchParams({ game: def.id, art: artId })}`);
  scenes = [];
  bar.replaceChildren(...controls(def, artChoices(packs)));
  content.replaceChildren(
    ...problemList([...problems, ...art.problems.map(({ where, message }) => `${where}: ${message}`)]).childNodes,
    section('En movimiento', 'Una partida de verdad: todos dan vueltas y todas las torres disparan. Nadie muere.', track(def, art)),
    section('Enemigos de cerca', 'Andan en el sitio, a la velocidad que llevan en el juego.', ...closeups(def, art)),
    section('Torres de cerca', 'Disparan a su cadencia, sin proyectiles. Las que apuntan salen en sus ocho direcciones.', ...towerCloseups(def, art)),
    section('Sonidos', 'Toca uno para oírlo.', sounds(def, art)),
    ...imageSections(def, art, folder),
  );
  scenes.forEach((scene) => scene.resize());
  // En pausa también se ve lo que se acaba de elegir.
  advance(1);
}

function controls(def: GameDefinition, looks: string[]): HTMLElement[] {
  const pause = button('visor-button', () => {
    playback.paused = !playback.paused;
    refresh();
  });
  const refresh = (): void => {
    pause.textContent = playback.paused ? 'Reanudar' : 'Pausa';
  };
  refresh();
  const nudge = button(
    'visor-button',
    () => {
      playback.paused = true;
      refresh();
      advance(NUDGE);
    },
    'Avanzar 0,05 s',
  );
  const games = loaded.games.map(({ id, name }) => [id, name] as const);
  return [
    element('h1', '', 'Visor de arte'),
    select('Juego', games, def.id, (id) => {
      gameId = id;
      artId = null;
      void show();
    }),
    select('Aspecto', looks.map((id) => [id, id] as const), artId!, (id) => {
      artId = id;
      void show();
    }),
    select('Velocidad', SPEEDS.map((speed) => [String(speed), `×${String(speed).replace('.', ',')}`] as const), String(playback.speed), (speed) => {
      playback.speed = Number(speed);
    }),
    pause,
    nudge,
  ];
}

function select(label: string, options: (readonly [value: string, text: string])[], value: string, onChange: (value: string) => void): HTMLElement {
  const wrapper = element('label', 'visor-select');
  const control = element('select');
  for (const [id, text] of options) control.append(new Option(text, id, id === value, id === value));
  control.addEventListener('change', () => onChange(control.value));
  wrapper.append(element('span', '', label), control);
  return wrapper;
}

function track(def: GameDefinition, art: LoadedArt): HTMLElement {
  const game = startShowcase(def);
  const canvas = element('canvas', 'visor-track');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Circuito con todos los enemigos y todas las torres');
  addScene(game, (dt) => game.step(dt), canvas, art, () => canvas.clientWidth);
  return canvas;
}

function closeups(def: GameDefinition, art: LoadedArt): HTMLElement[] {
  return Object.entries(def.enemies).map(([id, { name, speed }]) => {
    const card = element('article', 'visor-enemy');
    const { frames = 1, stride = 1 } = art.pack.enemies?.[id] ?? {};
    const facts = [`${decimal(speed)} casillas/s`];
    if (frames > 1) facts.push(`${frames} fotogramas cada ${decimal(stride)} casillas`);
    const heading = element('div', 'visor-heading');
    heading.append(element('h3', '', name), element('p', '', facts.join(' · ')));
    const views = element('div', 'visor-views');
    for (const [label, direction] of Object.entries(DIRECTIONS) as [keyof typeof DIRECTIONS, Direction][]) {
      const closeup = new Closeup(def, id, direction);
      const figure = element('figure');
      const window = element('div', 'visor-window');
      const canvas = element('canvas');
      window.append(canvas);
      const key = VIEWS[label];
      const borrowed = key !== undefined && art.pack.enemies?.[id] !== undefined && art.pack.enemies[id][key] === undefined;
      figure.append(window, element('figcaption', '', `Hacia ${key ? '' : 'la '}${label}${borrowed ? ' (usa el de perfil)' : ''}`));
      views.append(figure);
      addScene(closeup.game, (dt) => closeup.step(dt), canvas, art, () => CLOSEUP_CELL * CLOSEUP_SIZE);
    }
    card.append(heading, views);
    return card;
  });
}

function towerCloseups(def: GameDefinition, art: LoadedArt): HTMLElement[] {
  return Object.entries(def.towers).map(([id, { name, cooldown }]) => {
    const card = element('article', 'visor-enemy');
    const heading = element('div', 'visor-heading');
    heading.append(element('h3', '', name), element('p', '', `Un disparo cada ${decimal(cooldown)} s`));
    const views = element('div', 'visor-views');
    const turns = art.pack.towers?.[id]?.turret !== undefined;
    for (const [label, aim] of Object.entries(AIMS) as [string, Direction][]) {
      if (!turns && aim !== AIMS.abajo) continue;
      const closeup = new TowerCloseup(def, id, aim);
      const figure = element('figure');
      const window = element('div', 'visor-window visor-tower');
      const canvas = element('canvas');
      window.append(canvas);
      figure.append(window, element('figcaption', '', turns ? `Hacia ${label}` : 'No gira ni tiene animación'));
      views.append(figure);
      addScene(closeup.game, (dt) => closeup.step(dt), canvas, art, () => CLOSEUP_CELL * CLOSEUP_SIZE);
    }
    card.append(heading, views);
    return card;
  });
}

function sounds(def: GameDefinition, { pack }: LoadedArt): HTMLElement {
  const node = element('div', 'visor-sounds');
  node.append(...soundList(def).map(({ label, cue }) => button('visor-button', () => sound.play(pack, cue), label)));
  return node;
}

function addScene(game: Game, step: (dt: number) => void, canvas: HTMLCanvasElement, art: LoadedArt, width: () => number): void {
  const pack: ArtPack = { ...art.pack, goal: OFFSTAGE, spawn: OFFSTAGE };
  const renderer = new Renderer(canvas, game, { ...art, pack });
  scenes.push({ step, renderer, resize: () => renderer.resize(width(), width(), devicePixelRatio) });
}

function imageSections(def: GameDefinition, art: LoadedArt, folder: string): HTMLElement[] {
  const uses = new Map<string, ImageUse[]>();
  for (const use of imageUses(art.pack)) uses.set(use.file, [...(uses.get(use.file) ?? []), use]);
  const sizes = new Map(files?.map(({ path, bytes }) => [path, bytes]));
  const packPath = `public/${folder}/`;
  const names = new Set([...uses.keys(), ...[...sizes.keys()].filter((path) => path.startsWith(packPath)).map((path) => path.slice(packPath.length))]);
  const cards = [...names].sort().map((name) => {
    const used = uses.get(name) ?? [];
    return imageCard({
      url: `/${folder}/${name}`,
      name,
      bytes: sizes.get(packPath + name),
      frames: Math.max(1, ...used.map(({ frames }) => frames)),
      angles: Math.max(1, ...used.map(({ angles }) => angles)),
      notes: used.length > 0 ? used.map(({ where }) => labelOf(where, def)) : ['Sin usar'],
    });
  });
  const originals = (files ?? []).filter(({ path }) => path.startsWith(`arte-original/${def.id}/`));
  const missing = missingArt(def, art.pack).map((where) => labelOf(where, def));

  const sections = [];
  if (missing.length > 0) {
    const list = element('ul', 'visor-missing');
    list.append(...missing.map((text) => element('li', '', text)));
    sections.push(section('Sin dibujo todavía', 'Se pintan con una forma o con otra vista.', list));
  }
  if (cards.length > 0) sections.push(section('Imágenes del aspecto', 'Toca una para verla en grande.', grid(cards)));
  if (originals.length > 0) {
    const sheets = originals.map(({ path, bytes }) =>
      imageCard({ url: `/${path}`, name: path.split('/').at(-1)!, bytes, frames: 1, angles: 1, notes: [] }),
    );
    sections.push(section('Hojas originales', 'Tal como salieron del generador, antes de recortarlas.', grid(sheets)));
  }
  if (!files) sections.push(problemList(['Falta la lista de imágenes: abre el visor con «npm run visor».']));
  return sections;
}

interface CardData {
  url: string;
  name: string;
  bytes: number | undefined;
  frames: number;
  angles: number;
  notes: string[];
}

function imageCard({ url, name, bytes, frames, angles, notes }: CardData): HTMLElement {
  const card = button('visor-image', () => dialog.open(url, name, frames, angles));
  const facts = element('span', 'visor-facts');
  const image = picture(url, frames, angles, (width, height) => {
    const count = angles > 1 ? `${angles} ángulos y ${frames} fotogramas` : `${frames} fotogramas`;
    const size = frames * angles > 1 ? `${count} de ${width / frames}×${height / angles}` : `${width}×${height}`;
    facts.textContent = [size, ...(bytes === undefined ? [] : [`${Math.ceil(bytes / 1024)} KB`])].join(' · ');
  });
  image.addEventListener('error', () => (facts.textContent = 'No se ha podido cargar.'), true);
  card.append(image, element('strong', '', name), facts, ...notes.map((note) => element('span', 'visor-note', note)));
  return card;
}

/** Una imagen sobre cuadros, con una raya entre fotogramas. */
function picture(url: string, frames: number, angles: number, onLoad?: (width: number, height: number) => void): HTMLElement {
  const box = element('span', 'visor-picture');
  const image = element('img');
  image.alt = '';
  image.addEventListener('load', () => onLoad?.(image.naturalWidth, image.naturalHeight));
  image.src = url;
  const holder = element('span', 'visor-strip');
  holder.append(image);
  for (let i = 1; i < frames; i++) {
    const line = element('i');
    line.style.left = `${(i * 100) / frames}%`;
    holder.append(line);
  }
  for (let i = 1; i < angles; i++) {
    const line = element('i', 'visor-row');
    line.style.top = `${(i * 100) / angles}%`;
    holder.append(line);
  }
  box.append(holder);
  return box;
}

function createDialog(): { node: HTMLElement; open(url: string, name: string, frames: number, angles: number): void } {
  const node = element('dialog', 'visor-dialog');
  node.addEventListener('click', ({ target }) => {
    if (target === node) node.close();
  });
  return {
    node,
    open(url, name, frames, angles) {
      const head = element('div', 'visor-heading');
      head.append(element('h2', '', name), button('visor-button', () => node.close(), 'Cerrar'));
      node.replaceChildren(head, picture(url, frames, angles));
      node.showModal();
    },
  };
}

function section(title: string, text: string, ...children: HTMLElement[]): HTMLElement {
  const node = element('section', 'visor-section');
  node.append(element('h2', '', title), element('p', '', text), ...children);
  return node;
}

function grid(cards: HTMLElement[]): HTMLElement {
  const node = element('div', 'visor-grid');
  node.append(...cards);
  return node;
}

function problemList(problems: string[]): HTMLElement {
  const box = element('div');
  if (problems.length === 0) return box;
  const list = element('ul', 'visor-problems');
  list.append(...problems.map((text) => element('li', '', text)));
  box.append(list);
  return box;
}

function decimal(value: number): string {
  return value.toLocaleString('es');
}
