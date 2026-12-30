// Genera plan-de-hitos.html: las issues por hito y por orden de dependencia.
// La columna de cada issue se calcula sola a partir de sus dependencias.
// Uso: node docs/img/fuentes/plan-de-hitos.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// [número, nombre corto, hito, dependencias]
const ISSUES = [
  [2, 'Andamiaje', 1, []], [3, 'CI', 1, [2]], [4, 'Datos y validación', 1, [2]], [5, 'Mapa', 1, [4]],
  [6, 'Ganchos', 1, [2]], [7, 'Enemigos y vidas', 1, [4, 5, 6]], [8, 'Torres y disparos', 1, [7]],
  [9, 'Oleadas', 1, [7]], [10, 'Bot de equilibrio', 1, [8, 9]], [11, 'Geometría de vista', 1, [2]],
  [12, 'Dibujo con formas', 1, [8, 11]], [13, 'Interfaz de partida', 1, [12, 9]], [14, 'Menú y bucle', 1, [4, 13]],
  [15, '«Almenas» básico', 1, [4, 10]],
  [16, 'Registro de mecánicas', 2, [8, 9, 4]],
  ['17–25', 'Nueve mecánicas', 2, [16]],
  [26, 'Ficha de torre', 2, [13, 16]], [27, 'Menú de mecánicas', 2, [14, 16]], [28, '«Almenas» completo', 2, [15, '17–25']],
  [29, 'Formato de arte', 3, [12]], [30, 'Pintor de sprites', 3, [29]], [31, 'Dibujo con arte', 3, [30]],
  [32, 'Efectos visuales', 3, [12]], [33, 'Piel de interfaz', 3, [29, 13]], [34, 'Preparar imágenes', 3, [2]],
  [35, 'Arte de «Almenas»', 3, [31, 34, 28]], [36, 'Arte cenital libre', 3, [31, 33]],
  [37, 'Móvil: pulido', 4, [13, 26]], [38, 'Instalable (PWA)', 4, [14, 31]], [39, 'Publicar', 4, [3, 14]],
];
const HITOS = { 1: ['Hito 1', 'Núcleo jugable', '#2f6fdf', '#eef4ff'], 2: ['Hito 2', 'Mecánicas básicas', '#e07b2e', '#fff5ea'], 3: ['Hito 3', 'Arte', '#7b5bd6', '#f4f0ff'], 4: ['Hito 4', 'Móvil y web', '#0e8a8a', '#e9f7f7'] };

const byId = new Map(ISSUES.map((i) => [String(i[0]), i]));
const depth = (id) => { const deps = byId.get(String(id))[3]; return deps.length ? 1 + Math.max(...deps.map(depth)) : 0; };

const X0 = 146, DX = 110, BW = 104, BH = 60, GAP = 8;
let y = 104, boxes = '', lanes = '';
for (const h of [1, 2, 3, 4]) {
  const mine = ISSUES.filter((i) => i[2] === h);
  const cols = new Map();
  for (const issue of mine) { const d = depth(issue[0]); cols.set(d, [...(cols.get(d) ?? []), issue]); }
  const rows = Math.max(...[...cols.values()].map((c) => c.reduce((n, i) => n + (i[0] === '17–25' ? 3 : 1), 0)));
  const height = rows * (BH + GAP) + 18;
  const [tag, name, color, bg] = HITOS[h];
  lanes += `<div style="position:absolute;left:20px;top:${y}px;width:1240px;height:${height}px;border-radius:12px;background:${bg};border:1.5px solid ${color}55"></div>` +
    `<div style="position:absolute;left:32px;top:${y + 12}px;width:110px;font-size:12px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:${color}">${tag}</div>` +
    `<div style="position:absolute;left:32px;top:${y + 30}px;width:110px;font-size:15px;font-weight:700;line-height:1.2">${name}</div>`;
  for (const [d, list] of cols) {
    let row = 0;
    for (const [id, label, , deps] of list) {
      const tall = id === '17–25';
      const hgt = tall ? BH * 3 + GAP * 2 : BH;
      const body = tall
        ? `<div style="font-size:10.5px;line-height:1.32;color:#3b4252;margin-top:3px">upgrades · selling<br>targeting · areaDamage<br>statusEffects<br>resistances · flying<br>earlyCall · interest<br><b style="color:${color}">en paralelo</b></div>`
        : '';
      boxes += `<div style="position:absolute;left:${X0 + d * DX}px;top:${y + 9 + row * (BH + GAP)}px;width:${BW}px;height:${hgt}px;border-radius:8px;background:#fff;border:1.5px solid ${color};padding:4px 6px;overflow:hidden">` +
        `<div style="font-size:11.5px;font-weight:700;line-height:1.2"><span style="color:${color}">#${id}</span> ${label}</div>` +
        `<div style="font-size:10.5px;color:#6b7280;margin-top:1px">${deps.length ? '← ' + deps.map((x) => '#' + x).join(' ') : 'sin dependencias'}</div>${body}</div>`;
      row += tall ? 3 : 1;
    }
  }
  y += height + 12;
}
const maxDepth = Math.max(...ISSUES.map((i) => depth(i[0])));
let ruler = '';
for (let d = 0; d <= maxDepth; d++) ruler += `<div style="position:absolute;left:${X0 + d * DX}px;top:84px;width:${BW}px;text-align:center;font-size:11px;color:#8a90a0">${d === 0 ? 'primero' : 'paso ' + (d + 1)}</div>`;

const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="estilo.css">
<body style="width:1280px;height:${y + 46}px">
<h1>Plan por hitos</h1>
<div class="sub" style="top:56px">Cada issue puede empezar cuando están cerradas las de su «←». Las de una misma columna se pueden hacer a la vez, cada una en su worktree.</div>
${ruler}${lanes}${boxes}
<div class="lbl" style="left:20px;top:${y + 6}px;font-size:13.5px">Fuera del dibujo: hito 0 (#1, este análisis) y las candidatas, que se eligen a partir del estudio de mercado.</div>
</body>`;
writeFileSync(fileURLToPath(new URL('./plan-de-hitos.html', import.meta.url)), html);
console.log('plan-de-hitos.html alto=' + (y + 46));
