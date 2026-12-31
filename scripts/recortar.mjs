/**
 * Lógica de `preparar-imagenes.mjs`: quitar el fondo de una hoja de dibujos y
 * encontrar cada uno. Trabaja con píxeles RGBA y no toca ficheros. Los tipos
 * están en `recortar.d.mts`.
 */

/** Distancia de color al fondo hasta la que un píxel es fondo. */
const TOLERANCE = 60;
/** Píxeles de contorno en los que se busca mezcla con el fondo. */
const RIM = 3;
/** Un dibujo con menos de esta parte de los píxeles del mayor es una mota. */
const SPECK = 0.005;
/** Parte de abajo de un dibujo que se toma por su peana. */
const BASE = 0.12;

export function removeBackground({ width, height, data }, { tolerance = TOLERANCE, interior = false } = {}) {
  const background = backgroundColor({ width, height, data }, tolerance);
  const isBackground = (i) =>
    Math.hypot(data[i * 4] - background[0], data[i * 4 + 1] - background[1], data[i * 4 + 2] - background[2]) <= tolerance;

  // Solo es fondo lo que se alcanza desde el borde: un verde de dentro se queda.
  const depth = new Uint8Array(width * height).fill(255);
  let front = borderOf(width, height).filter((i) => isBackground(i));
  for (const i of front) depth[i] = 0;
  for (const i of front) {
    for (const next of neighbours(i, width, height)) {
      if (depth[next] === 0 || !isBackground(next)) continue;
      depth[next] = 0;
      front.push(next);
    }
  }

  const clean = Uint8ClampedArray.from(data);
  for (const i of front) clean.fill(0, i * 4, i * 4 + 4);

  const tint = tintMeter(background);
  const full = tint(background);
  for (let ring = 1; ring <= RIM; ring++) {
    const reached = [];
    for (const i of front) {
      for (const next of neighbours(i, width, height)) {
        if (depth[next] !== 255) continue;
        depth[next] = ring;
        reached.push(next);
        // El color propio se busca al lado: el de un rojo vivo tira al lado
        // contrario del fondo, y sin contar con eso parecería menos mezclado.
        const own = Math.min(...neighbours(next, width, height).map((side) => tint(data.subarray(side * 4, side * 4 + 3))));
        unmix(clean, next * 4, background, tint(clean.subarray(next * 4, next * 4 + 3)), Math.min(0, own), full);
      }
    }
    front = reached;
  }
  if (interior) {
    for (let i = 0; i < depth.length; i++) {
      if (depth[i] !== 255) continue;
      if (isBackground(i)) clean.fill(0, i * 4, i * 4 + 4);
      else unmix(clean, i * 4, background, tint(clean.subarray(i * 4, i * 4 + 3)), 0, full);
    }
  }
  return { width, height, data: clean };
}

export function findDrawings({ width, height, data }, { join = Math.max(3, Math.round(Math.max(width, height) * 0.03)) } = {}) {
  let parts = [];
  const seen = new Uint8Array(width * height);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || data[start * 4 + 3] === 0) continue;
    seen[start] = 1;
    const pixels = [start];
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (const i of pixels) {
      const x = i % width;
      const y = (i - x) / width;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
      for (const next of neighbours(i, width, height)) {
        if (seen[next] || data[next * 4 + 3] === 0) continue;
        seen[next] = 1;
        pixels.push(next);
      }
    }
    parts.push({ left, top, right, bottom, area: pixels.length });
  }

  parts = joinClose(parts, join);
  const largest = parts.reduce((most, { area }) => Math.max(most, area), 0);
  const drawings = parts.filter(({ area }) => area >= largest * SPECK);
  return readingOrder(drawings).map(({ left, top, right, bottom }) => ({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  }));
}

export function crop(picture, box, margin = 0) {
  const width = box.width + margin * 2;
  const height = box.height + margin * 2;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < box.height; row++) {
    const from = ((box.y + row) * picture.width + box.x) * 4;
    data.set(picture.data.subarray(from, from + box.width * 4), ((row + margin) * width + margin) * 4);
  }
  return { width, height, data };
}

