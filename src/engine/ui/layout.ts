/** Cómo se reparte la pantalla de la partida. */
export type Layout =
  /** Barras arriba y abajo, apretadas: móvil de pie. */
  | 'portrait'
  /** Barras a los lados del mapa: móvil tumbado. */
  | 'compact'
  /** Barras arriba y abajo, con sitio: tableta y escritorio. */
  | 'wide';

/** Por debajo de este alto, unas barras arriba y abajo se comen el mapa. */
const LOW = 500;
/** Hasta este ancho no caben los nombres en las barras. */
const NARROW = 720;

/** Ancho de las barras en la disposición compacta, en píxeles CSS. */
export const SIDES = { left: 84, right: 100 } as const;

/** La disposición para un hueco en píxeles CSS, ya sin las zonas que tapa el móvil. */
export function layoutFor(width: number, height: number): Layout {
  if (width > height && height < LOW) return 'compact';
  return width <= NARROW ? 'portrait' : 'wide';
}
