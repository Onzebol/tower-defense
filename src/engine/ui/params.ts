export interface Params {
  game: string | null;
  level: string | null;
}

/** Lee `?game=almenas&level=camino-real`. */
export function parseParams(search: string): Params {
  const params = new URLSearchParams(search);
  return { game: params.get('game'), level: params.get('level') };
}

export function playUrl(game: string, level: string): string {
  return `?${new URLSearchParams({ game, level })}`;
}
