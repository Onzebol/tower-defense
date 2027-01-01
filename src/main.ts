import appJson from '../app.json';
import { listenCues } from './engine/audio/cues';
import { Muted, SoundPlayer } from './engine/audio/player';
import { findDifficulty, withDifficulty } from './engine/core/difficulty';
import { withEndless } from './engine/core/endless';
import { Game, STEP } from './engine/core/game';
import { CATALOG, mechanicsCheck, type MechanicSettings } from './engine/core/mechanics';
import { affordable, perksCost, withPerks, type Owned } from './engine/core/perks';
import type { GameDefinition } from './engine/core/types';
import { starResult } from './engine/core/stars';
import { validateGame } from './engine/core/validate';
import { fetchImage, loadArt, loadPack, SHAPES_PACK, type ArtPack, type LoadedArt } from './engine/render/art';
import { chooseArt } from './engine/render/look';
import { createSay, type Say } from './engine/strings';
import { FrameMeter, heavyGame } from './engine/ui/benchmark';
import { element } from './engine/ui/dom';
import { fetchJson, loadGames } from './engine/ui/loadGames';
import { StepLoop } from './engine/ui/loop';
import { mechanicsChoice, type MechanicsChange } from './engine/ui/mechanicsChoice';
import { createMenu } from './engine/ui/menu';
import { parseParams, perksUrl, playUrl } from './engine/ui/params';
import { OwnedPerks, starsEarned } from './engine/ui/perks';
import { createPerksScreen } from './engine/ui/perksScreen';
import { PlayScreen, type WinOffer } from './engine/ui/playScreen';
import { afterWin, campaignSteps, ChosenDifficulty, endlessOpen, marksKey, Progress, Records } from './engine/ui/progress';
import { applySkin, loadFont } from './engine/ui/skin';
import { withTexts } from './engine/ui/texts';
import { createAppPanel } from './pwa/app';
import type { AppConfig } from './pwa/identity';
import './engine/ui/skin.css';
import './main.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Falta el elemento #app en index.html.');

const config = appJson as unknown as AppConfig;
const sayFor = (pack?: ArtPack): Say => createSay(config.texts, pack?.texts?.ui);

// Antes de esperar a nada: el navegador puede ofrecer la instalación enseguida.
const appPanel = createAppPanel(sayFor());
const loaded = await loadGames(fetchJson);
const progress = new Progress(() => localStorage);
const records = new Records(() => localStorage);
const chosenDifficulty = new ChosenDifficulty(() => localStorage);
const sound = new SoundPlayer(new Muted(() => localStorage));
const ownedPerks = new OwnedPerks(() => localStorage);
let closeScreen = (): void => {};
/** Cada visita a una dirección; si llega otra mientras se cargaba el arte, la primera se abandona. */
let visit = 0;
/** Aspecto elegido en el menú para cada juego. */
const chosenArt = new Map<string, string>();
/** Mecánicas cambiadas en cada juego: se conservan al volver al menú. */
const chosenMechanics = new Map<string, MechanicsChange>();
const artLoads = new Map<string, Promise<LoadedArt>>();

