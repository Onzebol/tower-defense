import { perksCost, type Owned } from '../core/perks';
import type { GameDefinition } from '../core/types';
import type { Say } from '../strings';
import { button, element } from './dom';
import { perkRows } from './perks';
import './menu.css';
import './stars.css';
import './perksScreen.css';

export interface PerksOptions {
  say: Say;
  owned: Owned;
  /** Las estrellas ganadas, entre todas las dificultades. */
  stars: number;
  onChange(owned: Owned): void;
  onBack(): void;
}

/** La pantalla para comprar y deshacer mejoras. Se cambia sin rehacerla: así no se pierde el foco. */
export function createPerksScreen(def: GameDefinition, { say, owned: initial, stars, onChange, onBack }: PerksOptions): HTMLElement {
  let owned = initial;
  const set = (next: Owned): void => {
    owned = next;
    onChange(owned);
    show();
  };

  const left = element('p', 'perks-left');
  left.role = 'status';
  const views = perkRows(def, owned, stars, say).map(({ id, name, description, levels }) => {
    const row = element('li', 'perk');
    const text = element('div', 'perk-text');
    const pips = element('span', 'perk-pips');
    pips.role = 'img';
    const head = element('div', 'perk-head');
    head.append(element('strong', '', name), pips);
    const effect = element('p', 'perk-effect');
    text.append(head, ...(description ? [element('p', '', description)] : []), effect);
    const levelNow = (): number => perkRows(def, owned, stars, say).find((other) => other.id === id)!.level;
    const less = button('menu-button perk-less', () => less.ariaDisabled !== 'true' && set({ ...owned, [id]: levelNow() - 1 }), '−');
    less.ariaLabel = say('perkUndo', { name });
    const more = button('menu-button perk-more', () => more.ariaDisabled !== 'true' && set({ ...owned, [id]: levelNow() + 1 }));
    const actions = element('div', 'perk-actions');
    actions.append(less, more);
    row.append(text, actions);
    return { name, levels, row, pips, effect, less, more };
  });
  const reset = button('menu-button', () => reset.ariaDisabled !== 'true' && set({}), say('perksReset'));

  function show(): void {
    const spent = perksCost(def, owned);
    left.textContent = say('perksLeft', { left: stars - spent, stars });
    // Apagado a medias: sigue teniendo el foco, para no perder el sitio con el teclado.
    reset.ariaDisabled = String(spent === 0);
    perkRows(def, owned, stars, say).forEach(({ level, levels, cost, canBuy, now, next }, i) => {
      const { name, pips, effect, less, more } = views[i]!;
      pips.replaceChildren('●'.repeat(level), element('span', 'stars-missing', '●'.repeat(levels - level)));
      pips.ariaLabel = say('perkLevel', { level, levels });
      effect.textContent = [now ?? say('perkNone'), next].filter((part) => part !== null).join(' → ');
      less.ariaDisabled = String(level === 0);
      more.ariaDisabled = String(!canBuy);
      more.textContent = cost === null ? say('perkFull') : `+ ${cost} ★`;
      more.ariaLabel = cost === null ? say('perkFull') : say(canBuy ? 'perkBuy' : 'perkTooDear', { name, cost });
    });
  }

  const screen = element('div', 'menu perks');
  const list = element('ul', 'perks-list');
  list.append(...views.map(({ row }) => row));
  const foot = element('div', 'perks-foot');
  foot.append(button('menu-continue', onBack, say('perksBack')), reset);
  screen.append(element('h1', '', say('perks')), left, element('p', 'perks-about', say('perksAbout')), list, foot);
  show();
  return screen;
}
