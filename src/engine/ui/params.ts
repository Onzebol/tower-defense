export interface Params {
  game: string | null;
  level: string | null;
  /** Aspecto: el id de un paquete de arte, o `formas`. */
  art: string | null;
}

/** Lee `?game=almenas&level=camino-real&art=dibujos`. */
export function parseParams(search: string): Params {
  const params = new URLSearchParams(search);
  return { game: params.get('game'), level: params.get('level'), art: params.get('art') };
}

export function playUrl(game: string, level: string, art?: string): string {
  return `?${new URLSearchParams({ game, level, ...(art !== undefined && { art }) })}`;
}
