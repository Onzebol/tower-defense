// Genera pantalla-juego.html: boceto de la pantalla de juego con el aspecto de formas.
// Uso: node docs/img/fuentes/pantalla-juego.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const T = 56, COLS = 16, ROWS = 9, OX = 42, OY = 81;
const path = [[-1, 1], [3, 1], [3, 5], [7, 5], [7, 2], [11, 2], [11, 6], [14, 6]];
const px = ([c, r]) => [OX + (c + 0.5) * T, OY + (r + 0.5) * T];

let map = '';
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  map += `<rect x="${OX + c * T}" y="${OY + r * T}" width="${T}" height="${T}" fill="${(c + r) % 2 ? '#69a64d' : '#6fae52'}"/>`;
}
const d = path.map((p, i) => (i ? 'L' : 'M') + px(p).join(',')).join(' ');
map += `<clipPath id="m"><rect x="${OX}" y="${OY}" width="${COLS * T}" height="${ROWS * T}"/></clipPath>`;
map += `<g clip-path="url(#m)" fill="none" stroke-linejoin="round" stroke-linecap="round">` +
  `<path d="${d}" stroke="#8f7443" stroke-width="${T * 0.86}"/><path d="${d}" stroke="#d9bd84" stroke-width="${T * 0.72}"/></g>`;

for (const p of [[2, 0], [8, 0], [13, 0], [5, 2], [15, 2], [0, 3], [9, 4], [13, 4], [1, 5], [6, 7], [9, 7], [2, 8], [12, 8]]) {
  const [x, y] = px(p);
  map += `<path d="M${x},${y - 18} L${x + 17},${y + 12} L${x - 17},${y + 12} Z" fill="#3d7a3a" stroke="#22421f" stroke-width="2.5"/>`;
}
const [bx, by] = px([6, 3]);
map += `<circle cx="${bx}" cy="${by}" r="${2.3 * T}" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.9)" stroke-width="2" stroke-dasharray="9 7" clip-path="url(#m)"/>`;
map += `<ellipse cx="${bx}" cy="${by + 7}" rx="${T * 0.46}" ry="${T * 0.3}" fill="none" stroke="#fff" stroke-width="3.5"/>`;

const tower = (cell, letter, color, pips = 0) => {
  const [x, y] = px(cell);
  let s = `<rect x="${x - 21}" y="${y - 21}" width="42" height="42" rx="8" fill="${color}" stroke="rgba(0,0,0,.55)" stroke-width="2.5"/>` +
    `<text x="${x}" y="${y + 8}" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">${letter}</text>`;
  for (let i = 0; i < pips; i++) s += `<circle cx="${x + (i - (pips - 1) / 2) * 11}" cy="${y + 23}" r="4" fill="#ffd84a" stroke="#5a3d00" stroke-width="1.5"/>`;
  return s;
};
map += tower([2, 2], 'T', '#3f8fd6', 1) + tower([6, 3], 'B', '#c9622f', 1) + tower([9, 3], 'T', '#8a55d6') + tower([8, 6], 'T', '#4fb3c9');

const enemy = (x, y, letter, color, hp) => {
  const [X, Y] = [OX + x * T, OY + y * T];
  let s = `<circle cx="${X}" cy="${Y}" r="16" fill="${color}" stroke="rgba(0,0,0,.55)" stroke-width="2.5"/>` +
    `<text x="${X}" y="${Y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${letter}</text>`;
  if (hp < 1) s += `<rect x="${X - 19}" y="${Y - 27}" width="38" height="6" fill="rgba(0,0,0,.6)"/><rect x="${X - 18}" y="${Y - 26}" width="${36 * hp}" height="4" fill="${hp > 0.5 ? '#5fd35f' : '#f0c33c'}"/>`;
  return s;
};
map += enemy(1.2, 1.5, 'P', '#c94f4f', 1) + enemy(2.4, 1.5, 'P', '#c94f4f', 1) + enemy(3.5, 2.6, 'J', '#d6913a', 0.7) +
  enemy(3.5, 4.2, 'P', '#c94f4f', 0.45) + enemy(5.3, 5.5, 'J', '#d6913a', 0.8) + enemy(7.5, 4.1, 'C', '#7d8697', 0.6);
const [gx, gy] = px([14, 6]);
const hex = [0, 1, 2, 3, 4, 5].map((i) => `${gx + Math.cos(i * Math.PI / 3) * 31},${gy + Math.sin(i * Math.PI / 3) * 31}`).join(' ');
map += `<polygon points="${hex}" fill="#3f6fc4" stroke="rgba(0,0,0,.55)" stroke-width="2.5"/><text x="${gx}" y="${gy + 9}" text-anchor="middle" font-size="26" fill="#fff">★</text>`;
map += `<text x="${OX + 5.4 * T}" y="${OY + 4.6 * T}" text-anchor="middle" font-size="20" font-weight="800" fill="#ffd84a" stroke="#1c1206" stroke-width="4" paint-order="stroke">+6</text>`;

