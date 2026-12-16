/**
 * SVG inline da abertura (primeira pintura sem JavaScript), gerado dos contornos reais do pattern
 * (scripts/media/pattern-sdf.py → /tmp/plm-pattern/contours.json). Formas preenchidas, fiéis ao original
 * (uniões fundidas, espessura real). Mesmas unidades do piso do filme (cm; pattern com ZENITH.pattern m de
 * largura, centro na origem), então em plano zenital o SVG e o WebGL coincidem.
 * Insere no index.html entre <!-- pattern-svg:start --> e <!-- pattern-svg:end -->.
 *   python3 -P scripts/media/pattern-sdf.py && node scripts/media/pattern-svg.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = process.argv[2] || '/tmp/plm-pattern/contours.json';
const { w, h, loops } = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const SIZE = 1300;               // cm (= ZENITH.pattern em hero-studio-v2.js)
const HALF_H = 350;              // viewBox cobre 7 m de altura (retrato); no desktop o CSS mostra os 5 m centrais
const EPS = +(process.env.EPS || 2.4);   // simplificação (cm)

const rdp = (p, e) => {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1];
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  let mi = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs(dx * (p[i][1] - ay) - dy * (p[i][0] - ax)) / L; if (d > md) { md = d; mi = i; } }
  return md > e ? [...rdp(p.slice(0, mi + 1), e).slice(0, -1), ...rdp(p.slice(mi), e)] : [p[0], p[p.length - 1]];
};
const r1 = (v) => Math.round(v * 10) / 10;

let d = '';
let kept = 0;
for (const loop of loops) {
  const pts = loop.map(([x, y]) => [(x / w - 0.5) * SIZE, (y - h / 2) / w * SIZE]);
  if (pts.every(([, y]) => Math.abs(y) > HALF_H + 10)) continue;
  // laço fechado: simplifica em duas metades para não perder o ponto de fechamento
  const m = pts.length >> 1;
  const s = [...rdp(pts.slice(0, m + 1), EPS).slice(0, -1), ...rdp([...pts.slice(m), pts[0]], EPS).slice(0, -1)];
  if (s.length < 3) continue;
  // curvas suaves: quadráticas relativas pelos pontos médios (sem quinas do polígono), em cm inteiros
  const mid = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
  const S2 = s.map(([x, y]) => [Math.round(x), Math.round(y)]);
  let cur = mid(S2[S2.length - 1], S2[0]);
  let seg = `M${cur[0]} ${cur[1]}q`;
  for (let i = 0; i < S2.length; i++) {
    const c = S2[i], e = mid(S2[i], S2[(i + 1) % S2.length]);
    seg += `${i ? ' ' : ''}${c[0] - cur[0]} ${c[1] - cur[1]} ${e[0] - cur[0]} ${e[1] - cur[1]}`;
    cur = e;
  }
  d += `${seg}Z`;
  kept++;
}
d = d.replace(/ -/g, '-');
const svg = `<svg class="hf-pattern" viewBox="${-SIZE / 2} ${-HALF_H} ${SIZE} ${HALF_H * 2}" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${d}"/></svg>`;

const file = path.join(ROOT, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const re = /<!-- pattern-svg:start -->[\s\S]*?<!-- pattern-svg:end -->/;
if (!re.test(html)) throw new Error('index.html sem os marcadores <!-- pattern-svg:start/end -->');
html = html.replace(re, `<!-- pattern-svg:start -->\n  ${svg}\n  <!-- pattern-svg:end -->`);
fs.writeFileSync(file, html);
console.log(`SVG: ${kept} contornos, ${(svg.length / 1024).toFixed(1)} KB`);