/** Enseña lo que pide la URL: una partida o el menú. */
async function route(): Promise<void> {
  closeScreen();
  closeScreen = () => {};
  const current = ++visit;
  const params = parseParams(location.search);
  const def = loaded.games.find(({ id }) => id === params.game);
  // Con el juego solo, se abre su primer nivel.
  const level = def?.levels.find(({ id }) => params.level === null || id === params.level);
  // Al medir se juega cualquiera: no es una partida de verdad.
  const measuring = new URLSearchParams(location.search).has('medir');
  const free = params.free || measuring;
  const closed = def && level && campaignSteps(def, progress.of(def.id), free).find((step) => step.level === level && step.state === 'closed');
  if (def?.perks && params.perks) return openPerks(def, params.free, params.art, current);
  const choice = def && mechanicsChoice(def, CATALOG, params);
  const broken = choice?.changed ? validateGame(def, [mechanicsCheck(CATALOG, choice.overrides)]).find((problem) => problem.level === 'error') : undefined;
  if (def && choice) chosenMechanics.set(def.id, { on: choice.on, off: choice.off });
  const endless = params.endless && !measuring && def?.endless !== undefined;
  const endlessClosed = endless && level && !closed && !endlessOpen(def, progress.of(def.id), level.id, free) ? level : undefined;
  if (def && level && choice && !closed && !endlessClosed && !broken) {
    const { id, missing } = chooseArt(loaded.art[def.id] ?? [], params.art);
    chosenArt.set(def.id, id);
    const asked = findDifficulty(def, params.difficulty);
    if (asked && !measuring) chosenDifficulty.set(def.id, asked.id);
    // Las medidas se comparan entre sí: siempre con la misma.
    const difficulty = measuring ? undefined : chosenDifficulty.of(def)?.id;
    const art = await artOf(def, id);
    if (current !== visit) return;
    const say = sayFor(art.pack);
    let notice: string | undefined;
    if (choice.changed) notice = say('trial');
    if (choice.unknown.length > 0) notice = say('missingMechanics', { ids: choice.unknown.join(', ') });
    if (missing) notice = say('missingLook', { look: params.art!, used: id });
    if (art.problems.some((problem) => problem.level === 'error')) notice = say('brokenLook', { look: id });
    applySkin(document.documentElement, art.pack);
    const perks = measuring ? {} : perksOf(def, free).owned;
    const base = endless ? withEndless(def) : def;
    return play(withTexts(withPerks(withDifficulty(base, difficulty), perks), art.pack), level.id, art, say, { notice, difficulty, free, overrides: choice.changed ? choice.overrides : undefined });
  }

  const packs = await packsLoaded();
  if (current !== visit) return;
  applySkin(document.documentElement, SHAPES_PACK);

  let notice: string | undefined;
  const locked = closed ? closed.after! : endlessClosed;
  if (def && locked) {
    const dressed = withTexts(def, packs.get(`${def.id}/${currentArt(def.id)}`) ?? SHAPES_PACK);
    notice = sayFor()(closed ? 'closedLevel' : 'endlessClosed', { level: dressed.levels.find(({ id }) => id === locked.id)!.name });
  } else if (broken) notice = sayFor()('brokenMechanics', { problem: `${broken.where}: ${broken.message}` });
  else if (params.game !== null) notice = sayFor()('missingGame');
  const menu = createMenu(loaded, {
    title: config.name,
    sayFor,
    sound,
    ...(notice !== undefined && { notice }),
    panel: appPanel,
    artOf: currentArt,
    packOf: (gameId, art) => packs.get(`${gameId}/${art}`) ?? { ...SHAPES_PACK, name: sayFor()('shapes') },
    onArt: (gameId, art) => chosenArt.set(gameId, art),
    mechanicsOf: (gameId) => chosenMechanics.get(gameId) ?? { on: [], off: [] },
    onMechanics: (gameId, change) => chosenMechanics.set(gameId, change),
    beatenOf: (gameId) => progress.of(gameId),
    starsOf: (gameId) => progress.starsOf(gameId, marksKey(gameOf(gameId)!, difficultyOf(gameId))),
    difficultyOf,
    onDifficulty: (gameId, id) => chosenDifficulty.set(gameId, id),
    perksLeftOf: (gameId) => {
      const game = gameOf(gameId)!;
      if (!game.perks) return undefined;
      const { owned, stars } = perksOf(game, params.free);
      return stars - perksCost(game, owned);
    },
    onPerks: (gameId) => goTo(perksUrl(gameId, { art: (loaded.art[gameId] ?? []).length > 0 ? currentArt(gameId) : undefined, free: params.free })),
    recordOf: (gameId, levelId) => records.of(ownKey(gameId, params.free), levelId, marksKey(gameOf(gameId)!, difficultyOf(gameId))),
    onEndless: (gameId, levelId) => goToLevel(gameId, levelId, true),
    free: params.free,
    onPlay: (gameId, levelId) => goToLevel(gameId, levelId),
  });
  app!.append(menu);
  closeScreen = () => menu.remove();
}

