import { formatNumber } from '../core/format';
import type { Game, StatLine, Tower } from '../core/game';
import type { StarResult } from '../core/stars';
import type { Point } from '../core/map';
import type { Cell } from '../core/types';
import type { IconDef, LoadedArt } from '../render/art';
import { END_DELAY } from '../render/effects';
import { Renderer, type RenderOptions } from '../render/renderer';
import { colorFor, initial } from '../render/shapes';
import { cellAt, fromScreen, toScreen } from '../render/view';
import type { Say } from '../strings';
import { ScreenAwake } from './awake';
import { BossBars } from './bossBars';
import { button, element, setText } from './dom';
import { bossAhead, bossBars, buildBar, buildInfo, endScreen, refusalText, spellButtons, spellInfo, towerPanel, waveButton, waveCount, wavePanel, type WaveButton } from './hud';
import { IDLE, interact, type Interaction, type UserInput } from './interaction';
import { layoutFor, SIDES, type Layout } from './layout';
import { soundButton, type SoundSwitch } from './soundButton';
import { starHint, starRow } from './stars';
import { statSpans, TowerCard } from './towerCard';
import { WaveCard } from './waveCard';
import './playScreen.css';

export interface PlayScreenOptions {
  art: LoadedArt;
  /** Los textos de la interfaz. */
  say: Say;
  sound: SoundSwitch;
  /** Aviso que se enseña al empezar. */
  notice?: string | undefined;
  /** El nombre de la dificultad, si el juego tiene varias. */
  difficulty?: string | undefined;
  /** En el modo infinito, el récord que había al empezar. Sin él, la partida no cuenta. */
  record?: number | undefined;
  onRetry(): void;
  /** Se llama una vez, al ganar. Dice qué se ofrece después. */
  onWin?: (() => WinOffer) | undefined;
  onMenu(): void;
}

export interface WinOffer {
  /** La valoración, si el juego la tiene. */
  stars?: StarResult | undefined;
  /** Qué viene ahora, en una frase. */
  text?: string | undefined;
  /** Ir al siguiente nivel, si lo hay. */
  onNext?: (() => void) | undefined;
}

