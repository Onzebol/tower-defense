// Genera mapa-y-camino.html: cómo se describe un mapa en game.json.
// Uso: node docs/img/fuentes/mapa-y-camino.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const T = 50, COLS = 16, ROWS = 9, OX = 96, OY = 130;
const path = [[-1, 1], [3, 1], [3, 5], [7, 5], [7, 2], [11, 2], [11, 6], [14, 6]];
const layout = ['..T.....P....T..', '................', '.....R.........P', 'T........B......', '.............P..', '.P...........xxx', '...............x', '......R..T......', '..B.........T...'];
const px = ([c, r]) => [OX + (c + 0.5) * T, OY + (r + 0.5) * T];

let s = '';
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  s += `<rect x="${OX + c * T}" y="${OY + r * T}" width="${T}" height="${T}" fill="${(c + r) % 2 ? '#dfeecf' : '#e7f3d9'}" stroke="#b9cfa4" stroke-width="1"/>`;
}
for (let c = 0; c < COLS; c++) s += `<text x="${OX + (c + 0.5) * T}" y="${OY - 10}" text-anchor="middle" font-size="13" fill="#5b6272">${c}</text>`;
for (let r = 0; r < ROWS; r++) s += `<text x="${OX - 12}" y="${OY + (r + 0.5) * T + 5}" text-anchor="end" font-size="13" fill="#5b6272">${r}</text>`;
s += `<text x="${OX + COLS * T / 2}" y="${OY - 32}" text-anchor="middle" font-size="13" font-weight="700" fill="#5b6272">columna →</text>`;
s += `<text x="${OX - 44}" y="${OY + ROWS * T / 2}" text-anchor="middle" font-size="13" font-weight="700" fill="#5b6272" transform="rotate(-90 ${OX - 44} ${OY + ROWS * T / 2})">← fila</text>`;

const d = path.map((p, i) => (i ? 'L' : 'M') + px(p).join(',')).join(' ');
s += `<path d="${d}" fill="none" stroke="#d9bd84" stroke-width="${T * 0.7}" stroke-linejoin="round" stroke-linecap="butt" opacity=".9"/>`;
s += `<path d="${d}" fill="none" stroke="#8f7443" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round"/>`;
layout.forEach((row, r) => [...row].forEach((ch, c) => {
  if (ch === '.') return;
  const [x, y] = px([c, r]);
  const color = ch === 'x' ? '#b85a12' : '#2c7a45';
  s += `<text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Consolas, monospace" font-size="20" font-weight="700" fill="${color}">${ch}</text>`;
}));
path.forEach((p, i) => {
  const [x, y] = px(p);
  s += `<circle cx="${x}" cy="${y}" r="13" fill="#2f6fdf" stroke="#fff" stroke-width="2.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${i + 1}</text>`;
});

const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="estilo.css">
<style>pre { position:absolute; margin:0; font:13.5px/1.55 Consolas, monospace; color:#1f2430; background:#fff; border:1.5px solid #c9cdd6; border-radius:10px; padding:14px 16px; }
.note { position:absolute; font-size:14px; line-height:1.45; color:#3b4252; width:300px; } .note b { color:#1f2430; }</style>
<body style="width:1280px;height:640px">
<h1>Cómo se describe un mapa</h1>
<div class="sub">Las casillas son [columna, fila] con el origen arriba a la izquierda. El camino une puntos con tramos rectos.</div>
<svg class="lines" width="1280" height="640" style="font-family:'Segoe UI',system-ui,sans-serif">${s}</svg>
<pre style="left:940px;top:118px;width:310px">"paths": {
  "camino": [
    [-1, 1],  <span style="color:#2f6fdf">① fuera del mapa</span>
    [3, 1],   <span style="color:#2f6fdf">②</span>
    [3, 5],   <span style="color:#2f6fdf">③</span>
    [7, 5],   <span style="color:#2f6fdf">④</span>
    [7, 2],   <span style="color:#2f6fdf">⑤</span>
    [11, 2],  <span style="color:#2f6fdf">⑥</span>
    [11, 6],  <span style="color:#2f6fdf">⑦</span>
    [14, 6]   <span style="color:#2f6fdf">⑧ la meta</span>
  ]
}</pre>
<div class="note" style="left:940px;top:400px"><b>Camino.</b> Puede empezar fuera del mapa para que los enemigos entren andando. Sus casillas nunca son edificables.</div>
<div class="note" style="left:940px;top:478px"><b>Letras verdes</b> (<code>T P R B</code>): adornos de la leyenda. Ocupan la casilla.</div>
<div class="note" style="left:940px;top:536px"><b style="color:#b85a12">x</b>: casilla no edificable, reservada para el dibujo de la meta.</div>
</body>`;
writeFileSync(fileURLToPath(new URL('./mapa-y-camino.html', import.meta.url)), html);
console.log('mapa-y-camino.html');
