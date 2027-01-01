import { Crowd, lengthOf, soundFor, type ArtSounds, type Cue, type Sound } from './sounds';

const KEY = 'tower-defense/silencio';

/** Si el jugador ha quitado el sonido. Vale para todos los juegos, y se recuerda. */
export class Muted {
  private chosen: boolean | null = null;

  /** `open` puede lanzar: hay navegadores que prohíben hasta mirar el almacén. */
  constructor(private readonly open: () => Pick<Storage, 'getItem' | 'setItem'>) {}

  get value(): boolean {
    if (this.chosen !== null) return this.chosen;
    try {
      return this.open().getItem(KEY) === 'sí';
    } catch {
      return false;
    }
  }

  set value(muted: boolean) {
    this.chosen = muted;
    try {
      this.open().setItem(KEY, muted ? 'sí' : 'no');
    } catch {
      // Queda en memoria.
    }
  }
}

/** Lo que tarda en empezar una capa: de golpe del todo, chasquea. */
const ATTACK = 0.004;
/** Casi silencio: una subida exponencial no puede salir de cero. */
const QUIET = 0.0001;
/** A qué parte de su volumen llega una capa al acabar. Más baja, se apagaría tan deprisa que apenas se oiría. */
const TAIL = 0.03;

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseOf(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}

/** Prepara un sonido para que empiece en `at`. `pitch` lo hace más agudo o más grave. */
export function schedule(ctx: BaseAudioContext, out: AudioNode, sound: Sound, at: number, pitch = 1): void {
  for (const { wave = 'sine', from, to = from, time, volume = 0.5, delay = 0 } of sound) {
    const start = at + delay;
    const end = start + time;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(QUIET, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, QUIET), start + Math.min(ATTACK, time / 2));
    gain.gain.exponentialRampToValueAtTime(Math.max(volume * TAIL, QUIET), end - Math.min(ATTACK, time / 4));
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(out);
    let source: AudioScheduledSourceNode;
    let tone: AudioParam;
    if (wave === 'noise') {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseOf(ctx);
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      noise.connect(band).connect(gain);
      [source, tone] = [noise, band.frequency];
    } else {
      const oscillator = ctx.createOscillator();
      oscillator.type = wave;
      oscillator.connect(gain);
      [source, tone] = [oscillator, oscillator.frequency];
    }
    tone.setValueAtTime(from * pitch, start);
    tone.exponentialRampToValueAtTime(to * pitch, end);
    source.start(start);
    source.stop(end);
  }
}

/** El volumen de todo junto, con un freno para que muchos a la vez no saturen. */
export function output(ctx: BaseAudioContext): AudioNode {
  const volume = ctx.createGain();
  volume.gain.value = 0.5;
  volume.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  return volume;
}

/** Hace sonar las cosas. El navegador no deja hasta que el jugador toca algo: lo de antes se pierde. */
export class SoundPlayer {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private readonly crowd = new Crowd();
  /** Está despertando: lo que se pida sonará en cuanto pueda. */
  private waking = false;

  constructor(private readonly setting: { value: boolean }) {
    for (const event of ['pointerup', 'keydown', 'click'] as const) window.addEventListener(event, () => this.wake(), { capture: true });
  }

  get muted(): boolean {
    return this.setting.value;
  }

  toggle(): void {
    this.setting.value = !this.muted;
    if (this.muted) void this.ctx?.suspend();
    else this.wake();
  }

  play(pack: { sounds?: ArtSounds }, cue: Cue): void {
    const { ctx, out } = this;
    if (this.muted || !ctx || !out || (ctx.state !== 'running' && !this.waking)) return;
    const sound = soundFor(pack, cue);
    if (sound.length === 0 || !this.crowd.admit(cue, ctx.currentTime, lengthOf(sound))) return;
    // Un poco distinto cada vez: el mismo disparo repetido cansa.
    schedule(ctx, out, sound, ctx.currentTime, 'projectile' in cue || cue.kind === 'kill' ? 0.95 + Math.random() * 0.1 : 1);
  }

  /** Con cada toque: el iPhone lo duerme al cambiar de aplicación. */
  private wake(): void {
    if (this.muted || typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = output(this.ctx);
    }
    if (this.ctx.state === 'running') return;
    this.waking = true;
    void this.ctx.resume().catch(() => {}).finally(() => (this.waking = false));
  }
}
