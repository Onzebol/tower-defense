import { button, element, setText } from './dom';
import type { TowerPanel } from './hud';

export interface TowerCardOptions {
  /** La etiqueta del botón que la cierra. */
  close: string;
  /** El dibujo del dinero, si el estilo lo tiene. */
  coin(): HTMLCanvasElement | null;
  onAction(id: string): void;
  onClose(): void;
}

/** La ficha de la torre elegida. Se llama a `show` en cada fotograma: solo toca lo que cambia. */
export class TowerCard {
  readonly root = element('section', 'play-card');
  private readonly title = element('h3');
  private readonly level = element('span', 'play-card-level');
  private readonly lines = element('div', 'play-card-lines');
  private readonly choices = element('div', 'play-card-choices');
  private readonly actions = element('div', 'play-card-actions');
  private readonly buttons = new Map<string, { root: HTMLButtonElement; label: HTMLElement; money: HTMLElement; amount: Text; detail: HTMLElement }>();
  private shownLines = '';
  private shownActions = '';

  constructor(private readonly options: TowerCardOptions) {
    const close = button('play-button play-card-close', options.onClose, '✕');
    close.ariaLabel = options.close;
    const head = element('header');
    const names = element('div');
    names.append(this.title, this.level);
    head.append(names, close);
    this.root.append(head, this.lines, this.choices, this.actions);
    this.root.hidden = true;
  }

  show(panel: TowerPanel | null): void {
    this.root.hidden = panel === null;
    if (!panel) return;
    setText(this.title, panel.title);
    this.root.ariaLabel = panel.title;
    setText(this.level, panel.level);
    const lines = JSON.stringify(panel.lines);
    if (lines !== this.shownLines) {
      this.shownLines = lines;
      this.lines.replaceChildren(...statSpans(panel.lines));
    }
    // Los botones se conservan: rehacer uno mientras se pulsa perdería el toque.
    const { choices, actions } = panel;
    const ids = JSON.stringify([choices, actions].map((group) => group.map(({ id }) => id)));
    if (ids !== this.shownActions) {
      this.shownActions = ids;
      this.buttons.clear();
      // Primero las acciones: son las que llevan tecla.
      this.actions.replaceChildren(...actions.map(({ id }) => this.addButton(id)));
      this.choices.replaceChildren(...choices.map(({ id }) => this.addButton(id, 'play-card-action play-card-choice')));
    }
    for (const { id, label, detail, money, enabled } of [...actions, ...choices]) {
      const parts = this.buttons.get(id)!;
      setText(parts.label, label);
      setText(parts.detail, detail.replaceAll(' · ', '\n'));
      if (parts.amount.data !== money) parts.amount.data = money;
      parts.money.hidden = money === '';
      parts.root.disabled = !enabled;
    }
  }

  /** Pulsa el botón que está en ese puesto, si lo hay. */
  press(index: number): void {
    if (!this.root.hidden) [...this.buttons.values()][index]?.root.click();
  }

  private addButton(id: string, className = 'play-card-action'): HTMLButtonElement {
    const root = button(className, () => this.options.onAction(id));
    const [label, money, detail] = [element('span'), element('strong', 'play-money'), element('small')];
    const amount = document.createTextNode('');
    const coin = this.options.coin();
    if (coin) money.append(coin);
    money.append(amount);
    root.append(label, money, detail);
    this.buttons.set(id, { root, label, money, amount, detail });
    return root;
  }
}

/** Cada cifra de la ficha, sin que se parta en dos líneas. */
export function statSpans(lines: TowerPanel['lines']): HTMLElement[] {
  return lines.map(({ label, value }) => {
    const line = element('span', 'play-stat', `${label} `);
    line.append(element('strong', '', value));
    return line;
  });
}
