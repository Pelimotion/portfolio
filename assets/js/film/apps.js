/**
 * Filme — "Uma marca, cinco usos, o mesmo compasso".
 * Cinco aplicações do mesmo sistema, desenhadas ao vivo em Canvas 2D a partir do símbolo e do pattern.
 * Todas leem o mesmo relógio (compasso, fase do tempo, temperamento) e o mesmo cursor: trocar o temperamento
 * muda as cinco juntas — a prova de que é um sistema, não um vídeo. Funções puras de desenho:
 *   draw(ctx, w, h, s)   s = { beat, ph, bar, temp, time, px, py, L }
 *     beat  tempo dentro do compasso de 4 (0..3)   ph   fase dentro do tempo (0..1)
 *     bar   fase dentro do compasso (0..1)          temp 'precisa' | 'fluida' | 'energica'
 *     px,py cursor (-1..1)                          L    'pt' | 'en'
 */
import { ease, clamp, lerp, seg } from '../motion.js';
import { sampleOutline } from './targets.js';
import { MARK, MARK_D } from '../mark.js';
import { PATTERN } from './pattern-data.js';

const BG = '#0f0f0e';
const INK = '#e7e3dc';
const DIM = 'rgba(231,227,220,.42)';
const FAINT = 'rgba(231,227,220,.14)';
const RED = '#e8452a';
const SANS = "500 {s}px 'Space Grotesk', system-ui, sans-serif";
const SERIF = "italic 400 {s}px 'Instrument Serif', Georgia, serif";
const SERIF_UP = "400 {s}px 'Instrument Serif', Georgia, serif";
const font = (f, s) => f.replace('{s}', Math.round(s));

/* curva de cada temperamento (a mesma da marca 3D no metrônomo) */
const CURVE = {
  precisa: (x) => ease.move(clamp(x, 0, 1)),
  fluida: (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1)),
  energica: (x) => ease.enter(clamp(x, 0, 1)),
};
export const CURVE_NAME = {
  precisa: { pt: 'Precisa', en: 'Precise' },
  fluida: { pt: 'Fluida', en: 'Fluid' },
  energica: { pt: 'Enérgica', en: 'Energetic' },
};
const cv = (s, x) => CURVE[s.temp](x);
/** progresso de um evento dentro do compasso, com segurar → mover → segurar (Acento no Precisa) */
const ev = (s, from, dur) => cv(s, seg(s.bar, from, dur));

