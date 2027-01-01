import type { ArtPack } from '../render/art';
import { artChoices } from '../render/look';
import { CATALOG } from '../core/mechanics';
import type { DifficultyDef, GameDefinition } from '../core/types';
import type { Say } from '../strings';
import { button, element } from './dom';
import type { LoadedGames } from './loadGames';
import { mechanicsChoice, mechanicsJson, showsMechanics, toggle, type MechanicsChange } from './mechanicsChoice';
import { campaignSteps, endlessOpen, pendingLevel, starTotal, type CampaignStep } from './progress';
import { applySkin } from './skin';
import { soundButton, type SoundSwitch } from './soundButton';
import { starCount, starRow } from './stars';
import { withTexts } from './texts';
import './menu.css';

export interface MenuOptions {
  title: string;
  /** Los textos de la interfaz, con los cambios de un aspecto si se da. */
  sayFor(pack?: ArtPack): Say;
  /** Aviso que explica por qué se ha acabado aquí. */
  notice?: string;
  sound: SoundSwitch;
  /** Algo que enseñar encima de los juegos. */
  panel?: HTMLElement;
  /** El aspecto elegido en un juego. */
  artOf(gameId: string): string;
  /** Un aspecto de un juego: para su nombre y para vestir el menú. */
  packOf(gameId: string, art: string): ArtPack;
  onArt(gameId: string, art: string): void;
  /** Las mecánicas cambiadas en un juego. */
  mechanicsOf(gameId: string): MechanicsChange;
  onMechanics(gameId: string, change: MechanicsChange): void;
  /** Los niveles superados de un juego, en cualquier dificultad. */
  beatenOf(gameId: string): ReadonlySet<string>;
  /** La mejor marca de cada nivel en la dificultad elegida. */
  starsOf(gameId: string): ReadonlyMap<string, number>;
  /** La dificultad elegida, si el juego tiene varias. */
  difficultyOf(gameId: string): string | undefined;
  onDifficulty(gameId: string, id: string): void;
  /** Las estrellas que quedan para mejoras, si el juego las tiene. */
  perksLeftOf(gameId: string): number | undefined;
  onPerks(gameId: string): void;
  /** La oleada más alta del modo infinito de un mapa, en la dificultad elegida. */
  recordOf(gameId: string, levelId: string): number;
  onEndless(gameId: string, levelId: string): void;
  /** Todos los niveles abiertos, para probar. */
  free: boolean;
  onPlay(gameId: string, levelId: string): void;
}

