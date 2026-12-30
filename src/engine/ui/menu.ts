import { button, element } from './dom';
import type { LoadedGames } from './loadGames';
import './menu.css';

export interface MenuOptions {
  /** Aviso que explica por qué se ha acabado aquí. */
  notice?: string;
  onPlay(gameId: string, levelId: string): void;
}

/** El menú para elegir juego y nivel, y los juegos que no se han podido cargar. */
export function createMenu({ games, failures }: LoadedGames, { notice, onPlay }: MenuOptions): HTMLElement {
  const menu = element('div', 'menu');
  menu.append(element('h1', '', 'Tower Defense'));
  if (notice) {
    const text = element('p', 'menu-notice', notice);
    text.role = 'alert';
    menu.append(text);
  }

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