/* ── geometria compartilhada ── */
const OUT = sampleOutline(420);                 // contorno do símbolo (largura 1, centro 0, y para cima)
const markPath = new Path2D(MARK_D);
function drawMark(ctx, cx, cy, w, { fill = INK, alpha = 1 } = {}) {
  const k = w / MARK.w;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx - (MARK.x + MARK.w / 2) * k, cy - (MARK.y + MARK.h / 2) * k);
  ctx.scale(k, k);
  ctx.fillStyle = fill;
  ctx.fill(markPath);
  ctx.restore();
}
/** contorno do símbolo riscado até a fração f */
function traceMark(ctx, cx, cy, w, f, lw, color = INK) {
  const n = Math.max(2, Math.floor((OUT.length / 2) * clamp(f, 0, 1)));
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = cx + OUT[i * 2] * w, y = cy - OUT[i * 2 + 1] * w;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
  ctx.stroke();
  return [cx + OUT[(n - 1) * 2] * w, cy - OUT[(n - 1) * 2 + 1] * w];
}
/** traço do pattern i, recortado em [a, b] (frações), no retângulo (x, y, escala) */
function drawStroke(ctx, i, a, b, ox, oy, sc) {
  const s = PATTERN.strokes[i % PATTERN.strokes.length];
  const n = s.length / 2;
  const i0 = Math.floor(clamp(a, 0, 1) * (n - 1)), i1 = Math.ceil(clamp(b, 0, 1) * (n - 1));
  if (i1 <= i0) return;
  ctx.beginPath();
  for (let k = i0; k <= i1; k++) {
    const x = ox + s[k * 2] * sc, y = oy + s[k * 2 + 1] * sc;
    if (k === i0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
// traço longo e bem enrolado do pattern para o ident (escolhido pelo comprimento)
const LONG = (() => {
  let best = 0, bl = 0;
  PATTERN.strokes.forEach((s, i) => { if (s.length > bl) { bl = s.length; best = i; } });
  const s = PATTERN.strokes[best];
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  for (let k = 0; k < s.length; k += 2) { x0 = Math.min(x0, s[k]); x1 = Math.max(x1, s[k]); y0 = Math.min(y0, s[k + 1]); y1 = Math.max(y1, s[k + 1]); }
  return { i: best, x0, y0, w: x1 - x0, h: y1 - y0 };
})();

function label(ctx, txt, x, y, size, color = DIM, align = 'left') {
  ctx.font = font(SANS, size);
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(txt.toUpperCase(), x, y);
}

/* ═══ 1 · Ident / assinatura (TV 16:9) ═══ */
function ident(ctx, w, h, s) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const mw = w * 0.42, cx = w / 2, cy = h * 0.47;
  // tempo 1: um traço do pattern entra; tempo 2: risca o símbolo; tempo 3: preenche e assenta; tempo 4: assinatura
  const enter = ev(s, 0, 0.22), outP = ev(s, 0.2, 0.08);
  const sc = (h * 0.5) / LONG.h;
  ctx.strokeStyle = FAINT; ctx.lineWidth = PATTERN.width * sc * 0.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  drawStroke(ctx, LONG.i, outP, enter, w * 0.08 - LONG.x0 * sc, h * 0.25 - LONG.y0 * sc, sc);
  const tr = ev(s, 0.22, 0.3);
  const fill = ev(s, 0.5, 0.2);
  const settle = ev(s, 0.62, 0.14);
  const fade = ev(s, 0.92, 0.08);
  if (tr > 0 && fade < 1) {
    ctx.globalAlpha = 1 - fade;
    const tip = traceMark(ctx, cx, cy, mw, tr, Math.max(1.5, w * 0.0035), INK);
    if (tr < 1) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(tip[0], tip[1], w * 0.006, 0, 7); ctx.fill(); }
    if (fill > 0) drawMark(ctx, cx, cy - (1 - settle) * h * 0.02, mw * lerp(0.96, 1, settle), { alpha: fill });
    const sig = ev(s, 0.72, 0.14);
    ctx.globalAlpha = (1 - fade) * sig;
    label(ctx, 'pelimotion.art', cx, h * 0.83 + (1 - sig) * 8, h * 0.034, DIM, 'center');
    ctx.globalAlpha = 1;
  }
}

/* ═══ 2 · Social / tipografia cinética (stories 9:16) ═══ */
const LINES = { pt: ['Como sua', 'marca', 'se move.'], en: ['How your', 'brand', 'moves.'] };
function stories(ctx, w, h, s) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const lines = LINES[s.L] || LINES.pt;
  const size = w * 0.2;
  const x = w * 0.1;
  const fade = ev(s, 0.94, 0.06);
  ctx.save();
  ctx.globalAlpha = 1 - fade;
  lines.forEach((t, i) => {
    const p = ev(s, i * 0.18, 0.16);     // uma linha por tempo
    if (p <= 0) return;
    const y = h * 0.34 + i * size * 1.02;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y - size * 0.95, w, size * 1.15); ctx.clip();
    ctx.font = font(i === 2 ? SERIF : SERIF_UP, size);
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t, x, y + (1 - p) * size);
    ctx.restore();
  });
  // um traço sublinha "se move." e vira a seta de "arraste para cima"
  const u = ev(s, 0.56, 0.16), m = ev(s, 0.74, 0.14);
  if (u > 0) {
    ctx.font = font(SERIF, size);
    const tw = ctx.measureText(lines[2]).width;
    const y = h * 0.34 + 2 * size * 1.02 + size * 0.2;
    const ax = x + tw * 0.5;
    ctx.strokeStyle = RED; ctx.lineWidth = w * 0.014; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    const x0 = lerp(x, ax - w * 0.05, m), x1 = lerp(x + tw * u, ax + w * 0.05, m);
    const yA = lerp(y, h * 0.86, m);
    ctx.moveTo(x0, yA); ctx.lineTo(lerp((x0 + x1) / 2, ax, m), lerp(y, h * 0.86 - w * 0.05, m)); ctx.lineTo(x1, yA);
    ctx.stroke();
    if (m > 0.5) label(ctx, s.L === 'en' ? 'swipe up' : 'arraste para cima', ax, h * 0.92, w * 0.04, DIM, 'center');
  }
  ctx.restore();
  label(ctx, '9:16', w * 0.06, h * 0.06, w * 0.035, FAINT);
}