/** El menú para elegir juego y nivel, y los juegos que no se han podido cargar. */
export function createMenu({ games, art, failures }: LoadedGames, { title, sayFor, notice, sound, panel, artOf, packOf, onArt, mechanicsOf, onMechanics, beatenOf, starsOf, difficultyOf, onDifficulty, perksLeftOf, onPerks, recordOf, onEndless, free, onPlay }: MenuOptions): HTMLElement {
  const menu = element('div', 'menu');
  const head = element('div', 'menu-head');
  head.append(element('h1', '', title), soundButton('menu-button', sound, sayFor()));
  menu.append(head);
  if (notice) {
    const text = element('p', 'menu-notice', notice);
    text.role = 'alert';
    menu.append(text);
  }

  if (panel) menu.append(panel);

  /** Con un solo juego, su estilo viste la página entera. */
  const skinTarget = (card: HTMLElement): HTMLElement => (games.length === 1 ? document.documentElement : card);
  const fill = (card: HTMLElement, def: GameDefinition): void => {
    const pack = packOf(def.id, artOf(def.id));
    const game = withTexts(def, pack);
    const say = sayFor(pack);
    applySkin(skinTarget(card), pack);
    card.replaceChildren(element('h2', '', game.name));
    if (game.description) card.append(element('p', '', game.description));
    const best = starsOf(game.id);
    const beaten = beatenOf(game.id);
    if (game.difficulties) {
      card.append(
        difficultyPicker(game.id, game.difficulties, difficultyOf(game.id), say, (chosen) => {
          onDifficulty(game.id, chosen);
          fill(card, def);
          card.querySelector<HTMLInputElement>('.menu-difficulty :checked')?.focus();
        }),
      );
    }
    if (game.stars) card.append(starCount(starTotal(game, best), say));
    const perksLeft = perksLeftOf(game.id);
    if (perksLeft !== undefined) {
      const open = button('menu-button menu-perks', () => onPerks(game.id), say('perks'));
      open.append(element('span', perksLeft > 0 ? 'menu-perks-left' : '', say('perksToSpend', { left: perksLeft })));
      card.append(open);
    }
    if (game.campaign) card.append(campaignHead(game, beaten, say, (levelId) => onPlay(game.id, levelId)));
    for (const step of campaignSteps(game, beaten, free)) {
      const { id } = step.level;
      // Superado solo en otra dificultad, salen todas por conseguir.
      const stars = game.stars && beaten.has(id) ? { won: best.get(id) ?? 0, total: game.stars.length + 1 } : null;
      const play = levelButton(step, stars, say, () => onPlay(game.id, id));
      if (!endlessOpen(game, beaten, id, free)) {
        card.append(play);
        continue;
      }
      const pair = element('div', 'menu-pair');
      pair.append(play, endlessButton(step.level.name, recordOf(game.id, id), say, () => onEndless(game.id, id)));
      card.append(pair);
    }
    if (showsMechanics(game, free)) card.append(mechanicsPicker(game, pack, say, mechanicsOf(game.id), (change) => onMechanics(game.id, change)));
    const packs = art[game.id] ?? [];
    if (packs.length > 0) {
      const choices = artChoices(packs).map((id) => ({ id, name: packOf(def.id, id).name }));
      const picker = radioPicker('menu-art', say('look'), `aspecto-${def.id}`, choices, artOf(def.id), (chosen) => {
        onArt(def.id, chosen);
        fill(card, def);
        card.querySelector<HTMLInputElement>('.menu-art :checked')?.focus();
      });
      card.append(picker);
    }
  };
  for (const def of games) {
    const card = element('section', 'menu-game');
    fill(card, def);
    menu.append(card);
  }

  for (const { id, problems } of failures) {
    const card = element('section', 'menu-game menu-failure');
    const list = element('ul');
    list.append(...problems.map((problem) => element('li', '', problem)));
    card.append(element('h2', '', sayFor()('unplayable', { game: id })), list);
    menu.append(card);
  }
  return menu;
}

/** Lo primero que se ve de una campaña: el botón del nivel que toca, o que ya está completa. */
function campaignHead(game: GameDefinition, beaten: ReadonlySet<string>, say: Say, onPlay: (levelId: string) => void): HTMLElement {
  const pending = pendingLevel(game, beaten);
  if (!pending) return element('p', 'menu-done', say('campaignDone'));
  const started = game.levels.some(({ id }) => beaten.has(id));
  return button('menu-continue', () => onPlay(pending.id), say(started ? 'continueLevel' : 'startLevel', { level: pending.name }));
}

function levelButton({ level, state, after }: CampaignStep, stars: { won: number; total: number } | null, say: Say, onPlay: () => void): HTMLElement {
  const play = button(`menu-level menu-level-${state}`, onPlay);
  play.disabled = state === 'closed';
  const head = element('span', 'menu-level-head');
  head.append(element('strong', '', level.name));
  if (level.difficulty) head.append(element('span', 'menu-tag', level.difficulty));
  // Las estrellas ya dicen que está superado.
  if (stars) {
    const row = starRow(stars, say);
    row.classList.add('menu-state');
    head.append(row);
  } else if (state !== 'open') head.append(element('span', 'menu-state', state === 'beaten' ? `✓ ${say('beaten')}` : say('closed')));
  const waves = level.waves.length === 1 ? say('oneWave') : say('waves', { waves: level.waves.length });
  const about = after ? say('closedReason', { level: after.name }) : level.description;
  play.append(head, element('span', '', after ? about : about ? `${about} ${waves}.` : `${waves}.`));
  return play;
}

