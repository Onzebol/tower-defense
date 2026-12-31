import { formatNumber } from '../core/format';
import type { Game } from '../core/game';
import type { Cell } from '../core/types';
import type { IconDef, LoadedArt } from '../render/art';
import { Renderer } from '../render/renderer';
import { colorFor, initial } from '../render/shapes';
import { cellAt, toScreen } from '../render/view';
import type { Say } from '../strings';
import { ScreenAwake } from './awake';
import { button, element } from './dom';
import { buildBar, endScreen, refusalText, waveButton, type WaveButton } from './hud';
import { IDLE, interact, type Interaction, type UserInput } from './interaction';
import { layoutFor, SIDES, type Layout } from './layout';
import './playScreen.css';

export interface PlayScreenOptions {
  art: LoadedArt;
  /** Los textos de la interfaz. */
  say: Say;
  /** Aviso que se enseña al empezar. */
  notice?: string | undefined;
  onRetry(): void;
  onMenu(): void;
}

const SPEEDS = [1, 2, 3] as const;
const MESSAGE_MS = 2500;
/** Vibración al perder una vida, en milisegundos. */
const LEAK_BUZZ_MS = 80;
/** Lado de la miniatura de una torre, en píxeles CSS. */
const ICON_SIZE = 44;
/** Y del dibujo de un marcador. */
const SCORE_ICON_SIZE = 26;
/** Y de la moneda junto al precio de una torre. */
const PRICE_ICON_SIZE = 18;
/** Y de un enemigo en la oleada que viene. */
const ENEMY_ICON_SIZE = 34;

/**
 * La pantalla de una partida. No la hace avanzar: quien lleva el bucle lee
 * `paused` y `speed`, da los pasos y llama a `update` en cada fotograma.
 */
export class PlayScreen {
  paused = false;
  speed: (typeof SPEEDS)[number] = 1;

  private readonly root = element('div', 'play');
  private readonly map = element('div', 'play-map');
  private readonly canvas = element('canvas');
  private readonly lives = element('strong');
  private readonly money = element('strong');
  private readonly wave = element('strong');
  private readonly pauseButton: HTMLButtonElement;
  private readonly speedButton: HTMLButtonElement;
  private readonly waveTitle = element('span', 'play-wave-name');
  private readonly waveCountdown = element('span', 'play-wave-countdown');
  private readonly waveLead = element('span', 'play-wave-lead');
  private readonly waveContent = element('strong', 'play-wave-content');
  private readonly launchButton: HTMLButtonElement;
  private readonly towerButtons = new Map<string, HTMLButtonElement>();
  private readonly confirmBox = element('div', 'play-confirm');
  private readonly confirmButton: HTMLButtonElement;
  private readonly message = element('p', 'play-message');

  private readonly renderer: Renderer;
  private readonly observer: ResizeObserver;
  private readonly awake = new ScreenAwake();
  private layout: Layout | null = null;
  private readonly listeners = new AbortController();
  private interaction: Interaction = IDLE;
  private messageTimer = 0;
  /** Lo último que se ha pintado en `waveContent`. */
  private shownWave = '';
  private ended = false;

