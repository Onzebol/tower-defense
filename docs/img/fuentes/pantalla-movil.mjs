// Genera pantalla-movil.html: boceto de la partida en un móvil en vertical.
// El mismo nivel de 16×9 se dibuja traspuesto (9×16) para aprovechar la pantalla.
// Uso: node docs/img/fuentes/pantalla-movil.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const T = 43, COLS = 16, ROWS = 9;      // el nivel, tal cual está en game.json
const PX = 70, PY = 40;                 // esquina del móvil en la imagen
const OX = PX + 2, OY = PY + 52;        // esquina del mapa
// Trasponer: la columna del nivel pasa a ser la vertical de la pantalla.
const px = ([c, r]) => [OX + (r + 0.5) * T, OY + (c + 0.5) * T];
const path = [[-1, 1], [3, 1], [3, 5], [7, 5], [7, 2], [11, 2], [11, 6], [14, 6]];

let m = '';
for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
  m += `<rect x="${OX + r * T}" y="${OY + c * T}" width="${T}" height="${T}" fill="${(c + r) % 2 ? '#69a64d' : '#6fae52'}"/>`;
}
const d = path.map((p, i) => (i ? 'L' : 'M') + px(p).join(',')).join(' ');
m += `<clipPath id="m"><rect x="${OX}" y="${OY}" width="${ROWS * T}" height="${COLS * T}"/></clipPath>`;
m += `<g clip-path="url(#m)" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="#8f7443" stroke-width="${T * 0.86}"/><path d="${d}" stroke="#d9bd84" stroke-width="${T * 0.72}"/></g>`;
for (const p of [[2, 0], [8, 0], [13, 0], [5, 2], [15, 2], [0, 3], [9, 4], [13, 4], [1, 5], [6, 7], [9, 7], [2, 8], [12, 8]]) {
  const [x, y] = px(p);
  m += `<path d="M${x},${y - 14} L${x + 13},${y + 9} L${x - 13},${y + 9} Z" fill="#3d7a3a" stroke="#22421f" stroke-width="2"/>`;
}
// Casilla elegida para construir: marca, alcance y torre translúcida.
const [sx, sy] = px([5, 4]);
m += `<circle cx="${sx}" cy="${sy}" r="${2.6 * T}" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.9)" stroke-width="2" stroke-dasharray="8 6" clip-path="url(#m)"/>`;
m += `<rect x="${sx - T / 2}" y="${sy - T / 2}" width="${T}" height="${T}" fill="rgba(255,255,255,.4)"/>`;
const tower = (cell, letter, color, alpha = 1) => {
  const [x, y] = px(cell);
  return `<g opacity="${alpha}"><rect x="${x - 16}" y="${y - 16}" width="32" height="32" rx="6" fill="${color}" stroke="rgba(0,0,0,.55)" stroke-width="2"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">${letter}</text></g>`;
};
m += tower([2, 2], 'T', '#3f8fd6') + tower([9, 6], 'B', '#c9622f') + tower([9, 3], 'T', '#8a55d6') + tower([5, 4], 'T', '#3f8fd6', 0.75);
const enemy = (c, r, letter, color) => {
  const [x, y] = [OX + r * T, OY + c * T];
  return `<circle cx="${x}" cy="${y}" r="12" fill="${color}" stroke="rgba(0,0,0,.55)" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${letter}</text>`;
};
m += enemy(1.2, 1.5, 'P', '#c94f4f') + enemy(2.4, 1.5, 'P', '#c94f4f') + enemy(3.5, 2.8, 'J', '#d6913a') + enemy(3.5, 4.3, 'P', '#c94f4f') + enemy(7.5, 4.1, 'C', '#7d8697');
const [gx, gy] = px([14, 6]);
const hex = [0, 1, 2, 3, 4, 5].map((i) => `${gx + Math.cos(i * Math.PI / 3) * 24},${gy + Math.sin(i * Math.PI / 3) * 24}`).join(' ');
m += `<polygon points="${hex}" fill="#3f6fc4" stroke="rgba(0,0,0,.55)" stroke-width="2"/><text x="${gx}" y="${gy + 7}" text-anchor="middle" font-size="20" fill="#fff">★</text>`;

