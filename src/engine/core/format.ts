/** Número corto para la interfaz: un decimal como mucho y coma decimal. */
export function formatNumber(value: number): string {
  return String(Math.round(value * 10) / 10).replace('.', ',');
}