/* ═══ 3 · Motion kit (feed 1:1): carregador, transição, lower-third, ícone ═══ */
function kit(ctx, w, h, s) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const g = w * 0.02, cw = (w - g * 3) / 2;
  const cell = (i) => [g + (i % 2) * (cw + g), g + Math.floor(i / 2) * (cw + g)];
  ctx.strokeStyle = FAINT; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const [x, y] = cell(i); ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, cw - 1); }
  const name = CURVE_NAME[s.temp][s.L] || CURVE_NAME[s.temp].pt;
  const tag = (i, t) => { const [x, y] = cell(i); label(ctx, t, x + cw * 0.07, y + cw * 0.93, cw * 0.06, DIM); };
  // carregador: traço girando, um quarto de volta por tempo na curva do temperamento
  {
    const [x, y] = cell(0), cx = x + cw / 2, cy = y + cw * 0.45, R = cw * 0.2;
    const a = (s.beat + cv(s, s.ph)) * (Math.PI / 2) - Math.PI / 2;
    ctx.strokeStyle = FAINT; ctx.lineWidth = cw * 0.05; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R, a, a + 1.4); ctx.stroke();
    tag(0, s.L === 'en' ? 'loader' : 'carregador');
  }
  // transição: um traço grosso varre o quadro no tempo forte
  {
    const [x, y] = cell(1);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, cw); ctx.clip();
    const p = ev(s, 0, 0.25), q = ev(s, 0.12, 0.25);
    const head = lerp(-0.3, 1.3, p), tail = lerp(-0.3, 1.3, q);
    ctx.strokeStyle = INK; ctx.lineWidth = cw * 0.22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + tail * cw, y + cw * 0.62 - tail * cw * 0.3); ctx.lineTo(x + head * cw, y + cw * 0.62 - head * cw * 0.3); ctx.stroke();
    ctx.restore();
    tag(1, s.L === 'en' ? 'transition' : 'transição');
  }
  // lower-third: barra entra, nome aparece, sai
  {
    const [x, y] = cell(2);
    const inP = ev(s, 0.25, 0.18), outP = ev(s, 0.7, 0.16);
    const bw = cw * 0.7 * inP * (1 - outP);
    ctx.fillStyle = RED; ctx.fillRect(x + cw * 0.08, y + cw * 0.46, cw * 0.025, cw * 0.18 * inP * (1 - outP));
    ctx.fillStyle = 'rgba(231,227,220,.1)'; ctx.fillRect(x + cw * 0.13, y + cw * 0.46, bw, cw * 0.18);
    ctx.save(); ctx.beginPath(); ctx.rect(x + cw * 0.13, y + cw * 0.46, bw, cw * 0.18); ctx.clip();
    label(ctx, 'Pelimotion', x + cw * 0.17, y + cw * 0.545, cw * 0.075, INK);
    label(ctx, 'motion branding', x + cw * 0.17, y + cw * 0.61, cw * 0.045, DIM);
    ctx.restore();
    tag(2, 'lower-third');
  }
  // ícone: o símbolo salta no tempo
  {
    const [x, y] = cell(3);
    const j = s.temp === 'fluida' ? Math.sin(Math.PI * s.ph) : 1 - cv(s, s.ph);
    const sq = s.temp === 'energica' ? 1 + 0.12 * Math.max(0, 1 - s.ph * 6) : 1;
    drawMark(ctx, x + cw / 2, y + cw * 0.55 - j * cw * 0.16, cw * 0.46 * sq);
    tag(3, s.L === 'en' ? `icon · ${name}` : `ícone · ${name}`);
  }
}