  constructor(
    container: HTMLElement,
    private readonly game: Game,
    private readonly options: PlayScreenOptions,
  ) {
    this.pauseButton = button('play-button', () => this.togglePause());
    this.speedButton = button('play-button', () => this.nextSpeed());
    this.launchButton = button('play-button play-launch', () => this.game.startNextWave());
    this.confirmButton = button('play-button play-build', () => this.send({ type: 'confirm' }));
    const cancelButton = button('play-button', () => this.send({ type: 'cancel' }), '✕');
    cancelButton.ariaLabel = options.say('cancel');
    this.confirmBox.append(this.confirmButton, cancelButton);
    this.confirmBox.hidden = true;
    this.message.role = 'status';

    this.renderer = new Renderer(this.canvas, game, options.art);
    this.map.append(this.canvas, this.confirmBox, this.message);
    this.root.style.setProperty('--paused', JSON.stringify(options.say('paused')));
    this.root.append(this.topBar(), this.map, this.bottomBar());
    container.append(this.root);

    this.root.style.setProperty('--left', `${SIDES.left}px`);
    this.root.style.setProperty('--right', `${SIDES.right}px`);
    // La disposición sale del hueco sin las zonas que tapa el móvil, y cambia el del mapa.
    this.observer = new ResizeObserver((entries) => {
      const own = entries.find(({ target }) => target === this.root);
      if (own) this.arrange(layoutFor(own.contentRect.width, own.contentRect.height));
      this.resize();
    });
    this.observer.observe(this.root);
    this.observer.observe(this.map);
    this.resize();
    this.listen();
    // El iPhone no deja vibrar, y Safari no tiene ni la función.
    const stopBuzz = game.hooks.on('enemyLeaked', () => navigator.vibrate?.(LEAK_BUZZ_MS));
    this.listeners.signal.addEventListener('abort', stopBuzz);
    this.update();
    if (options.notice) this.say(options.notice);
  }

  /** Pone al día los marcadores y pinta la partida. */
  update(): void {
    const { game, interaction } = this;
    const { say } = this.options;
    setText(this.lives, String(game.lives));
    setText(this.money, formatNumber(game.money));
    setText(this.wave, `${game.wave}/${game.level.waves.length}`);
    setText(this.pauseButton, this.paused ? '▶' : '❚❚');
    this.pauseButton.ariaLabel = say(this.paused ? 'resume' : 'pause');
    this.root.classList.toggle('play-paused', this.paused);
    setText(this.speedButton, `×${this.speed}`);
    this.speedButton.ariaLabel = say('speed', { speed: this.speed });

    const wave = waveButton(game, say);
    setText(this.launchButton, wave.label);
    setText(this.waveTitle, wave.title);
    setText(this.waveCountdown, wave.countdown);
    this.showWave(wave);
    this.launchButton.disabled = !wave.enabled;

    const chosen = interaction.mode === 'idle' ? null : interaction.towerId;
    for (const { id, affordable } of buildBar(game)) {
      const towerButton = this.towerButtons.get(id)!;
      // La elegida sigue activa aunque ya no se pueda pagar: tocarla cancela.
      towerButton.disabled = game.finished || (!affordable && id !== chosen);
      towerButton.ariaPressed = String(id === chosen);
    }

    // También en la cuenta atrás: la oleada va a salir sola.
    const running = game.phase === 'wave' || game.countdown !== null;
    this.awake.set(running && !game.finished && !this.paused && !document.hidden);

    this.placeConfirm();
    this.showEnd();
    this.renderer.render(this.placing());
  }

  destroy(): void {
    this.listeners.abort();
    this.awake.set(false);
    this.observer.disconnect();
    clearTimeout(this.messageTimer);
    this.root.remove();
  }

  private topBar(): HTMLElement {
    const { say } = this.options;
    const scores = element('div', 'play-scores');
    const { icons = {} } = this.options.art.pack.ui ?? {};
    for (const [name, value, icon] of [[say('lives'), this.lives, icons.lives], [say('money'), this.money, icons.money], [say('wave'), this.wave, icons.wave]] as const) {
      const score = element('span', 'play-score');
      const drawing = icon && this.drawIcon(icon, SCORE_ICON_SIZE);
      if (drawing) {
        score.classList.add('play-score-drawn');
        score.title = name;
        score.append(drawing);
      }
      score.append(element('span', drawing ? 'play-hidden' : '', name), ' ', value);
      scores.append(score);
    }
    const bar = element('header', 'play-top');
    bar.append(scores, this.pauseButton, this.speedButton, button('play-button', () => this.options.onMenu(), say('menu')));
    return bar;
  }

