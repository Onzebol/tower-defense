/**
 * De un marco dibujado sobre magenta, deja solo la franja del borde: el fondo y
 * la superficie de dentro quedan transparentes. `data` es RGBA y `thickness` el
 * ancho de la franja, en píxeles.
 */
export function borderBand(data, width, height, thickness) {
  const magenta = (i) => (Math.min(data[i * 4], data[i * 4 + 2]) - data[i * 4 + 1]) / 255;
  const reach = thickness + 2;

  // Distancia al fondo: primero en cada columna y después entre columnas.
  const column = new Float64Array(width * height).fill(Infinity);
  for (let x = 0; x < width; x++) {
    for (const [start, end, step] of [[0, height, 1], [height - 1, -1, -1]]) {
      let away = 0;
      for (let y = start; y !== end; y += step) {
        const i = y * width + x;
        away = magenta(i) > 0.8 ? 0 : away + 1;
        column[i] = Math.min(column[i], away);
      }
    }
  }

  const out = new Uint8Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let away = Infinity;
      for (let k = x - reach; k <= x + reach; k++) {
        // Lo de fuera de la imagen también es fondo.
        const down = k < 0 || k >= width ? 0 : column[y * width + k];
        away = Math.min(away, Math.hypot(k - x, down));
      }
      if (away === 0 || away >= reach) continue;
      const i = y * width + x;
      // En el canto, el color viene mezclado con el fondo: se separa.
      const mixed = away < 3 ? Math.max(0, magenta(i)) : 0;
      const solid = 1 - mixed;
      const inner = Math.min(1, (reach - away) / 2);
      for (let c = 0; c < 3; c++) {
        const color = (data[i * 4 + c] - mixed * (c === 1 ? 0 : 255)) / solid;
        out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(color)));
      }
      out[i * 4 + 3] = Math.round(255 * solid * inner);
    }
  }
  return out;
}
