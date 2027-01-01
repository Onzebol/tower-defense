export interface Params {
  game: string | null;
  level: string | null;
  /** Aspecto: el id de un paquete de arte, o `formas`. */
  art: string | null;
  /** El id de una dificultad del juego. */
  difficulty: string | null;
  /** Con `&libre` se abren todos los niveles de una campaña, para probarlos. */
  free: boolean;
  /** Con `&mejoras`, la pantalla de las mejoras permanentes de ese juego. */
  perks: boolean;
  /** Con `&infinito`, el modo infinito de ese mapa. */
  endless: boolean;
  /** Mecánicas que se encienden y se apagan para esta partida. */
  on: string[];
  off: string[];
}

/** Lee `?game=almenas&level=camino-real&art=dibujos&on=flying&off=selling,upgrades`. */
export function parseParams(search: string): Params {
  const params = new URLSearchParams(search);
  const list = (key: string): string[] => (params.get(key) ?? '').split(',').map((id) => id.trim()).filter((id) => id !== '');
  return { game: params.get('game'), level: params.get('level'), art: params.get('art'), difficulty: params.get('difficulty'), free: params.has('libre'), perks: params.has('mejoras'), endless: params.has('infinito'), on: list('on'), off: list('off') };
}

export interface PlayOptions {
  art?: string | undefined;
  difficulty?: string | undefined;
  free?: boolean;
  endless?: boolean;
  on?: readonly string[];
  off?: readonly string[];
}

export function playUrl(game: string, level: string, { art, difficulty, free = false, endless = false, on = [], off = [] }: PlayOptions = {}): string {
  const params = new URLSearchParams({ game, level, ...(art !== undefined && { art }), ...(difficulty !== undefined && { difficulty }) });
  if (on.length > 0) params.set('on', on.join());
  if (off.length > 0) params.set('off', off.join());
  // Las comas valen en una dirección, y así se lee.
  return `?${params.toString().replaceAll('%2C', ',')}${endless ? '&infinito' : ''}${free ? '&libre' : ''}`;
}

export const perksUrl = (game: string, { art, free = false }: Pick<PlayOptions, 'art' | 'free'> = {}): string =>
  `?${new URLSearchParams({ game, ...(art !== undefined && { art }) }).toString()}&mejoras${free ? '&libre' : ''}`;
