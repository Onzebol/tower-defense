import type { Say } from '../strings';
import { button } from './dom';
import './soundButton.css';

/** Lo que necesita el botón. */
export interface SoundSwitch {
  readonly muted: boolean;
  toggle(): void;
}

const SPEAKER = '<path d="M3 9v6h4l5 4V5L7 9z"/>';
const ICONS = {
  on: `${SPEAKER}<path class="sound-line" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>`,
  off: `${SPEAKER}<path class="sound-line" d="m16 9 6 6m0-6-6 6"/>`,
};

/** Quita y pone el sonido. Su dibujo toma el color del texto. */
export function soundButton(className: string, sound: SoundSwitch, say: Say): HTMLButtonElement {
  const created = button(`${className} sound-button`, () => {
    sound.toggle();
    show();
  });
  const show = (): void => {
    created.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${sound.muted ? ICONS.off : ICONS.on}</svg>`;
    created.ariaLabel = created.title = say(sound.muted ? 'soundOn' : 'soundOff');
  };
  show();
  return created;
}