  /** Un icono del estilo, entero y centrado, o nada si no se ha podido cargar. */
  private drawIcon({ image: file, frame }: IconDef, size: number): HTMLCanvasElement | null {
    const image = this.options.art.images.get(file);
    if (!image) return null;
    const canvas = element('canvas');
    canvas.width = canvas.height = Math.round(size * window.devicePixelRatio);
    const [x, y, width, height] = frame ?? [0, 0, image.naturalWidth, image.naturalHeight];
    const scale = canvas.width / Math.max(width, height);
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x, y, width, height, (canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2, width * scale, height * scale);
    canvas.ariaHidden = 'true';
    return canvas;
  }

  /** Los enemigos de la oleada: dibujo y número. Solo se rehace cuando cambian. */
  private showWave({ content, enemies }: WaveButton): void {
    const key = JSON.stringify([content, enemies]);
    if (key === this.shownWave) return;
    this.shownWave = key;
    const items = enemies.map(({ id, name, count }) => {
      const drawing = this.renderer.enemyIcon(id, Math.round(ENEMY_ICON_SIZE * window.devicePixelRatio));
      const item = element('span', 'play-wave-enemy');
      if (!drawing) {
        item.textContent = `${count} × ${name}`;
        return item;
      }
      drawing.ariaHidden = 'true';
      item.title = name;
      item.append(drawing, `×${count}`, element('span', 'play-hidden', ` ${name}`));
      return item;
    });
    // «Después:» va en la línea del título: así los dibujos caben en una.
    setText(this.waveLead, items.length > 0 ? content : '');
    this.waveContent.replaceChildren(...(items.length > 0 ? items : [content]));
  }

  private bottomBar(): HTMLElement {
    const next = element('p', 'play-wave');
    const title = element('span', 'play-wave-title');
    title.append(this.waveTitle, this.waveCountdown, this.waveLead);
    next.append(title, ' ', this.waveContent);

    const towers = element('div', 'play-towers');
    const money = this.options.art.pack.ui?.icons?.money;
    for (const { id, name, cost } of buildBar(this.game)) {
      const towerButton = button('play-tower', () => this.send({ type: 'choose', towerId: id }));
      const drawing = this.renderer.towerIcon(id, Math.round(ICON_SIZE * window.devicePixelRatio));
      const icon = element('span', 'play-tower-icon', drawing ? '' : initial(name));
      if (drawing) {
        icon.classList.add('play-tower-drawing');
        icon.append(drawing);
      } else icon.style.background = colorFor(id);
      icon.ariaHidden = 'true';
      const price = element('strong', 'play-tower-cost', formatNumber(cost));
      const coin = money && this.drawIcon(money, PRICE_ICON_SIZE);
      if (coin) price.prepend(coin);
      towerButton.append(icon, element('span', 'play-tower-name', name), price);
      towerButton.ariaLabel = this.options.say('towerCost', { name, cost: formatNumber(cost) });
      this.towerButtons.set(id, towerButton);
      towers.append(towerButton);
    }

    const bar = element('footer', 'play-bottom');
    bar.append(next, this.launchButton, towers);
    return bar;
  }

