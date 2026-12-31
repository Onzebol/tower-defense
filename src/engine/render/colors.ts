/** Cuentas con colores hexadecimales, sin navegador. */

export const isHex = (value: unknown): value is string => typeof value === 'string' && /^#([\da-f]{3}|[\da-f]{6})$/i.test(value);

/** `#1AF` → `#11aaff`. */
export const longHex = (color: string): string =>
  (color.length === 4 ? `#${[...color.slice(1)].map((digit) => digit + digit).join('')}` : color).toLowerCase();

const channels = (color: string): number[] => [1, 3, 5].map((at) => parseInt(longHex(color).slice(at, at + 2), 16));

/** `part` del primero, de 0 a 1, y el resto del segundo. */
export function mix(first: string, second: string, part: number): string {
  const other = channels(second);
  const mixed = channels(first).map((value, i) => Math.round(value * part + other[i]! * (1 - part)));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

/** Contraste entre dos colores según WCAG: de 1 a 21. Para leer bien, 4,5 o más. */
export function contrast(a: string, b: string): number {
  const light = (color: string): number => {
    const [red, green, blue] = channels(color).map((value) => {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return red! * 0.2126 + green! * 0.7152 + blue! * 0.0722;
  };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}