const gameOf = (gameId: string): GameDefinition | undefined => loaded.games.find(({ id }) => id === gameId);

const difficultyOf = (gameId: string): string | undefined => {
  const def = gameOf(gameId);
  return def && chosenDifficulty.of(def)?.id;
};

/** Con `&libre` se juega con todas las estrellas, y aparte: ni las mejoras ni los récords tocan los de verdad. */
const ownKey = (gameId: string, free: boolean): string => (free ? `${gameId}/libre` : gameId);

/** Las mejoras que se tienen y se pueden pagar, y las estrellas para hacerlo. */
function perksOf(def: GameDefinition, free: boolean): { owned: Owned; stars: number } {
  const { won, total } = starsEarned(def, progress);
  const stars = free ? total : won;
  return { owned: affordable(def, ownedPerks.of(ownKey(def.id, free)), stars), stars };
}

async function openPerks(def: GameDefinition, free: boolean, art: string | null, current: number): Promise<void> {
  const packs = await packsLoaded();
  if (current !== visit) return;
  if (art !== null) chosenArt.set(def.id, chooseArt(loaded.art[def.id] ?? [], art).id);
  const pack = packs.get(`${def.id}/${currentArt(def.id)}`) ?? SHAPES_PACK;
  applySkin(document.documentElement, pack);
  const screen = createPerksScreen(withTexts(def, pack), {
    say: sayFor(pack),
    ...perksOf(def, free),
    onChange: (owned) => ownedPerks.set(ownKey(def.id, free), owned),
    onBack: goToMenu,
  });
  app!.append(screen);
  scrollTo(0, 0);
  closeScreen = () => screen.remove();
}

const goToMenu = (): void => goTo(location.pathname + (parseParams(location.search).free ? '?libre' : ''));

/** Abre un nivel con el aspecto, la dificultad y las mecánicas elegidos para ese juego. */
function goToLevel(gameId: string, levelId: string, endless = false): void {
  const packs = loaded.art[gameId] ?? [];
  goTo(playUrl(gameId, levelId, { art: packs.length > 0 ? currentArt(gameId) : undefined, difficulty: difficultyOf(gameId), free: parseParams(location.search).free, endless, ...chosenMechanics.get(gameId) }));
}

/** Apunta la victoria y dice qué viene después. Con las mecánicas cambiadas, una campaña no avanza. */
function win(def: GameDefinition, game: Game, say: Say, trial: boolean, difficulty: string | undefined): WinOffer {
  const levelId = game.level.id;
  if (def.campaign && trial) return { text: say('trialWon') };
  const stars = def.stars && !trial ? starResult(def.stars, game.lives, game.def.rules.startingLives) : undefined;
  if (def.campaign || stars) progress.win(def.id, levelId, stars?.won, marksKey(def, difficulty));
  const { next, complete } = afterWin(def, progress.of(def.id), levelId);
  if (!next) return { stars, ...(complete && { text: say('campaignDone') }) };
  const { name: level, difficulty: tag } = next;
  const text = tag ? say('nextUpDifficulty', { level, difficulty: tag.toLowerCase() }) : say('nextUp', { level });
  return { stars, text, onNext: () => goToLevel(def.id, next.id) };
}

let packLoads: Promise<Map<string, ArtPack>> | null = null;

/** Todos los estilos de todos los juegos, sin imágenes: es lo que necesita el menú. */
function packsLoaded(): Promise<Map<string, ArtPack>> {
  packLoads ??= Promise.all(
    loaded.games.flatMap((def) =>
      (loaded.art[def.id] ?? []).map(async (id): Promise<[string, ArtPack]> => {
        const folder = `games/${def.id}/art/${id}`;
        const { pack } = await loadPack(folder, def, fetchJson);
        void loadFont(folder, pack);
        // Uno que no sirve se juega con formas, pero sigue en la lista con su nombre de carpeta.
        return [`${def.id}/${id}`, pack === SHAPES_PACK ? { id, name: id } : pack];
      }),
    ),
  ).then((entries) => new Map(entries));
  return packLoads;
}

