/**
 * Abertura do hero (primeira pintura, sem esperar JavaScript): o pattern da marca desenhado em traço fino
 * (trim path), a partir das linhas de centro de assets/js/film/pattern-data.js.
 * Mesmas unidades do piso do filme (cm; pattern com 13 m de largura, centro na origem = onde o símbolo nasce),
 * então em plano zenital as linhas do SVG e o traço fino do WebGL coincidem e a passagem não aparece.
 * Cada traço começa pela ponta mais perto da origem; os anéis (.r0 … .r7) dão o atraso — o desenho se
 * espalha a partir do lugar do símbolo.
 * Insere no index.html entre <!-- pattern-lines:start --> e <!-- pattern-lines:end -->.
 *   node scripts/media/pattern-lines.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATTERN } from '../../assets/js/film/pattern-data.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIZE = 1300;               // cm (= ZENITH.pattern em hero-studio-v2.js)
const HALF_H = 350;              // viewBox cobre 7 m de altura (retrato); no paisagem o CSS mostra os 5 m centrais
const EPS = +(process.env.EPS || 0.9);   // simplificação (cm)
const RINGS = 8;

const rdp = (p, e) => {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1];
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  let mi = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs(dx * (p[i][1] - ay) - dy * (p[i][0] - ax)) / L; if (d > md) { md = d; mi = i; } }
  return md > e ? [...rdp(p.slice(0, mi + 1), e).slice(0, -1), ...rdp(p.slice(mi), e)] : [p[0], p[p.length - 1]];
};

const strokes = [];
for (const s of PATTERN.strokes) {
  let pts = [];
  for (let i = 0; i < s.length; i += 2) pts.push([(s[i] - PATTERN.w / 2) * SIZE, (s[i + 1] - PATTERN.h / 2) * SIZE]);
  if (pts.every(([, y]) => Math.abs(y) > HALF_H + 12)) continue;
  // começa pela ponta mais perto da origem (o desenho sai do lugar do símbolo)
  if (Math.hypot(...pts[pts.length - 1]) < Math.hypot(...pts[0])) pts.reverse();
  pts = rdp(pts, EPS).map(([x, y]) => [Math.round(x), Math.round(y)]);
  if (pts.length < 2) continue;
  strokes.push({ pts, r: Math.hypot(...pts[0]) });
}
const rMax = Math.max(...strokes.map((s) => s.r));

// curvas suaves: quadráticas relativas pelos pontos médios (sem quinas), em cm inteiros
const pathD = (P) => {
  if (P.length === 2) return `M${P[0][0]} ${P[0][1]}l${P[1][0] - P[0][0]} ${P[1][1] - P[0][1]}`;
  let d = `M${P[0][0]} ${P[0][1]}`;
  let cur = P[0];
  const mid = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
  const first = mid(P[0], P[1]);
  d += `l${first[0] - cur[0]} ${first[1] - cur[1]}q`;
  cur = first;
  for (let i = 1; i < P.length - 1; i++) {
    const e = i === P.length - 2 ? P[i + 1] : mid(P[i], P[i + 1]);
    d += `${i > 1 ? ' ' : ''}${P[i][0] - cur[0]} ${P[i][1] - cur[1]} ${e[0] - cur[0]} ${e[1] - cur[1]}`;
    cur = e;
  }
  return d.replace(/ -/g, '-');
};

const rings = Array.from({ length: RINGS }, () => []);
for (const s of strokes) rings[Math.min(RINGS - 1, Math.floor((s.r / rMax) * RINGS))].push(s);
const body = rings.map((g, i) => `<g class="r${i}">${g.map((s) => `<path pathLength="1" d="${pathD(s.pts)}"/>`).join('')}</g>`).join('');
const svg = `<svg class="hf-lines" viewBox="${-SIZE / 2} ${-HALF_H} ${SIZE} ${HALF_H * 2}" aria-hidden="true" focusable="false">${body}</svg>`;

const file = path.join(ROOT, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const re = /<!-- pattern-lines:start -->[\s\S]*?<!-- pattern-lines:end -->/;
if (!re.test(html)) throw new Error('index.html sem os marcadores <!-- pattern-lines:start/end -->');
html = html.replace(re, `<!-- pattern-lines:start -->\n  ${svg}\n  <!-- pattern-lines:end -->`);
fs.writeFileSync(file, html);
console.log(`SVG: ${strokes.length} traços em ${RINGS} anéis (${rings.map((g) => g.length).join('/')}), ${(svg.length / 1024).toFixed(1)} KB`);