/* ═══ 4 · Interface (UI): botão → pressão → carregando → confirmação ═══ */
function ui(ctx, w, h, s) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  const press = s.beat === 0 ? 1 - 0.08 * Math.sin(Math.PI * clamp(s.ph * 2, 0, 1)) : 1;
  const morph = ev(s, 0.25, 0.12);                 // botão → círculo
  const done = ev(s, 0.75, 0.12);                  // carregando → confirmação
  const bw = lerp(w * 0.72, w * 0.36, morph) * press, bh = lerp(h * 0.3, w * 0.36, morph) * press;
  const r = Math.min(bw, bh) / 2;
  ctx.fillStyle = done > 0 ? `rgba(232,69,42,${done})` : 'rgba(231,227,220,.08)';
  ctx.strokeStyle = done > 0.5 ? RED : DIM; ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, r); ctx.fill(); ctx.stroke();
  if (morph < 0.5) {
    ctx.globalAlpha = 1 - morph * 2;
    drawMark(ctx, cx, cy, w * 0.36);
    ctx.globalAlpha = 1;
  } else if (done < 0.5) {
    // o símbolo vira carregador: contorno girando
    const a = (s.bar * 4 + cv(s, s.ph)) * Math.PI;
    ctx.strokeStyle = INK; ctx.lineWidth = w * 0.03; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, w * 0.11, a, a + 1.6 * (1 - done * 2)); ctx.stroke();
  } else {
    const k = ev(s, 0.8, 0.1);
    ctx.strokeStyle = INK; ctx.lineWidth = w * 0.035; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.08, cy); ctx.lineTo(cx - w * 0.08 + w * 0.05 * Math.min(1, k * 2), cy + w * 0.05 * Math.min(1, k * 2));
    if (k > 0.5) ctx.lineTo(cx - w * 0.03 + w * 0.1 * (k - 0.5) * 2, cy + w * 0.05 - w * 0.1 * (k - 0.5) * 2);
    ctx.stroke();
  }
}

/* ═══ 5 · Palco / experiência (LED 21:9): o pattern em escala de palco + o símbolo no tempo forte ═══ */
function stage(ctx, w, h, s, t) {
  ctx.fillStyle = '#090908'; ctx.fillRect(0, 0, w, h);
  const sc = w * 1.15;
  const ox = -sc * 0.06 + s.px * w * 0.04, oy = -sc * 0.12 + s.py * h * 0.05;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = PATTERN.width * sc * 0.85;
  const wave = (s.px * 0.5 + 0.5);                 // a onda nasce do lado do cursor
  for (let i = 0; i < PATTERN.strokes.length; i += 2) {
    const st = PATTERN.strokes[i];
    const sx = st[0];
    const lag = Math.abs(sx - wave) * 0.6;
    const flow = (t * 0.12 + i * 0.137) % 1;
    const hit = ev(s, clamp(lag, 0, 0.7), 0.2) * (1 - ev(s, clamp(lag + 0.2, 0, 0.8), 0.18));
    const len = 0.55 + 0.4 * hit;
    ctx.strokeStyle = hit > 0.05 ? `rgba(231,227,220,${0.18 + 0.5 * hit})` : 'rgba(231,227,220,.16)';
    drawStroke(ctx, i, flow * (1 - len), flow * (1 - len) + len, ox, oy, sc);
  }
  const k = s.beat === 0 ? 1 - cv(s, s.ph) : 0;
  const v = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.7);
  v.addColorStop(0, 'rgba(9,9,8,.85)'); v.addColorStop(1, 'rgba(9,9,8,0)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  drawMark(ctx, w / 2, h / 2, h * (0.9 + 0.08 * k));
}

export const APPS = {
  tv: { draw: ident, size: [1024, 576], pt: 'Ident · assinatura', en: 'Ident · signature' },
  stories: { draw: stories, size: [432, 768], pt: 'Social · tipografia', en: 'Social · type' },
  feed: { draw: kit, size: [512, 512], pt: 'Motion kit', en: 'Motion kit' },
  ui: { draw: ui, size: [256, 256], pt: 'Interface', en: 'Interface' },
  led: { draw: stage, size: [1344, 504], pt: 'Palco · LED', en: 'Stage · LED' },
};

/** canvases + texturas das cinco aplicações; draw(state) redesenha as que estiverem visíveis */
export function createApps(THREE, { tier = 2 } = {}) {
  const k = tier >= 2 ? 1 : 0.5;
  const out = {};
  for (const [id, a] of Object.entries(APPS)) {
    const c = document.createElement('canvas');
    c.width = Math.round(a.size[0] * k); c.height = Math.round(a.size[1] * k);
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    out[id] = { canvas: c, ctx, tex, app: a };
  }
  return {
    items: out,
    draw(id, s, t) {
      const o = out[id];
      if (!o) return;
      const { ctx, canvas } = o;
      ctx.save();
      o.app.draw(ctx, canvas.width, canvas.height, s, t);
      ctx.restore();
      o.tex.needsUpdate = true;
    },
  };
}

/** página de teste: desenha num canvas 2D comum (lab/apps) */
export function drawApp(id, ctx, w, h, s, t = 0) { APPS[id].draw(ctx, w, h, s, t); }