const badge = (n, x, y) => `<div class="n" style="left:${x}px;top:${y}px">${n}</div>`;
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="estilo.css">
<style>
.bar { position:absolute; left:0; width:1280px; background:#232a36; color:#eef1f6; }
.stat { display:inline-block; margin:13px 0 0 22px; font-size:20px; font-weight:700; }
.stat span { color:#9aa3b5; font-weight:600; font-size:14px; margin-right:6px; }
.btn { position:absolute; border-radius:9px; border:2px solid #4b566b; background:#323b4c; color:#eef1f6; font-weight:700; font-size:15px; text-align:center; }
.card { position:absolute; border-radius:10px; border:2px solid #4b566b; background:#2b3342; color:#eef1f6; }
.n { position:absolute; width:30px; height:30px; border-radius:50%; background:#e8632a; color:#fff; font-weight:800; font-size:16px; line-height:30px; text-align:center; border:2px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.4); }
.leg { position:absolute; font-size:14.5px; line-height:1.35; color:#2b3140; width:590px; }
.leg b { display:inline-block; width:24px; height:24px; border-radius:50%; background:#e8632a; color:#fff; text-align:center; line-height:24px; margin-right:8px; font-size:13px; }
.row { display:flex; justify-content:space-between; font-size:14.5px; padding:5px 0; border-bottom:1px solid #3b4558; }
.row span { color:#9aa3b5; }
</style>
<body style="width:1280px;height:880px">
<div style="position:absolute;left:0;top:0;width:1280px;height:720px;background:#22301f"></div>
<svg class="lines" width="1280" height="720" style="font-family:'Segoe UI',system-ui,sans-serif">${map}</svg>

<div class="bar" style="top:0;height:56px">
  <div class="stat"><span>VIDAS</span>20</div><div class="stat"><span>DINERO</span>170</div><div class="stat"><span>OLEADA</span>3 / 10</div>
  <div class="btn" style="left:1010px;top:10px;width:56px;height:36px;line-height:32px">❚❚</div>
  <div class="btn" style="left:1076px;top:10px;width:56px;height:36px;line-height:32px">×1</div>
  <div class="btn" style="left:1142px;top:10px;width:118px;height:36px;line-height:32px">Menú</div>
</div>

<div class="card" style="left:980px;top:81px;width:280px;height:504px;padding:16px">
  <div style="font-size:19px;font-weight:700">Bombarda</div>
  <div style="font-size:13px;color:#9aa3b5;margin:2px 0 12px">Nivel 2 · solo tierra</div>
  <div class="row"><span>Daño</span>36</div><div class="row"><span>Alcance</span>2,3</div>
  <div class="row"><span>Cadencia</span>0,6/s</div><div class="row"><span>Área</span>1,2</div>
  <div class="btn" style="left:16px;top:226px;width:244px;height:74px;border-color:#4f9a55;background:#2f5a36;padding-top:9px">Mejorar a nivel 3 · 140<div style="font-size:12px;font-weight:500;color:#cfe8d2;margin-top:4px">Daño 36 → 58 · Área 1,2 → 1,3</div></div>
  <div class="btn" style="left:16px;top:310px;width:244px;height:44px;line-height:40px;border-color:#b0523f;background:#5a2f2a">Vender · +126</div>
  <div style="position:absolute;left:16px;top:372px;width:244px;font-size:12.5px;color:#9aa3b5;line-height:1.4">Los botones los aportan las mecánicas activas. Con «targeting» encendida aparecería aquí «Objetivo: el primero».</div>
</div>

<div class="bar" style="top:610px;height:110px">
  <div class="card" style="left:20px;top:12px;width:330px;height:86px;padding:10px 14px">
    <div style="font-size:13px;color:#9aa3b5">Siguiente: oleada 4 · sale sola en 12 s</div>
    <div style="font-size:15px;font-weight:700;margin-top:5px">10 × Jinete · 10 × Peón</div>
    <div class="btn" style="left:204px;top:40px;width:112px;height:36px;line-height:32px;border-color:#c9952f;background:#6b4d14">Lanzar · +12</div>
  </div>
  ${[['Torre de arqueros', 60, '#3f8fd6'], ['Bombarda', 100, '#c9622f'], ['Torre del mago', 120, '#8a55d6'], ['Torre de escarcha', 80, '#4fb3c9']].map(([name, cost, color], i) =>
    `<div class="card" style="left:${380 + i * 222}px;top:12px;width:210px;height:86px;${i === 2 ? 'opacity:.45;' : ''}">
      <div style="position:absolute;left:12px;top:17px;width:50px;height:50px;border-radius:9px;background:${color};border:2.5px solid rgba(0,0,0,.55);text-align:center;line-height:46px;font-size:24px;font-weight:700">${name === 'Bombarda' ? 'B' : 'T'}</div>
      <div style="position:absolute;left:74px;top:17px;font-size:14.5px;font-weight:700;width:130px">${name}</div>
      <div style="position:absolute;left:74px;top:56px;font-size:14px;color:#ffd84a;font-weight:700">${cost}</div>
      <div style="position:absolute;right:10px;top:8px;font-size:12px;color:#9aa3b5">${i + 1}</div></div>`).join('')}
</div>

${badge(1, 300, 44)}${badge(2, 990, 44)}${badge(3, 615, 94)}${badge(4, 964, 150)}${badge(5, 334, 596)}${badge(6, 800, 596)}

<div class="leg" style="left:30px;top:738px"><b>1</b>Marcadores: vidas, dinero y oleada.</div>
<div class="leg" style="left:30px;top:776px"><b>2</b>Pausa, velocidad (×1, ×2, ×3) y volver al menú.</div>
<div class="leg" style="left:30px;top:814px"><b>3</b>Mapa. Con una torre elegida se ve su alcance. Sin arte, todo son formas con la inicial.</div>
<div class="leg" style="left:660px;top:738px"><b>4</b>Ficha de la torre: líneas y botones que aportan las mecánicas.</div>
<div class="leg" style="left:660px;top:776px"><b>5</b>Oleada siguiente: qué viene y botón de lanzar (con bonus si se adelanta).</div>
<div class="leg" style="left:660px;top:814px"><b>6</b>Barra de construcción: una torre por botón, con su coste. Atenuada si no hay dinero.</div>
</body>`;
writeFileSync(fileURLToPath(new URL('./pantalla-juego.html', import.meta.url)), html);
console.log('pantalla-juego.html');
