import { artChoices } from '../render/look';
import { button, element } from './dom';
import type { LoadedGames } from './loadGames';
import './menu.css';

export interface MenuOptions {
  /** Aviso que explica por qué se ha acabado aquí. */
  notice?: string;
  /** Algo que enseñar encima de los juegos. */
  panel?: HTMLElement;
  /** El aspecto elegido en un juego. */
  artOf(gameId: string): string;
  onArt(gameId: string, art: string): void;
  onPlay(gameId: string, levelId: string): void;
}

/** El menú para elegir juego y nivel, y los juegos que no se han podido cargar. */
export function createMenu({ games, art, failures }: LoadedGames, { notice, panel, artOf, onArt, onPlay }: MenuOptions): HTMLElement {
  const menu = element('div', 'menu');
  menu.append(element('h1', '', 'Tower Defense'));
  if (notice) {
    const text = element('p', 'menu-notice', notice);
    text.role = 'alert';
    menu.append(text);
  }

  if (panel) menu.append(panel);

  for (const game of games) {
    const card = element('section', 'menu-game');
    card.append(element('h2', '', game.name));
    if (game.description) card.append(element('p', '', game.description));
    for (const level of game.levels) {
      const play = button('menu-level', () => onPlay(game.id, level.id));
      const waves = level.waves.length === 1 ? '1 oleada' : `${level.waves.length} oleadas`;
      const detail = level.description ? `${level.description} ${waves}.` : `${waves}.`;
      play.append(element('strong', '', level.name), element('span', '', detail));
      card.append(play);
    }
    const packs = art[game.id] ?? [];
    if (packs.length > 0) card.append(artPicker(game.id, packs, artOf(game.id), (chosen) => onArt(game.id, chosen)));
    menu.append(card);
  }

  for (const { id, problems } of failures) {
    const card = element('section', 'menu-game menu-failure');
    const list = element('ul');
    list.append(...problems.map((problem) => element('li', '', problem)));
    card.append(element('h2', '', `«${id}» no se puede jugar`), list);
    menu.append(card);
  }
  return menu;
}

function artPicker(gameId: string, packs: string[], current: string, onChange: (art: string) => void): HTMLElement {
  const picker = element('fieldset', 'menu-art');
  picker.append(element('legend', '', 'Aspecto'));
  for (const id of artChoices(packs)) {
    const option = element('input');
    option.type = 'radio';
    option.name = `aspecto-${gameId}`;
    option.checked = id === current;
    option.addEventListener('change', () => onChange(id));
    const label = element('label', '', id.charAt(0).toUpperCase() + id.slice(1));
    label.prepend(option);
    picker.append(label);
  }
  return picker;
}
