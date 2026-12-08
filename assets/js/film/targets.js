/**
 * Filme — geometria do símbolo PLM: contorno amostrado (para o risco no chão) e Shape (para o volume).
 * Contorno em coordenadas normalizadas (largura do símbolo = 1, centro = 0, y para cima).
 */
import { MARK_D, MARK } from '../mark.js';

export const MARK_ASPECT = MARK.w / MARK.h;

const toNorm = (x, y) => [(x - (MARK.x + MARK.w / 2)) / MARK.w, -(y - (MARK.y + MARK.h / 2)) / MARK.w];

/** segmentos do path (M/L/C absolutos) em pontos — base para amostragem e Shape */
function pathSegments() {
  const tokens = MARK_D.match(/[MCLZ]|-?\d*\.?\d+/gi);
  const segs = [];
  let i = 0, cmd = 'M', px = 0, py = 0;
  const n = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) { cmd = tokens[i++].toUpperCase(); if (cmd === 'Z') continue; }
    if (cmd === 'M') { px = n(); py = n(); cmd = 'L'; }
    else if (cmd === 'L') { const x = n(), y = n(); segs.push([px, py, px, py, x, y, x, y]); px = x; py = y; }
    else if (cmd === 'C') { const s = [px, py, n(), n(), n(), n(), n(), n()]; segs.push(s); px = s[6]; py = s[7]; }
    else i++;
  }
  return segs;
}

/** n pontos igualmente espaçados ao longo do contorno (ordem do traço = ordem do desenho).
 *  Achatamento próprio das Béziers + busca por comprimento de arco (getPointAtLength do SVG é O(n²) e travava o celular). */
export function sampleOutline(n) {
  const SUB = 24;
  const pts = [];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of pathSegments()) {
    for (let k = pts.length ? 1 : 0; k <= SUB; k++) {
      const t = k / SUB, u = 1 - t;
      const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      pts.push(a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3);
    }
  }
  const m = pts.length / 2;
  const cum = new Float64Array(m);
  for (let i = 1; i < m; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  const total = cum[m - 1];
  const out = new Float32Array(n * 2);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const L = (total * i) / (n - 1);
    while (j < m - 2 && cum[j + 1] < L) j++;
    const f = (L - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    const [x, y] = toNorm(pts[j * 2] + (pts[j * 2 + 2] - pts[j * 2]) * f, pts[j * 2 + 1] + (pts[j * 2 + 3] - pts[j * 2 + 1]) * f);
    out[i * 2] = x; out[i * 2 + 1] = y;
  }
  return out;
}

/** THREE.Shape do símbolo em unidades do path (centro = 0, y para cima) */
export function markShape(THREE) {
  const tokens = MARK_D.match(/[MCLZ]|-?\d*\.?\d+/gi);
  const shape = new THREE.Shape();
  const cx = MARK.x + MARK.w / 2;
  const cy = MARK.y + MARK.h / 2;
  const X = (v) => v - cx;
  const Y = (v) => -(v - cy);
  let i = 0;
  let cmd = 'M';
  const n = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) {
      cmd = tokens[i++].toUpperCase();
      if (cmd === 'Z') { shape.closePath(); continue; }
    }
    if (cmd === 'M') { shape.moveTo(X(n()), Y(n())); cmd = 'L'; }
    else if (cmd === 'L') shape.lineTo(X(n()), Y(n()));
    else if (cmd === 'C') {
      const x1 = X(n()), y1 = Y(n()), x2 = X(n()), y2 = Y(n()), x = X(n()), y = Y(n());
      shape.bezierCurveTo(x1, y1, x2, y2, x, y);
    } else i++;
  }
  return shape;
}

/** profundidade do volume relativa à largura do símbolo */
export const MARK_DEPTH = 0.075;
