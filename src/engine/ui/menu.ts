import type { ArtPack } from '../render/art';
import { artChoices } from '../render/look';
import type { GameDefinition } from '../core/types';
import type { Say } from '../strings';
import { button, element } from './dom';
import type { LoadedGames } from './loadGames';
import { applySkin } from './skin';
import { withTexts } from './texts';
import './menu.css';

export interface MenuOptions {
  title: string;
  /** Los textos de la interfaz, con los cambios de un aspecto si se da. */
  sayFor(pack?: ArtPack): Say;
  /** Aviso que explica por qué se ha acabado aquí. */
  notice?: string;
  /** Algo que enseñar encima de los juegos. */
  panel?: HTMLElement;
  /** El aspecto elegido en un juego. */
  artOf(gameId: string): string;
  /** Un aspecto de un juego: para su nombre y para vestir el menú. */
  packOf(gameId: string, art: string): ArtPack;
  onArt(gameId: string, art: string): void;
  onPlay(gameId: string, levelId: string): void;
}

/** El menú para elegir juego y nivel, y los juegos que no se han podido cargar. */
export function createMenu({ games, art, failures }: LoadedGames, { title, sayFor, notice, panel, artOf, packOf, onArt, onPlay }: MenuOptions): HTMLElement {
  const menu = element('div', 'menu');
  menu.append(element('h1', '', title));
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
    for (const level of game.levels) {
      const play = button('menu-level', () => onPlay(game.id, level.id));
      const waves = level.waves.length === 1 ? say('oneWave') : say('waves', { waves: level.waves.length });
      const detail = level.description ? `${level.description} ${waves}.` : `${waves}.`;
      play.append(element('strong', '', level.name), element('span', '', detail));
      card.append(play);
    }
    const packs = art[game.id] ?? [];
    if (packs.length > 0) {
      const choices = artChoices(packs).map((id) => ({ id, name: packOf(def.id, id).name }));
      const picker = artPicker(say('look'), def.id, choices, artOf(def.id), (chosen) => {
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

function artPicker(title: string, gameId: string, choices: { id: string; name: string }[], current: string, onChange: (art: string) => void): HTMLElement {
  const picker = element('fieldset', 'menu-art');
  picker.append(element('legend', '', title));
  for (const { id, name } of choices) {
    const option = element('input');
    option.type = 'radio';
    option.name = `aspecto-${gameId}`;
    option.checked = id === current;
    option.addEventListener('change', () => onChange(id));
    const label = element('label', '', name);
    label.prepend(option);
    picker.append(label);
  }
  return picker;
}