const W = ROWS * T + 4, H = 52 + COLS * T + 104;   // tamaño del móvil
const note = (n, y, title, text) => `<div class="note" style="top:${y}px"><b>${n}</b><div><strong>${title}</strong><br>${text}</div></div>`;
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="estilo.css">
<style>
.phone { position:absolute; left:${PX - 12}px; top:${PY - 12}px; width:${W + 24}px; height:${H + 24}px; border-radius:38px; background:#11151c; box-shadow:0 6px 24px rgba(0,0,0,.25); }
.screen { position:absolute; left:${PX}px; top:${PY}px; width:${W}px; height:${H}px; border-radius:26px; background:#22301f; overflow:hidden; }
.bar { position:absolute; left:0; width:100%; background:#232a36; color:#eef1f6; }
.stat { display:inline-block; margin:15px 0 0 14px; font-size:17px; font-weight:700; } .stat span { color:#9aa3b5; font-size:11px; font-weight:600; margin-right:4px; }
.b { position:absolute; border-radius:10px; border:2px solid #4b566b; background:#323b4c; color:#eef1f6; font-weight:700; text-align:center; }
.note { position:absolute; left:${PX + W + 70}px; width:${1280 - (PX + W + 70) - 50}px; display:flex; gap:14px; font-size:15.5px; line-height:1.45; color:#3b4252; }
.note b { flex:none; width:30px; height:30px; border-radius:50%; background:#e8632a; color:#fff; text-align:center; line-height:30px; font-size:15px; }
.note strong { color:#1f2430; font-size:16.5px; }
.n { position:absolute; width:28px; height:28px; border-radius:50%; background:#e8632a; color:#fff; font-weight:800; font-size:14px; line-height:28px; text-align:center; border:2px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.4); }
</style>
<body style="width:1280px;height:${PY * 2 + H + 20}px">
<h1 style="left:${PX + W + 70}px;top:44px">La partida en el móvil</h1>
<div class="sub" style="left:${PX + W + 70}px;top:84px;width:640px">El mismo juego y los mismos datos que en el navegador de escritorio. Cambian la colocación de las piezas y la forma de tocar.</div>
<div class="phone"></div>
<div class="screen">
  <div class="bar" style="top:0;height:52px">
    <div class="stat"><span>VIDAS</span>20</div><div class="stat"><span>DINERO</span>170</div><div class="stat"><span>OLEADA</span>3/10</div>
    <div class="b" style="right:60px;top:6px;width:44px;height:40px;line-height:36px;font-size:13px">❚❚</div>
    <div class="b" style="right:8px;top:6px;width:44px;height:40px;line-height:36px;font-size:14px">×1</div>
  </div>
  <div class="bar" style="bottom:0;height:104px">
    ${[['T', '#3f8fd6', 60, true], ['B', '#c9622f', 100, false], ['T', '#8a55d6', 120, false], ['T', '#4fb3c9', 80, false]].map(([l, c, cost, sel], i) =>
      `<div class="b" style="left:${8 + i * 70}px;top:10px;width:62px;height:84px;${sel ? 'border-color:#fff;background:#3d4a61;' : ''}${i === 2 ? 'opacity:.45;' : ''}">
        <div style="margin:8px auto 4px;width:38px;height:38px;border-radius:8px;background:${c};border:2px solid rgba(0,0,0,.55);line-height:34px;font-size:19px">${l}</div>
        <div style="font-size:13px;color:#ffd84a">${cost}</div></div>`).join('')}
    <div class="b" style="right:8px;top:10px;width:${W - 8 - 4 * 70 - 14}px;height:84px;border-color:#c9952f;background:#6b4d14;padding-top:16px;font-size:15px">Lanzar<div style="font-size:13px;font-weight:600;color:#ffe6a8;margin-top:5px">+12 · 12 s</div></div>
  </div>
</div>
<svg class="lines" width="1280" height="${PY * 2 + H + 20}" style="font-family:'Segoe UI',system-ui,sans-serif"><clipPath id="s"><rect x="${PX}" y="${PY + 52}" width="${W}" height="${COLS * T}"/></clipPath><g clip-path="url(#s)">${m}</g></svg>
<div class="b" style="left:${sx - 62}px;top:${sy + 34}px;width:124px;height:46px;line-height:42px;border-color:#4f9a55;background:#2f5a36;font-size:15px;box-shadow:0 2px 8px rgba(0,0,0,.4)">Construir · 60</div>

<div class="n" style="left:${PX + W - 14}px;top:${PY + 12}px">1</div>
<div class="n" style="left:${PX + W - 14}px;top:${PY + 180}px">2</div>
<div class="n" style="left:${sx + 70}px;top:${sy + 42}px">3</div>
<div class="n" style="left:${PX + W - 14}px;top:${PY + H - 70}px">4</div>

${note(1, 170, 'Marcadores y controles arriba', 'Botones de al menos 44 px de lado, alcanzables con el pulgar.')}
${note(2, 270, 'El mapa se traspone en vertical', 'El nivel de 16×9 se dibuja como 9×16: las columnas pasan a ser la vertical de la pantalla. Así las casillas miden 43 px en vez de 24. Las reglas y los datos no cambian: solo la vista.')}
${note(3, 420, 'Construir en dos toques', 'El primer toque elige la casilla y enseña el alcance. El segundo, en «Construir», confirma. Nada depende de pasar el cursor por encima ni del teclado.')}
${note(4, 560, 'Barra inferior', 'Torres a la izquierda y lanzar oleada a la derecha. La ficha de una torre construida sale como hoja desde abajo.')}
<div class="note" style="top:680px"><b style="background:#2f6fdf">✓</b><div><strong>También</strong><br>La partida se pausa sola si la app pasa a segundo plano. Se puede instalar en la pantalla de inicio y jugar sin conexión. Los gestos del navegador (zoom, desplazamiento) no interfieren con el mapa.</div></div>
</body>`;
writeFileSync(fileURLToPath(new URL('./pantalla-movil.html', import.meta.url)), html);
console.log('pantalla-movil.html', PY * 2 + H + 20);