export function joinFrames(frames) {
  const centers = frames.map(weightCenter);
  const half = Math.ceil(Math.max(...frames.map(({ width }, i) => Math.max(centers[i], width - centers[i]))));
  const column = half * 2;
  const height = Math.max(...frames.map((frame) => frame.height));
  const width = column * frames.length;
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [i, frame] of frames.entries()) {
    const left = i * column + Math.min(column - frame.width, Math.max(0, half - Math.round(centers[i])));
    for (let row = 0; row < frame.height; row++) {
      const line = frame.data.subarray(row * frame.width * 4, (row + 1) * frame.width * 4);
      data.set(line, ((height - frame.height + row) * width + left) * 4);
    }
  }
  return { width, height, data };
}

export function joinCells(picture, boxes, [cols, rows], margin = 0) {
  const cell = { width: picture.width / cols, height: picture.height / rows };
  // Dónde queda cada dibujo dentro de su celda, que es la de su centro.
  const places = boxes.map(({ x, y, width, height }) => {
    const left = x - Math.round(Math.floor((x + width / 2) / cell.width) * cell.width);
    const top = y - Math.round(Math.floor((y + height / 2) / cell.height) * cell.height);
    if (left < 0 || top < 0 || left + width > Math.ceil(cell.width) || top + height > Math.ceil(cell.height)) {
      throw new Error(`El dibujo en ${x}, ${y}, de ${width}×${height}, se sale de su celda: ¿es una rejilla de ${cols}×${rows}?`);
    }
    return { left, top };
  });
  const fromX = Math.min(...places.map(({ left }) => left));
  const fromY = Math.min(...places.map(({ top }) => top));
  const column = Math.max(...places.map(({ left }, i) => left + boxes[i].width)) - fromX + margin * 2;
  const height = Math.max(...places.map(({ top }, i) => top + boxes[i].height)) - fromY + margin * 2;
  const width = column * boxes.length;
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [i, box] of boxes.entries()) {
    const cut = crop(picture, box);
    const left = i * column + margin + places[i].left - fromX;
    const top = margin + places[i].top - fromY;
    for (let row = 0; row < cut.height; row++) {
      data.set(cut.data.subarray(row * cut.width * 4, (row + 1) * cut.width * 4), ((top + row) * width + left) * 4);
    }
  }
  return { width, height, data };
}

export function joinAngles(cuts, angles) {
  if (cuts.length === 0 || cuts.length % angles !== 0) {
    throw new Error(`Hay ${cuts.length} dibujos de la misma pieza: con ${angles} ángulos tiene que ser múltiplo de ${angles}.`);
  }
  const frames = cuts.length / angles;
  const centers = cuts.map(baseCenter);
  const half = Math.ceil(Math.max(...cuts.map(({ width }, i) => Math.max(centers[i], width - centers[i]))));
  const column = half * 2;
  const line = Math.max(...cuts.map(({ height }) => height));
  const width = column * frames;
  const height = line * angles;
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [i, cut] of cuts.entries()) {
    const left = Math.floor(i / angles) * column + Math.max(0, half - Math.round(centers[i]));
    const top = (i % angles) * line + line - cut.height;
    for (let row = 0; row < cut.height; row++) {
      data.set(cut.data.subarray(row * cut.width * 4, (row + 1) * cut.width * 4), ((top + row) * width + left) * 4);
    }
  }
  return { width, height, data };
}

/**
 * El centro a lo ancho de lo que apoya en el suelo: lo que no se mueve al girar
 * una pieza sobre su peana. Lo que es mucho más fino que un pie, como la punta
 * de un bastón, no cuenta.
 */
function baseCenter({ width, height, data }) {
  const top = Math.floor(height * (1 - BASE));
  const touches = (x) => {
    for (let y = top; y < height; y++) if (data[(y * width + x) * 4 + 3] >= 128) return true;
    return false;
  };
  const supports = [];
  for (let x = 0; x < width; x++) {
    if (!touches(x)) continue;
    const last = supports.at(-1);
    if (last?.right === x) last.right++;
    else supports.push({ left: x, right: x + 1 });
  }
  const widest = Math.max(0, ...supports.map(({ left, right }) => right - left));
  const feet = supports.filter(({ left, right }) => right - left >= widest / 2);
  return feet.length === 0 ? width / 2 : (feet[0].left + feet.at(-1).right) / 2;
}