/** Atajos para los botones de la ficha, en orden. */
const ACTION_KEYS = ['q', 'w', 'e', 'r'];
/** Y para los hechizos. */
const SPELL_KEYS = ['z', 'x', 'c', 'v'];
const SPEEDS = [1, 2, 3] as const;
const MESSAGE_MS = 2500;
/** Vibración al perder una vida, en milisegundos. */
const LEAK_BUZZ_MS = 80;
/** Lado de la miniatura de una torre, en píxeles CSS. */
const ICON_SIZE = 44;
/** La del botón de un hechizo. */
const SPELL_ICON_SIZE = 28;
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
  private readonly soundButton: HTMLButtonElement;
  private readonly waveTitle = element('span', 'play-wave-name');
  private readonly waveCountdown = element('span', 'play-wave-countdown');
  private readonly waveLead = element('span', 'play-wave-lead');
  private readonly waveBoss = element('span', 'play-wave-boss');
  private readonly waveContent = element('strong', 'play-wave-content');
  private readonly waveInfo: HTMLButtonElement;
  private readonly launchButton: HTMLButtonElement;
  private readonly launchLabel = element('span');
  private readonly launchBonus = element('span');
  private readonly launchMoney = element('span', 'play-money play-launch-bonus');
  private readonly towerButtons = new Map<string, HTMLButtonElement>();
  private readonly spells = element('div', 'play-spells');
  private readonly spellParts = new Map<string, { button: HTMLButtonElement; seconds: HTMLElement }>();
  private readonly confirmBox = element('div', 'play-confirm');
  private readonly confirmButton: HTMLButtonElement;
  private readonly card: TowerCard;
  private readonly waveCard: WaveCard;
  private readonly message = element('p', 'play-message');
  private readonly bosses: BossBars;
  /** La última oleada de la que se ha anunciado un jefe. */
  private announced = -1;

  private readonly renderer: Renderer;
  private readonly observer: ResizeObserver;
  private readonly awake = new ScreenAwake();
  private layout: Layout | null = null;
  private readonly listeners = new AbortController();
  private interaction: Interaction = IDLE;
  private messageTimer = 0;
  /** Lo último que se ha pintado en `waveContent`. */
  private shownWave = '';
  /** El final: cuándo ha sido, en milisegundos del reloj, y lo que se ofrece después. */
  private ending: { at: number; offer: WinOffer } | null = null;
  private endShown = false;

  constructor(
    container: HTMLElement,
    private readonly game: Game,
    private readonly options: PlayScreenOptions,
  ) {
    this.pauseButton = button('play-button', () => this.togglePause());
    this.speedButton = button('play-button', () => this.nextSpeed());
    this.soundButton = soundButton('play-button play-sound', options.sound, options.say);
    this.waveInfo = button('play-wave', () => this.send({ type: 'wave' }));
    this.launchButton = button('play-button play-launch', () => this.game.startNextWave());
    this.launchButton.append(this.launchLabel, this.launchMoney);
    this.confirmButton = button('play-button play-build', () => this.send({ type: 'confirm' }));
    const cancelButton = button('play-button', () => this.send({ type: 'cancel' }), '✕');
    cancelButton.ariaLabel = options.say('cancel');
    this.confirmBox.append(this.confirmButton, cancelButton);
    this.confirmBox.hidden = true;
    this.message.role = 'status';

    this.renderer = new Renderer(this.canvas, game, options.art);
    this.launchMoney.append(...[this.coin() ?? []].flat(), this.launchBonus);
    this.card = new TowerCard({
      close: options.say('close'),
      coin: () => this.coin(),
      onAction: (id) => {
        const tower = this.selected();
        if (tower) game.towerActions(tower).find((action) => action.id === id)?.run();
      },
      onClose: () => this.send({ type: 'cancel' }),
    });
    this.waveCard = new WaveCard({
      close: options.say('close'),
      icon: (id) => this.enemyIcon(id),
      onClose: () => this.send({ type: 'cancel' }),
    });
    this.bosses = new BossBars(options.say, (id) => this.enemyIcon(id));
    const top = element('div', 'play-map-top');
    top.append(this.bosses.root, this.message);
    this.map.append(this.canvas, top, this.card.root, this.waveCard.root, this.confirmBox);
    this.root.style.setProperty('--paused', JSON.stringify(options.say('paused')));
    this.addSpells();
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
    const stopBosses = game.hooks.on('enemySpawned', ({ defId, def }) => {
      if (game.bosses?.has(defId)) this.say(options.say('bossArrives', { name: def.name }));
    });
    this.listeners.signal.addEventListener('abort', stopBosses);
    this.update();
    if (options.notice) this.say(options.notice);
  }

  /** Pone al día los marcadores y pinta la partida. */
  update(): void {
    const { game } = this;
    // Se ha vendido, o la partida ha acabado.
    if (this.interaction.mode === 'selected' && (game.finished || !this.selected())) this.interaction = IDLE;
    const coming = !game.finished && game.nextWave !== undefined;
    if (this.interaction.mode === 'wave' && !coming) this.interaction = IDLE;
    if (this.interaction.mode === 'aiming' && game.spells?.refusal(this.interaction.spellId) !== null) this.interaction = IDLE;
    const { say } = this.options;
    setText(this.lives, String(game.lives));
    setText(this.money, formatNumber(game.money));
    setText(this.wave, waveCount(game));
    setText(this.pauseButton, this.paused ? '▶' : '❚❚');
    this.pauseButton.ariaLabel = say(this.paused ? 'resume' : 'pause');
    this.root.classList.toggle('play-paused', this.paused);
    setText(this.speedButton, `×${this.speed}`);
    this.speedButton.ariaLabel = say('speed', { speed: this.speed });

    const chosen = this.chosen();
    const wave = waveButton(game, say);
    setText(this.launchLabel, wave.label);
    setText(this.launchBonus, wave.bonus);
    this.launchMoney.hidden = wave.bonus === '';
    if (this.launchButton.ariaLabel !== wave.spoken) this.launchButton.ariaLabel = wave.spoken;
    // Mientras se elige sitio, el hueco de la oleada dice cómo es la torre: así no se tapa el mapa.
    const aimed = this.interaction.mode === 'aiming' ? this.interaction.spellId : null;
    const info = chosen !== null ? buildInfo(game, chosen) : aimed !== null ? spellInfo(game, aimed) : null;
    setText(this.waveTitle, info ? info.title : wave.title);
    setText(this.waveCountdown, info ? '' : wave.countdown);
    this.showWave(wave, info?.lines);
    this.waveInfo.classList.toggle('play-wave-choice', info !== null);
    this.waveInfo.disabled = !coming || info !== null;
    this.waveInfo.ariaExpanded = String(this.interaction.mode === 'wave');
    this.waveCard.show(this.interaction.mode === 'wave' ? wavePanel(game, say) : null);
    this.launchButton.disabled = !wave.enabled;

    for (const { id, affordable } of buildBar(game)) {
      const towerButton = this.towerButtons.get(id)!;
      // Una que no se puede pagar se puede elegir, para ver cómo es.
      towerButton.disabled = game.finished;
      towerButton.ariaDisabled = String(!affordable);
      towerButton.ariaPressed = String(id === chosen);
    }

    for (const { id, ready, seconds, left, spoken } of spellButtons(game, say)) {
      const { button: spellButton, seconds: label } = this.spellParts.get(id)!;
      spellButton.ariaDisabled = String(!ready);
      spellButton.ariaPressed = String(id === aimed);
      if (spellButton.ariaLabel !== spoken) spellButton.ariaLabel = spoken;
      setText(label, seconds > 0 ? String(seconds) : '');
      spellButton.style.setProperty('--left', left.toFixed(3));
    }

    // También en la cuenta atrás: la oleada va a salir sola.
    const running = game.phase === 'wave' || game.countdown !== null;
    this.awake.set(running && !game.finished && !this.paused && !document.hidden);

    this.bosses.show(bossBars(game));
    this.announceBoss();
    this.placeConfirm();
    this.placeCard();
    const sinceEnd = this.updateEnd();
    this.renderer.render({ ...this.marks(), sinceEnd });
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
    bar.append(scores, this.spells, this.soundButton, this.pauseButton, this.speedButton, button('play-button', () => this.options.onMenu(), say('menu')));
    return bar;
  }

  /** Un botón por hechizo. `arrange` decide en qué barra van. */
  private addSpells(): void {
    const { game } = this;
    const all = spellButtons(game, this.options.say);
    for (const { id, name, projectile } of all) {
      const spellButton = button('play-spell', () => {
        const refusal = game.spells?.refusal(id);
        if (refusal) this.say(this.options.say(refusal === 'recharging' ? 'spellWait' : 'spellWaitWave'));
        else this.send({ type: 'aim', spellId: id });
      });
      spellButton.title = name;
      const icon = this.renderer.projectileIcon(projectile, Math.round(SPELL_ICON_SIZE * window.devicePixelRatio));
      if (icon) icon.ariaHidden = 'true';
      const seconds = element('strong');
      spellButton.append(icon ?? initial(name), seconds);
      this.spells.append(spellButton);
      this.spellParts.set(id, { button: spellButton, seconds });
    }
    this.root.classList.toggle('play-casts', all.length > 0);
  }

  private coin(): HTMLCanvasElement | null {
    const money = this.options.art.pack.ui?.icons?.money;
    return money ? this.drawIcon(money, PRICE_ICON_SIZE) : null;
  }

  private enemyIcon(id: string): HTMLCanvasElement | null {
    return this.renderer.enemyIcon(id, Math.round(ENEMY_ICON_SIZE * window.devicePixelRatio));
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

  /** Los enemigos de la oleada, con dibujo y número, o las cifras de la torre elegida. Solo se rehace cuando cambia. */
  private showWave({ content, enemies }: WaveButton, lines?: readonly StatLine[]): void {
    const key = JSON.stringify(lines ?? [content, enemies]);
    if (key === this.shownWave) return;
    this.shownWave = key;
    this.waveContent.classList.toggle('play-wave-stats', lines !== undefined);
    if (lines) {
      setText(this.waveLead, '');
      setText(this.waveBoss, '');
      this.waveContent.replaceChildren(...statSpans(lines));
      return;
    }
    const items = enemies.map(({ id, name, count, boss }) => {
      const drawing = this.enemyIcon(id);
      const item = element('span', boss ? 'play-wave-enemy play-wave-enemy-boss' : 'play-wave-enemy');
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
    setText(this.waveBoss, enemies.some(({ boss }) => boss) ? this.options.say('bossWave') : '');
    this.waveContent.replaceChildren(...(items.length > 0 ? items : [content]));
  }

  private bottomBar(): HTMLElement {
    const next = this.waveInfo;
    next.title = this.options.say('seeEnemies');
    const title = element('span', 'play-wave-title');
    title.append(this.waveTitle, this.waveCountdown, this.waveLead, this.waveBoss);
    next.append(title, ' ', this.waveContent);

    const towers = element('div', 'play-towers');
    for (const { id, name, cost } of buildBar(this.game)) {
      const towerButton = button('play-tower', () => {
        this.send({ type: 'choose', towerId: id });
        // Sus cifras ocupan sitio de la barra: que no la tapen.
        this.update();
        towerButton.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
      const drawing = this.renderer.towerIcon(id, Math.round(ICON_SIZE * window.devicePixelRatio));
      const icon = element('span', 'play-tower-icon', drawing ? '' : initial(name));
      if (drawing) {
        icon.classList.add('play-tower-drawing');
        icon.append(drawing);
      } else icon.style.background = colorFor(id);
      icon.ariaHidden = 'true';
      const price = element('strong', 'play-money play-tower-cost', formatNumber(cost));
      const coin = this.coin();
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
      if (event.pointerType === 'mouse' || this.interaction.mode === 'aiming') this.send({ type: 'point', cell: this.cellOf(event), at: this.pointOf(event) });
    }, { signal });
    // Con el dedo, el área se ve desde que se apoya, y se lanza al levantarlo.
    canvas.addEventListener('pointerdown', (event) => {
      if (this.interaction.mode === 'aiming' && event.isPrimary) this.send({ type: 'point', cell: this.cellOf(event), at: this.pointOf(event) });
    }, { signal });
    canvas.addEventListener('pointercancel', () => {
      if (this.interaction.mode === 'aiming') this.send({ type: 'point', cell: null, at: null });
    }, { signal });
    canvas.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') this.send({ type: 'point', cell: null });
    }, { signal });
    // Al soltar y no al pulsar: así un dedo puede corregir antes de levantarse.
    canvas.addEventListener('pointerup', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      // El lápiz va como el dedo: tampoco se ve lo que hay debajo.
      const pointer = event.pointerType === 'mouse' ? 'mouse' : 'touch';
      this.send({ type: 'press', cell: this.cellOf(event), at: this.pointOf(event), pointer, tower: this.towerUnder(event)?.id });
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
      [...this.spellParts.values()][SPELL_KEYS.indexOf(event.key.toLowerCase())]?.button.click();
      this.card.press(ACTION_KEYS.indexOf(event.key.toLowerCase()));
    }, { signal });
  }

  private send(input: UserInput): void {
    const { game } = this;
    if (game.finished) return;
    const outcome = interact(this.interaction, input, (id, col, row) => game.canBuild(id, col, row));
    this.interaction = outcome.state;
    if (outcome.build) game.build(outcome.build.towerId, ...outcome.build.cell);
    if (outcome.cast) game.spells?.cast(outcome.cast.spellId, outcome.cast.x, outcome.cast.y);
    if (outcome.refused !== undefined) this.say(refusalText(outcome.refused, this.options.say));
    else if (input.type === 'choose' && outcome.state.mode === 'placing') {
      const payable = game.def.towers[outcome.state.towerId]!.cost <= game.money;
      this.say(this.options.say(payable ? 'chooseCell' : 'refusedMoney'));
    }
    else if (input.type === 'aim' && outcome.state.mode === 'aiming') this.say(this.options.say('spellAim'));
    else if (input.type !== 'point') this.say('');
  }

  private say(text: string): void {
    clearTimeout(this.messageTimer);
    this.message.textContent = text;
    if (text) this.messageTimer = window.setTimeout(() => (this.message.textContent = ''), MESSAGE_MS);
  }

  /** Una vez por oleada, en cuanto se sabe que es la siguiente. */
  private announceBoss(): void {
    const { game } = this;
    const name = this.announced === game.wave ? null : bossAhead(game);
    if (name === null) return;
    this.announced = game.wave;
    this.say(this.options.say('bossAhead', { name }));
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
    // De pie no cabe arriba: sale sobre el mapa, en pausa.
    if (layout === 'portrait') this.map.append(this.soundButton);
    else this.pauseButton.before(this.soundButton);
    // Tampoco caben: van junto a la oleada.
    (layout === 'portrait' ? this.waveInfo : this.soundButton)[layout === 'portrait' ? 'after' : 'before'](this.spells);
    this.layout = layout;
  }

  private resize(): void {
    this.renderer.resize(this.map.clientWidth, this.map.clientHeight, window.devicePixelRatio, this.renderer.headroom);
    // Cambiar el tamaño borra el lienzo: se repinta ya, sin esperar al siguiente fotograma.
    this.renderer.render(this.marks());
  }

  /** La torre de la barra que se está colocando. */
  private chosen(): string | null {
    const { interaction } = this;
    return interaction.mode === 'placing' || interaction.mode === 'confirming' ? interaction.towerId : null;
  }

  /** La torre construida de la que se ve la ficha. */
  private selected(): Tower | undefined {
    const { interaction } = this;
    return interaction.mode === 'selected' ? this.game.towers.find(({ id }) => id === interaction.tower) : undefined;
  }

  /** Lo que se señala sobre el mapa. */
  private marks(): RenderOptions {
    const { game, interaction } = this;
    if (interaction.mode === 'idle' || interaction.mode === 'wave' || game.finished) return {};
    if (interaction.mode === 'selected') {
      const tower = this.selected();
      return tower ? { range: { x: tower.x, y: tower.y, range: tower.stats.range } } : {};
    }
    if (interaction.mode === 'aiming') {
      const spell = game.def.spells?.[interaction.spellId];
      return interaction.at && spell ? { range: { ...interaction.at, range: spell.radius } } : {};
    }
    const { towerId, cell } = interaction;
    return { placing: { towerId, cell, valid: cell !== null && game.canBuild(towerId, ...cell).ok } };
  }

  /** La torre que se ha tocado. Los dibujos son más altos que su casilla: vale también la parte de arriba. */
  private towerUnder(event: PointerEvent): Tower | undefined {
    for (const lower of [0, 0.5]) {
      const cell = this.cellOf(event, lower);
      const tower = cell && this.game.towerAt(...cell);
      if (tower) return tower;
    }
    return undefined;
  }

  /** La casilla de un toque, o la que hay `lower` casillas más abajo en la pantalla. */
  private cellOf(event: PointerEvent, lower = 0): Cell | null {
    const { view } = this.renderer;
    if (!view) return null;
    const box = this.canvas.getBoundingClientRect();
    return cellAt(view, (event.clientX - box.left) * view.density, (event.clientY - box.top) * view.density + lower * view.cell);
  }

  /** El punto exacto del mapa que se señala, o `null` si cae fuera. */
  private pointOf(event: PointerEvent): Point | null {
    const { view } = this.renderer;
    if (!view || !this.cellOf(event)) return null;
    const box = this.canvas.getBoundingClientRect();
    return fromScreen(view, (event.clientX - box.left) * view.density, (event.clientY - box.top) * view.density);
  }

  /** La ficha va al lado contrario de su torre: de pie, arriba o abajo; en el resto, a un lado. */
  private placeCard(): void {
    const { game, card } = this;
    const { view } = this.renderer;
    const tower = this.selected();
    card.show(tower && view ? towerPanel(game, tower, this.options.say) : null);
    if (!tower || !view) return;
    const { x, y } = toScreen(view, tower.x, tower.y);
    const after = this.layout === 'portrait' ? y > view.height / 2 : x > view.width / 2;
    card.root.classList.toggle('play-card-before', after);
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

  /** Segundos desde que acabó la partida. Pasado un momento, sale la ventana que dice cómo. */
  private updateEnd(): number {
    if (!this.game.finished) return 0;
    if (!this.ending) {
      // La victoria se apunta ya: se puede salir antes de que salga la ventana.
      this.ending = { at: performance.now(), offer: (this.game.phase === 'won' && this.options.onWin?.()) || {} };
      this.say('');
    }
    const since = (performance.now() - this.ending.at) / 1000;
    if (since >= END_DELAY && !this.endShown) {
      this.endShown = true;
      this.showEnd(this.ending.offer);
    }
    return since;
  }

  private showEnd({ stars, text, onNext }: WinOffer): void {
    const { say } = this.options;
    const end = endScreen(this.game, say, this.options.record);
    if (!end) return;
    const retry = button(onNext ? 'play-button' : 'play-button play-launch', () => this.options.onRetry(), say('retry'));
    const main = onNext ? button('play-button play-launch', onNext, say('nextLevel')) : retry;
    const actions = element('div', 'play-end-actions');
    if (onNext) actions.append(main);
    actions.append(retry, button('play-button', () => this.options.onMenu(), say('backToMenu')));
    const title = element('h2', '', end.title);
    const box = element('div', 'play-end-box');
    box.role = 'dialog';
    box.ariaLabel = end.title;
    box.append(title);
    if (stars) box.append(starRow(stars, say));
    box.append(element('p', '', end.detail));
    if (this.options.difficulty) box.append(element('p', 'play-end-difficulty', say('playedOn', { difficulty: this.options.difficulty })));
    if (stars?.next) box.append(element('p', '', starHint(stars.next, say)));
    if (text) box.append(element('p', '', text));
    box.append(actions);
    // Lo de detrás deja de responder, también al teclado.
    for (const part of this.root.children) if (part instanceof HTMLElement) part.inert = true;
    const overlay = element('div', 'play-end');
    overlay.append(box);
    this.root.append(overlay);
    main.focus();
  }
}
