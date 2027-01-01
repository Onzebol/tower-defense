import type { Say } from '../strings';
import { element } from './dom';
import type { BossBar } from './hud';

interface Bar {
  root: HTMLElement;
  fill: HTMLElement;
}

/** Las barras de vida de los jefes, encima del mapa. Se llama a `show` en cada fotograma: solo se rehacen si cambian los jefes. */
export class BossBars {
  readonly root = element('div', 'play-bosses');
  private readonly bars = new Map<number, Bar>();

  constructor(
    private readonly say: Say,
    private readonly icon: (enemyId: string) => HTMLCanvasElement | null,
  ) {}

  show(bosses: readonly BossBar[]): void {
    for (const [id, { root }] of this.bars) {
      if (bosses.some((boss) => boss.id === id)) continue;
      root.remove();
      this.bars.delete(id);
    }
    for (const boss of bosses) {
      const bar = this.bars.get(boss.id) ?? this.add(boss);
      const percent = Math.ceil((boss.health / boss.total) * 100);
      if (bar.root.ariaValueNow === String(percent)) continue;
      bar.root.ariaValueNow = String(percent);
      bar.fill.style.width = `${percent}%`;
    }
  }

  private add({ id, enemyId, name }: BossBar): Bar {
    const root = element('div', 'play-boss');
    root.role = 'meter';
    root.ariaLabel = this.say('bossHealth', { name });
    root.ariaValueMin = '0';
    root.ariaValueMax = '100';
    const track = element('span', 'play-boss-track');
    const fill = element('span', 'play-boss-fill');
    track.append(fill);
    const icon = this.icon(enemyId);
    if (icon) {
      icon.ariaHidden = 'true';
      root.append(icon);
    }
    root.append(element('strong', '', name), track);
    this.root.append(root);
    const bar = { root, fill };
    this.bars.set(id, bar);
    return bar;
  }
}