const currentArt = (gameId: string): string => chooseArt(loaded.art[gameId] ?? [], chosenArt.get(gameId) ?? null).id;

/** El arte de un juego. Se carga una vez, y lo que falte se detalla en la consola. */
function artOf(def: GameDefinition, id: string): Promise<LoadedArt> {
  if (id === SHAPES_PACK.id) return Promise.resolve({ pack: SHAPES_PACK, images: new Map(), problems: [] });
  const folder = `games/${def.id}/art/${id}`;
  let load = artLoads.get(folder);
  if (!load) {
    load = loadArt(folder, def, fetchJson, fetchImage).then(async (art) => {
      await loadFont(folder, art.pack);
      for (const { where, message } of art.problems) console.warn(`[arte] ${folder} · ${where}: ${message}`);
      return art;
    });
    artLoads.set(folder, load);
  }
  return load;
}

/** Cada pantalla tiene su dirección: «atrás» en el móvil vuelve al menú en vez de salir. */
function goTo(url: string): void {
  history.pushState(null, '', url);
  void route();
}

function play(def: GameDefinition, levelId: string, art: LoadedArt, say: Say, { notice, difficulty, free, overrides }: { notice: string | undefined; difficulty: string | undefined; free: boolean; overrides: MechanicSettings | undefined }): void {
  const measuring = new URLSearchParams(location.search).has('medir');
  const game = measuring ? heavyGame(def, levelId) : new Game(def, levelId, { say, ...(overrides && { mechanics: overrides }) });
  const { endless } = game.level;
  // El de antes de empezar: durante la partida se va superando.
  const counts = endless && !overrides;
  const mine = [ownKey(def.id, free), levelId] as const;
  const key = marksKey(def, difficulty);
  const record = counts ? records.of(...mine, key) : undefined;
  if (counts) game.hooks.on('waveStarted', (wave) => records.reach(...mine, wave, key));
  const screen = new PlayScreen(app!, game, {
    art,
    say,
    sound,
    notice,
    difficulty: findDifficulty(def, difficulty)?.name,
    record,
    onRetry: () => void route(),
    onWin: measuring || endless ? undefined : () => win(def, game, say, overrides !== undefined, difficulty),
    onMenu: goToMenu,
  });
  const stopSounds = measuring ? () => {} : listenCues(game, (cue) => sound.play(art.pack, cue));
  const measure = measuring ? startMeasure(game) : null;
  const loop = new StepLoop();
  let last: number | null = null;

  const tick = (now: number): void => {
    if (last !== null) measure?.frame(now - last);
    const steps = loop.steps((now - (last ?? now)) / 1000, screen);
    last = now;
    for (let i = 0; i < steps; i++) game.step(STEP);
    screen.update();
    frame = requestAnimationFrame(tick);
  };
  let frame = requestAnimationFrame(tick);

  // Al volver sigue en pausa: el jugador decide cuándo continuar.
  const pauseIfHidden = (): void => {
    if (document.hidden && !game.finished) screen.paused = true;
  };
  document.addEventListener('visibilitychange', pauseIfHidden);

  closeScreen = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', pauseIfHidden);
    stopSounds();
    measure?.remove();
    screen.destroy();
  };
}

/** Con `&medir` en la dirección: mide 10 s con todos los enemigos en el mapa y enseña el resultado. */
function startMeasure(game: Game): { frame(ms: number): void; remove(): void } {
  const meter = new FrameMeter();
  const label = element('output', 'measure', 'Preparando la medición…');
  app!.append(label);
  let left = 10_000;
  return {
    frame(ms) {
      // Los enemigos tardan unos segundos en salir.
      if (game.time < 8 || left <= 0) return;
      meter.add(ms);
      left -= ms;
      if (left > 0) {
        label.textContent = `Midiendo… ${Math.ceil(left / 1000)} s`;
        return;
      }
      const { fps, slow } = meter.result()!;
      label.textContent = `${fps} fotogramas por segundo · los lentos, ${slow} ms`;
    },
    remove: () => label.remove(),
  };
}

window.addEventListener('popstate', () => void route());
void route();
