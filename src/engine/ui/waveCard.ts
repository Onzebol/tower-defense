import { button, element, setText } from './dom';
import type { wavePanel } from './hud';
import { statSpans } from './towerCard';

export interface WaveCardOptions {
  /** La etiqueta del botón que la cierra. */
  close: string;
  icon(enemyId: string): HTMLCanvasElement | null;
  onClose(): void;
}

/** Los enemigos que vienen, con sus cifras. Se llama a `show` en cada fotograma: solo se rehace si cambian. */
export class WaveCard {
  readonly root = element('section', 'play-card play-wave-card');
  private readonly title = element('h3');
  private readonly list = element('div', 'play-wave-list');
  private shown = '';

  constructor(private readonly options: WaveCardOptions) {
    const close = button('play-button play-card-close', options.onClose, '✕');
    close.ariaLabel = options.close;
    const head = element('header');
    head.append(this.title, close);
    this.root.append(head, this.list);
    this.root.hidden = true;
  }

  show(panel: ReturnType<typeof wavePanel>): void {
    this.root.hidden = panel === null;
    if (!panel) return;
    setText(this.title, panel.title);
    this.root.ariaLabel = panel.title;
    const key = JSON.stringify(panel.enemies);
    if (key === this.shown) return;
    this.shown = key;
    this.list.replaceChildren(
      ...panel.enemies.map(({ id, name, count, lines }) => {
        const item = element('div', 'play-wave-item');
        const head = element('h4');
        const icon = this.options.icon(id);
        if (icon) {
          icon.ariaHidden = 'true';
          head.append(icon);
        }
        head.append(`${name} ×${count}`);
        const stats = element('div', 'play-card-lines');
        stats.append(...statSpans(lines));
        item.append(head, stats);
        return item;
      }),
    );
  }
}
