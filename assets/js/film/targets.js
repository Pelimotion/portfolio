/**
 * Filme — geometria do símbolo PLM: contorno amostrado (para o risco no chão) e Shape (para o volume).
 * Contorno em coordenadas normalizadas (largura do símbolo = 1, centro = 0, y para cima).
 */
import { MARK_D, MARK } from '../mark.js';

export const MARK_ASPECT = MARK.w / MARK.h;
const NS = 'http://www.w3.org/2000/svg';

const toNorm = (x, y) => [(x - (MARK.x + MARK.w / 2)) / MARK.w, -(y - (MARK.y + MARK.h / 2)) / MARK.w];

/** n pontos igualmente espaçados ao longo do contorno (ordem do traço = ordem do desenho) */
export function sampleOutline(n) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', MARK_D);
  svg.append(path);
  document.body.append(svg);
  const total = path.getTotalLength();
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const q = path.getPointAtLength((total * i) / (n - 1));
    const [x, y] = toNorm(q.x, q.y);
    out[i * 2] = x; out[i * 2 + 1] = y;
  }
  svg.remove();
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
