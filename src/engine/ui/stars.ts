import type { StarResult } from '../core/stars';
import type { Say } from '../strings';
import { element } from './dom';
import './stars.css';

/** Una fila con las estrellas conseguidas y las que faltan. */
export function starRow({ won, total }: Pick<StarResult, 'won' | 'total'>, say: Say): HTMLElement {
  const row = element('span', 'stars');
  // Una marca guardada puede pasar del máximo si el juego ha quitado límites.
  const filled = Math.min(won, total);
  row.role = 'img';
  row.ariaLabel = say('starsWon', { won: filled, total });
  row.append('★'.repeat(filled), element('span', 'stars-missing', '★'.repeat(total - filled)));
  return row;
}

/** El total de un juego: «★ 7 de 18». */
export function starCount({ won, total }: { won: number; total: number }, say: Say): HTMLElement {
  const count = element('p', 'stars-count');
  const icon = element('span', 'stars', '★');
  icon.ariaHidden = 'true';
  const text = element('span', '', say('starsTotal', { won, total }));
  text.role = 'img';
  text.ariaLabel = say('starsWon', { won, total });
  count.append(icon, ' ', text);
  return count;
}

export const starHint = ({ stars, lives }: NonNullable<StarResult['next']>, say: Say): string =>
  say('starsNext', { stars, lives: lives === 1 ? say('oneLife') : say('manyLives', { lives }) });
