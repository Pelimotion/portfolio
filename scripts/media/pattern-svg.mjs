/**
 * Fase 2.4 — SVG inline da abertura (primeira pintura sem JavaScript), gerado de pattern-data.js.
 * Mesmas unidades do piso do filme (cm; pattern com ZENITH.pattern m de largura, centro na origem), então
 * em plano zenital o SVG e o WebGL coincidem: troca por crossfade sem salto. Insere no index.html entre
 * <!-- pattern-svg:start --> e <!-- pattern-svg:end -->.   node scripts/media/pattern-svg.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { PATTERN } = await import(path.join(ROOT, 'assets/js/film/pattern-data.js'));
const SIZE = 1300;               // cm (= ZENITH.pattern em hero-studio-v2.js)
const HALF_H = 350;              // viewBox cobre 7 m de altura (retrato); no desktop o CSS mostra os 5 m centrais
const EPS = 2.2;                 // simplificação (cm)

const rdp = (p, e) => {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1];
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  let mi = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs(dx * (p[i][1] - ay) - dy * (p[i][0] - ax)) / L; if (d > md) { md = d; mi = i; } }
  return md > e ? [...rdp(p.slice(0, mi + 1), e).slice(0, -1), ...rdp(p.slice(mi), e)] : [p[0], p[p.length - 1]];
};

const paths = [];
PATTERN.strokes.forEach((s, i) => {
  let pts = [];
  for (let k = 0; k < s.length; k += 2) pts.push([(s[k] - PATTERN.w / 2) * SIZE, (s[k + 1] - PATTERN.h / 2) * SIZE]);
  if (pts.every(([, y]) => Math.abs(y) > HALF_H + 15)) return;
  pts = rdp(pts, EPS).map(([x, y]) => [Math.round(x), Math.round(y)]);
  let d = `M${pts[0][0]} ${pts[0][1]}l`;
  for (let k = 1; k < pts.length; k++) d += `${k > 1 ? ' ' : ''}${pts[k][0] - pts[k - 1][0]} ${pts[k][1] - pts[k - 1][1]}`;
  d = d.replace(/ -/g, '-');
  paths.push(`<path d="${d}" pathLength="100" style="--i:${((i * 0.37) % 1).toFixed(2)}"/>`);
});
const sw = (PATTERN.width * SIZE).toFixed(1);
const svg = `<svg class="hf-pattern" viewBox="${-SIZE / 2} ${-HALF_H} ${SIZE} ${HALF_H * 2}" aria-hidden="true" focusable="false"><g fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${paths.join('')}</g></svg>`;

const file = path.join(ROOT, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const re = /<!-- pattern-svg:start -->[\s\S]*?<!-- pattern-svg:end -->/;
if (!re.test(html)) throw new Error('index.html sem os marcadores <!-- pattern-svg:start/end -->');
html = html.replace(re, `<!-- pattern-svg:start -->\n  ${svg}\n  <!-- pattern-svg:end -->`);
fs.writeFileSync(file, html);
console.log(`SVG: ${paths.length} traços, ${(svg.length / 1024).toFixed(1)} KB`);
