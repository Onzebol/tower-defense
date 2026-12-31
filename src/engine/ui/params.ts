export interface Params {
  game: string | null;
  level: string | null;
  /** Aspecto: el id de un paquete de arte, o `formas`. */
  art: string | null;
  /** Con `&libre` se abren todos los niveles de una campaña, para probarlos. */
  free: boolean;
}

/** Lee `?game=almenas&level=camino-real&art=dibujos`. */
export function parseParams(search: string): Params {
  const params = new URLSearchParams(search);
  return { game: params.get('game'), level: params.get('level'), art: params.get('art'), free: params.has('libre') };
}

export function playUrl(game: string, level: string, art?: string, free = false): string {
  return `?${new URLSearchParams({ game, level, ...(art !== undefined && { art }) })}${free ? '&libre' : ''}`;
}