/** Pegado debajo del nivel: es el mismo mapa. */
function endlessButton(level: string, best: number, say: Say, onPlay: () => void): HTMLElement {
  const record = best > 0 ? say('endlessRecord', { wave: best }) : say('endlessNoRecord');
  const play = button('menu-endless', onPlay);
  play.ariaLabel = say('endlessSpoken', { level, record });
  play.append(element('strong', '', `∞ ${say('endless')}`), element('span', best > 0 ? 'menu-record' : '', record));
  return play;
}

/** La lista para encender y apagar mecánicas. Se cambia sin rehacerla: así no se pierde el foco. */
function mechanicsPicker(game: GameDefinition, pack: ArtPack, say: Say, initial: MechanicsChange, onChange: (change: MechanicsChange) => void): HTMLElement {
  let change = initial;
  const picker = element('details', 'menu-mechanics');
  const summary = element('summary', '', say('mechanics'));
  const count = element('span', 'menu-mechanics-count');
  summary.append(count);
  const trial = element('p', 'menu-mechanics-trial', say('mechanicsTrial'));
  trial.role = 'status';
  const json = element('output', 'menu-mechanics-json');
  const copy = button('menu-button', () => void copyJson(), say('mechanicsCopy'));
  const reset = button('menu-button', () => set({ on: [], off: [] }), say('mechanicsReset'));
  const actions = element('div', 'menu-mechanics-actions');
  actions.append(reset, copy);

  const switches = new Map<string, HTMLInputElement>();
  const rows = mechanicsChoice(game, CATALOG, change).list.map(({ id, name, description }) => {
    const own = pack.texts?.mechanics?.[id];
    const input = element('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.addEventListener('change', () => set(toggle(game, CATALOG, change, id)));
    switches.set(id, input);
    const text = element('span');
    text.append(element('strong', '', own?.name ?? name), element('small', '', own?.description ?? description));
    const row = element('label');
    row.append(text, input);
    return row;
  });

  const show = (): void => {
    const { list, changed } = mechanicsChoice(game, CATALOG, change);
    for (const { id, on } of list) switches.get(id)!.checked = on;
    const on = list.filter((item) => item.on).length;
    count.textContent = say('mechanicsOn', { on, total: list.length }) + (changed ? ` · ${say('mechanicsChanged')}` : '');
    picker.classList.toggle('menu-mechanics-changed', changed);
    trial.hidden = !changed || !game.campaign;
    // Escondido no puede tener el foco: se queda en su sitio, apagado.
    reset.disabled = !changed;
    copy.textContent = say('mechanicsCopy');
    json.hidden = true;
  };
  function set(next: MechanicsChange): void {
    change = next;
    onChange(change);
    show();
  }
  async function copyJson(): Promise<void> {
    const text = mechanicsJson(game, CATALOG, change);
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = say('mechanicsCopied');
    } catch {
      // Sin permiso para copiar, se enseña para hacerlo a mano.
      json.textContent = text;
      json.hidden = false;
    }
  }

  picker.append(summary, element('p', '', say('mechanicsAbout')), ...rows, trial, actions, json);
  show();
  picker.open = mechanicsChoice(game, CATALOG, change).changed;
  return picker;
}

function difficultyPicker(gameId: string, difficulties: readonly DifficultyDef[], current: string | undefined, say: Say, onChange: (id: string) => void): HTMLElement {
  const picker = radioPicker('menu-difficulty', say('difficulty'), `dificultad-${gameId}`, difficulties, current, onChange);
  const about = difficulties.find(({ id }) => id === current)?.description;
  if (about) picker.append(element('p', '', about));
  return picker;
}

function radioPicker(className: string, title: string, group: string, choices: readonly { id: string; name: string }[], current: string | undefined, onChange: (id: string) => void): HTMLElement {
  const picker = element('fieldset', className);
  picker.append(element('legend', '', title));
  for (const { id, name } of choices) {
    const option = element('input');
    option.type = 'radio';
    option.name = group;
    option.checked = id === current;
    option.addEventListener('change', () => onChange(id));
    const label = element('label', '', name);
    label.prepend(option);
    picker.append(label);
  }
  return picker;
}