/** Dónde cae a lo ancho el peso del dibujo: el centro de su caja se movería con cada zancada. */
function weightCenter({ width, height, data }) {
  let total = 0;
  let sum = 0;
  for (let i = 0; i < width * height; i++) {
    const alpha = data[i * 4 + 3];
    total += alpha;
    sum += alpha * ((i % width) + 0.5);
  }
  return total === 0 ? width / 2 : sum / total;
}

/** El color que más se repite en el borde: la mediana de cada canal. */
function backgroundColor({ width, height, data }, tolerance) {
  const border = borderOf(width, height);
  const color = [0, 1, 2].map((channel) => {
    const values = border.map((i) => data[i * 4 + channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  });
  const alike = border.filter(
    (i) => Math.hypot(...color.map((value, channel) => data[i * 4 + channel] - value)) <= tolerance,
  ).length;
  const share = Math.floor((alike / border.length) * 100);
  if (share < 90) {
    throw new Error(`El fondo no es de un color liso: solo coincide el ${share} % del borde. Hace falta el 90 %.`);
  }
  if (tintMeter(color)(color) < 100) {
    throw new Error(`El fondo es rgb(${color.join(', ')}), un color apagado. Tiene que ser verde o magenta puros.`);
  }
  return color;
}

/**
 * Mide cuánto tira un color hacia el del fondo: lo que sus canales altos
 * sobresalen de los bajos. En verde es `g - max(r, b)`; en magenta, `min(r, b) - g`.
 */
function tintMeter(background) {
  const middle = (Math.max(...background) + Math.min(...background)) / 2;
  const high = [0, 1, 2].filter((channel) => background[channel] > middle);
  const low = [0, 1, 2].filter((channel) => background[channel] <= middle);
  return (color) =>
    high.length === 0 ? 0 : Math.min(...high.map((c) => color[c])) - Math.max(...low.map((c) => color[c]));
}

/**
 * Separa un píxel del contorno en su color y la parte de fondo que lleva
 * mezclada. `tint` es lo que tira hacia el fondo, y `own`, lo que tiraría sin él.
 */
function unmix(data, at, background, tint, own, full) {
  if (tint < full * 0.04) return;
  const share = Math.min(1, (tint - own) / (full - own));
  const alpha = 1 - share;
  for (let channel = 0; channel < 3; channel++) {
    data[at + channel] = alpha === 0 ? 0 : (data[at + channel] - background[channel] * share) / alpha;
  }
  data[at + 3] = Math.round(data[at + 3] * alpha);
}

/** Une las piezas cuyas cajas están a `gap` píxeles o menos, hasta que no quede ninguna. */
function joinClose(parts, gap) {
  const joined = [];
  for (let part of parts) {
    for (let i = 0; i < joined.length; ) {
      const other = joined[i];
      const apartX = Math.max(part.left - other.right, other.left - part.right);
      const apartY = Math.max(part.top - other.bottom, other.top - part.bottom);
      if (Math.max(apartX, apartY) > gap) {
        i++;
        continue;
      }
      part = {
        left: Math.min(part.left, other.left),
        top: Math.min(part.top, other.top),
        right: Math.max(part.right, other.right),
        bottom: Math.max(part.bottom, other.bottom),
        area: part.area + other.area,
      };
      joined.splice(i, 1);
      // Ha crecido: puede alcanzar a alguna de las ya vistas.
      i = 0;
    }
    joined.push(part);
  }
  return joined;
}

/** Por filas de arriba abajo, y cada fila de izquierda a derecha. */
function readingOrder(parts) {
  const middle = ({ top, bottom }) => (top + bottom) / 2;
  const rows = [];
  for (const part of [...parts].sort((a, b) => middle(a) - middle(b))) {
    const row = rows.at(-1);
    if (row && middle(part) < row.bottom) {
      row.parts.push(part);
      row.bottom = Math.max(row.bottom, part.bottom);
    } else rows.push({ bottom: part.bottom, parts: [part] });
  }
  return rows.flatMap((row) => row.parts.sort((a, b) => a.left - b.left));
}

function borderOf(width, height) {
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);
  return border;
}

/** Los ocho de alrededor. */
function neighbours(i, width, height) {
  const x = i % width;
  const y = (i - x) / width;
  const around = [];
  for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row++) {
    for (let col = Math.max(0, x - 1); col <= Math.min(width - 1, x + 1); col++) {
      if (col !== x || row !== y) around.push(row * width + col);
    }
  }
  return around;
}