  private listen(): void {
    const { canvas } = this;
    const { signal } = this.listeners;
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse') this.send({ type: 'point', cell: this.cellOf(event) });
    }, { signal });
    canvas.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') this.send({ type: 'point', cell: null });
    }, { signal });
    // Al soltar y no al pulsar: así un dedo puede corregir antes de levantarse.
    canvas.addEventListener('pointerup', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      // El lápiz va como el dedo: tampoco se ve lo que hay debajo.
      const pointer = event.pointerType === 'mouse' ? 'mouse' : 'touch';
      this.send({ type: 'press', cell: this.cellOf(event), pointer });
    }, { signal });
    canvas.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      this.send({ type: 'cancel' });
    }, { signal });
    // Atajos: un extra, todo tiene su botón.
    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
      if (event.key === 'Escape') this.send({ type: 'cancel' });
      if (event.key.toLowerCase() === 'p') this.togglePause();
      [...this.towerButtons.values()][Number(event.key) - 1]?.click();
    }, { signal });
  }

  private send(input: UserInput): void {
    const { game } = this;
    if (game.finished) return;
    const outcome = interact(this.interaction, input, (id, col, row) => game.canBuild(id, col, row));
    this.interaction = outcome.state;
    if (outcome.build) game.build(outcome.build.towerId, ...outcome.build.cell);
    if (outcome.refused !== undefined) this.say(refusalText(outcome.refused, this.options.say));
    else if (input.type === 'choose' && outcome.state.mode === 'placing') this.say(this.options.say('chooseCell'));
    else if (input.type !== 'point') this.say('');
  }

  private say(text: string): void {
    clearTimeout(this.messageTimer);
    this.message.textContent = text;
    if (text) this.messageTimer = window.setTimeout(() => (this.message.textContent = ''), MESSAGE_MS);
  }

  private togglePause(): void {
    if (!this.game.finished) this.paused = !this.paused;
  }

  private nextSpeed(): void {
    this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]!;
  }

  private arrange(layout: Layout): void {
    if (layout === this.layout) return;
    if (this.layout) this.root.classList.remove(`play-${this.layout}`);
    this.root.classList.add(`play-${layout}`);
    this.layout = layout;
  }

  private resize(): void {
    this.renderer.resize(this.map.clientWidth, this.map.clientHeight, window.devicePixelRatio, this.renderer.headroom);
    // Cambiar el tamaño borra el lienzo: se repinta ya, sin esperar al siguiente fotograma.
    this.renderer.render(this.placing());
  }

  private placing(): Parameters<Renderer['render']>[0] {
    const { game, interaction } = this;
    if (interaction.mode === 'idle' || game.finished) return {};
    const { towerId, cell } = interaction;
    return { placing: { towerId, cell, valid: cell !== null && game.canBuild(towerId, ...cell).ok } };
  }

  private cellOf(event: PointerEvent): Cell | null {
    const { view } = this.renderer;
    if (!view) return null;
    const box = this.canvas.getBoundingClientRect();
    return cellAt(view, (event.clientX - box.left) * view.density, (event.clientY - box.top) * view.density);
  }

  /** «Construir» va debajo de la casilla elegida, o encima si no cabe, sin salirse del mapa. */
  private placeConfirm(): void {
    const { interaction, confirmBox, map } = this;
    const { view } = this.renderer;
    const visible = interaction.mode === 'confirming' && !this.game.finished && view !== null;
    confirmBox.hidden = !visible;
    if (!visible) return;

    setText(this.confirmButton, this.options.say('build', { cost: formatNumber(this.game.def.towers[interaction.towerId]!.cost) }));
    const [col, row] = interaction.cell;
    const x = toScreen(view, col + 0.5, row + 0.5).x / view.density - confirmBox.offsetWidth / 2;
    const top = toScreen(view, col, row).y / view.density;
    const below = toScreen(view, col + 1, row + 1).y / view.density + 8;
    const fits = below + confirmBox.offsetHeight + 4 <= map.clientHeight;
    const y = fits ? below : top - confirmBox.offsetHeight - 8;
    const left = Math.max(4, Math.min(x, map.clientWidth - confirmBox.offsetWidth - 4));
    confirmBox.style.transform = `translate(${Math.round(left)}px, ${Math.round(y)}px)`;
  }

  private showEnd(): void {
    const { say } = this.options;
    const end = endScreen(this.game, say);
    if (!end || this.ended) return;
    this.ended = true;
    this.say('');
    const retry = button('play-button play-launch', () => this.options.onRetry(), say('retry'));
    const actions = element('div', 'play-end-actions');
    actions.append(retry, button('play-button', () => this.options.onMenu(), say('backToMenu')));
    const title = element('h2', '', end.title);
    const box = element('div', 'play-end-box');
    box.role = 'dialog';
    box.ariaLabel = end.title;
    box.append(title, element('p', '', end.detail), actions);
    // Lo de detrás deja de responder, también al teclado.
    for (const part of this.root.children) if (part instanceof HTMLElement) part.inert = true;
    const overlay = element('div', 'play-end');
    overlay.append(box);
    this.root.append(overlay);
    retry.focus();
  }
}

/** Solo toca la página si cambia: se llama en cada fotograma. */
function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}
