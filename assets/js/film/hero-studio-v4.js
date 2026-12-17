/**
 * Filme do hero v4 — "Uma linha, todas as telas".  (?hero=v4 até a aprovação; v2 segue padrão)
 * A linha da marca é a régua de montagem: divide a tela, corta, conduz e emoldura trabalhos reais.
 *
 *   SC 00  A linha     a cabeça de leitura para a ~58% da tela: o título no papel, a 1ª peça do outro lado.
 *   SC 01  Divide      a borda se ramifica e a tela vira 8 células orgânicas, cada uma com um trabalho.
 *   SC 02  Ritmo       as células viram pistas de montagem que correm no temperamento; entre elas, faixas
 *                      de papel com os clientes correndo; por um compasso a linha vira tubo.
 *   SC 03  Formatos    as pistas assentam em formatos reais (16:9, 9:16, 1:1, 4:5, LED); o gesto do símbolo
 *                      se desenha em todos ao mesmo tempo, reenquadrado em cada um, e revela o vídeo.
 *   SC 04  Sistema     os formatos sobem para o espaço; o gesto vira um tubo mate no centro. Depois o
 *                      estúdio vira a cor da página e os cartões de Trabalhos assumem.
 *
 * Modelo único: cada célula é uma distância (círculo ponderado → retângulo periódico → retângulo) e a
 * borda é onde as duas menores distâncias empatam. Mudar de cena é só mudar a forma; nada corta seco.
 * Vida sem rolagem: os vídeos (2 atlas), a batida do temperamento, a deriva da borda e das sementes.
 * Cursor: a célula sob ele cresce e dá o crédito; empurra as pistas; nos formatos mostra a ficha.
 * Vermelho: só o ponto REC da cabeça de leitura (artefato de montagem).
 */
import { ease, seg, clamp, lerp, lang } from '../motion.js';
import { MARK_STROKES } from './mark-centerline.js';
import { PATTERN_SDF } from './pattern-meta.js';
import { yieldToMain } from './engine.js';

const SDF_URL = '/assets/patterns/pattern01-sdf.webp';
const MEDIA = 'https://pelimotion-portfolio.b-cdn.net/Site/hero-v4/';
const SVGNS = 'http://www.w3.org/2000/svg';

/** fonte única dos tempos (T = agulha da rolagem, 0..1) */
export const TIMELINE = {
  open: [0.045, 0.05],        // o papel some: a 1ª peça toma a tela
  cells: [0.07, 0.16],        // as células nascem (uma a uma)
  lanes: [0.285, 0.055],      // células → pistas
  land: [0.475, 0.03],        // as pistas desaceleram até parar
  formats: [0.505, 0.06],     // pistas → formatos
  full: [0.715, 0.03],        // o gesto termina revelando tudo (casa com o 3D)
  sys: 0.755,                 // os formatos viram planos 3D (mesmo lugar)
  fly: [0.765, 0.085],        // os formatos sobem para o espaço
  tube: [0.79, 0.09],         // o símbolo se desenha em tubo
  uiOut: 0.93,
  stageOut: [0.93, 0.045],
};
export const HERO_SHOTS = [
  { id: 'linha', start: 0, end: 0.06 },
  { id: 'divide', start: 0.06, end: 0.3 },
  { id: 'ritmo', start: 0.3, end: 0.52 },
  { id: 'formatos', start: 0.52, end: 0.76 },
  { id: 'sistema', start: 0.76, end: 1 },
];
export const SHOT_NAMES = [
  { pt: 'A linha', en: 'The line' }, { pt: 'Divide', en: 'Divide' }, { pt: 'Ritmo', en: 'Rhythm' },
  { pt: 'Formatos', en: 'Formats' }, { pt: 'Sistema', en: 'System' },
];
export const SNAPS = [0.255, 0.43, 0.66, 0.87];
export const FILM_SECONDS = 40;
export const FINALE = 2;
export const UI_OUT = TIMELINE.uiOut;
export const STAGE_OUT = TIMELINE.stageOut;

/* ── os trechos (scripts/media/hero-v4-atlas.mjs: mesmos retângulos, px do atlas de 1920) ── */
const ATLAS_DIM = [[1920, 720], [1920, 640]];
const TILES = [
  { id: 'suzano', at: 0, r: [0, 0, 640, 360], client: 'Suzano', work: { pt: 'Rock in Rio', en: 'Rock in Rio' }, href: '/portfolio/suzano' },
  { id: 'bmw', at: 0, r: [640, 0, 640, 360], client: 'BMW', work: { pt: 'My App', en: 'My App' }, href: '/portfolio/bmw' },
  { id: 'colcci', at: 0, r: [1280, 0, 640, 360], client: 'Colcci', work: { pt: 'AMC Têxtil', en: 'AMC Têxtil' }, href: '/portfolio/colcci' },
  { id: 'unibrasil', at: 0, r: [0, 360, 640, 360], client: 'UniBrasil', work: { pt: 'Vestibular 2026', en: 'Admissions 2026' }, href: '/portfolio/unibrasil' },
  { id: 'beleza', at: 0, r: [640, 360, 640, 360], client: 'Beleza na Web', work: { pt: 'Beleza Experience', en: 'Beleza Experience' }, href: '/portfolio/beleza-na-web' },
  { id: 'firedogs', at: 0, r: [1280, 360, 640, 360], client: 'Firedogs', work: { pt: 'Rock at the Bar', en: 'Rock at the Bar' }, href: '/portfolio/firedogs' },
  { id: 'eqi', at: 1, r: [0, 0, 360, 640], client: 'EQI Investimentos', work: { pt: 'Cirque du Soleil', en: 'Cirque du Soleil' }, href: '/portfolio/eqi' },
  { id: 'playa', at: 1, r: [360, 0, 360, 640], client: 'Playa', work: { pt: 'Carnaplaya', en: 'Carnaplaya' }, href: '/portfolio/playa' },
  { id: 'rio', at: 1, r: [720, 0, 360, 640], client: 'Rio Carnaval', work: { pt: 'App oficial', en: 'Official app' }, href: '/portfolio/rio-carnaval' },
  { id: 'heo', at: 1, r: [1080, 0, 360, 640], client: 'HEO', work: { pt: 'Rebranding', en: 'Rebranding' }, href: '/portfolio/heo' },
  { id: 'bcmap', at: 1, r: [1442, 2, 476, 212], client: 'BC Mapping Festival', work: { pt: 'Palco de LED', en: 'LED stage' }, href: '/portfolio/bc-mapping-festival' },
  { id: 'surf', at: 1, r: [1472, 220, 416, 416], client: 'Playa', work: { pt: 'Viva intensamente', en: 'Live intensely' }, href: '/portfolio/playa' },
];
const T_ID = Object.fromEntries(TILES.map((t, i) => [t.id, i]));
TILES.forEach((t) => { t.ar = t.r[2] / t.r[3]; });

/* células: a ordem é a ordem em que nascem. Sementes em fração da tela (paisagem / retrato). */
const CELLS = [
  { tile: 'eqi', land: [0.8, 0.5], port: [0.5, 0.25], w: 0.11, at: 0 },
  { tile: 'bmw', land: [0.34, 0.3], port: [0.3, 0.55], w: 0.05, at: 0.056 },
  { tile: 'playa', land: [0.52, 0.8], port: [0.72, 0.62], w: 0.04, at: 0.07 },
  { tile: 'suzano', land: [0.13, 0.72], port: [0.35, 0.86], w: 0.05, at: 0.085 },
  { tile: 'colcci', land: [0.6, 0.2], port: [0.78, 0.38], w: 0.035, at: 0.1 },
  { tile: 'unibrasil', land: [0.93, 0.13], port: [0.18, 0.2], w: 0.02, at: 0.115 },
  { tile: 'beleza', land: [0.93, 0.86], port: [0.82, 0.88], w: 0.03, at: 0.13 },
  { tile: 'firedogs', land: [0.3, 0.95], port: [0.12, 0.4], w: 0.02, at: 0.145 },
];
const N = CELLS.length;
/** formatos da SC03 (célula → formato); as outras três recolhem */
const FORMATS = [
  { ar: 16 / 9, tile: 'suzano', label: '16:9', use: { pt: 'Filme · TV · YouTube', en: 'Film · TV · YouTube' }, mark: [0, 0.02, 0.62], fit: [0, 0, 0.62] },
  { ar: 9 / 16, tile: 'rio', label: '9:16', use: { pt: 'Stories · Reels · DOOH', en: 'Stories · Reels · DOOH' }, mark: [0.18, -0.06, 2.0], fit: [0, 0, 0.84] },
  { ar: 1, tile: 'surf', label: '1:1', use: { pt: 'Feed', en: 'Feed' }, mark: [0, 0.05, 0.86], fit: [0, 0, 0.8] },
  { ar: 4 / 5, tile: 'heo', label: '4:5', use: { pt: 'Feed vertical', en: 'Vertical feed' }, mark: [-0.12, 0.2, 1.25], fit: [0, 0, 0.8] },
  { ar: 21 / 9, tile: 'bcmap', label: '21:9', use: { pt: 'Painel de LED · palco', en: 'LED wall · stage' }, mark: [-0.26, 0.04, 0.36], fit: [0, 0, 0.56] },
];
const CELL_FORMAT = [1, 4, 2, 0, 3, -1, -1, -1];   // EQI→9:16 (vira Rio), BMW→21:9, Playa→1:1 …
/** temperamento: batida e jeito de mover */
export const TEMPS = { precisa: { bpm: 96 }, fluida: { bpm: 72 }, energica: { bpm: 128 } };

const acc = (t) => ease.accent(clamp(t, 0, 1));    // 88/88
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const COMP_FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uDpr, uLife, uGrainT, uLight, uStageOut;
uniform sampler2D uSdf; uniform vec2 uSdfSize, uPatC, uPatOff; uniform float uSdfRange, uSdfHalf, uPatScale, uLineW0, uPatAlpha;
uniform vec3 uBg, uInk, uGlow, uPage, uPaperInk;
uniform vec4 uClr[8];
uniform sampler2D uAtA, uAtB;
uniform vec4 uTileR[12]; uniform float uTileAt[12], uTileAr[12];
uniform vec4 uCellA[8], uCellB[8], uCellC[8], uCellF[8], uCellT[8], uCellM[8];
uniform float uCover, uCoverK, uWarpA, uWaveA, uWaveF, uWaveP;
uniform float uLineW, uBand, uTube, uHeadX, uHeadA;
uniform sampler2D uMark; uniform vec4 uG; uniform float uGOn;
uniform sampler2D uSala; uniform float uSysMix;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float sdfAt(vec2 t){ return (texture(uSdf, t / uSdfSize).r * 255.0 - 128.0) * uSdfRange / 127.0; }
float patDist(vec2 px, float sc, vec2 off){
  vec2 t = (px - uPatC) / sc + 0.5 * uSdfSize + off;
  return abs(sdfAt(t) + uSdfHalf * 1.04) * sc;
}
float clearing(vec2 px){
  float k = 0.0;
  for (int i = 0; i < 8; i++){
    vec4 r = uClr[i];
    if (r.z <= r.x) continue;
    float o = max(max(r.x - px.x, px.x - r.z), max(r.y - px.y, px.y - r.w));
    k = max(k, 1.0 - smoothstep(-2.0, 26.0 * uDpr, o));
  }
  return k;
}
vec3 ground(vec2 px){
  vec2 q = px / uRes;
  float g = 1.0 - smoothstep(0.0, 0.72, length((q - vec2(0.04, 0.02)) / vec2(0.75, 0.95)));
  vec3 c = mix(uBg, uGlow, g);
  float d = patDist(px, uPatScale, uPatOff);
  float a = 1.0 - smoothstep(uLineW0 - 0.85, uLineW0 + 0.85, d);
  return mix(c, uInk, a * uPatAlpha * (1.0 - clearing(px)));
}
vec3 tileCol(int k, vec2 q){
  vec4 r = uTileR[k];
  vec2 uv = r.xy + clamp(q, vec2(0.002), vec2(0.998)) * r.zw;
  return uTileAt[k] < 0.5 ? texture(uAtA, uv).rgb : texture(uAtB, uv).rgb;
}
vec2 cover(vec2 q, float fa, float ta){
  if (fa > ta) q.y = (q.y - 0.5) * ta / fa + 0.5; else q.x = (q.x - 0.5) * fa / ta + 0.5;
  return q;
}
float boxSd(vec2 p, vec2 b, float rr){ vec2 d = abs(p) - b + rr; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rr; }
float cellDist(int i, vec2 p, out float inst){
  vec4 A = uCellA[i], B = uCellB[i], C = uCellC[i];
  float da = length(p - A.xy) - A.z;
  vec2 q = p - B.xy; inst = 0.0;
  if (C.x > 0.0){ inst = floor((q.x + 0.5 * C.x) / C.x); q.x -= inst * C.x; }
  float db = boxSd(q, B.zw, C.z);
  return mix(da, db, A.w) + (1.0 - C.w) * 1e5;
}
// o gesto do símbolo: distância ao tubo do traço (unidades da largura do símbolo) e ordem do desenho
vec2 markAt(vec2 mq){
  vec2 uv = vec2((mq.x + 0.55) / 1.1, (0.3 + mq.y) / 0.6);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec2(0.3, 9.0);
  return texture(uMark, uv).rg;
}
vec3 cellCol(int i, float inst, vec2 p){
  vec4 F = uCellF[i], T = uCellT[i];
  vec2 c = F.xy + vec2(inst * uCellC[i].x, 0.0);
  vec2 q = (p - c) / F.zw + 0.5;
  int k0 = int(mod(T.x + inst * T.w + 0.5, 12.0));
  vec3 col = tileCol(k0, cover(q, F.z / F.w, uTileAr[k0]));
  if (T.z > 0.0 && inst == 0.0){
    int k1 = int(T.y + 0.5);
    col = mix(col, tileCol(k1, cover(q, F.z / F.w, uTileAr[k1])), T.z);
  }
  // o gesto: o traço revela a peça; a linha de corte passa e revela tudo; depois volta ao quadro vazio
  vec4 M = uCellM[i];
  if (uGOn > 0.0 && M.z > 0.0){
    vec2 mq = (p - M.xy) / M.z;
    vec2 mk = markAt(mq);
    float dpx = (mk.x - uG.y) * M.z;
    float st = (1.0 - smoothstep(-0.8, 0.8, dpx)) * step(mk.y, uG.x);
    float fx = (p.x - (c.x - 0.5 * F.z)) / F.z;
    float full = step(fx, uG.z) * step(uG.w, fx);
    float empty = step(fx, uG.w);
    float on = max(st * (1.0 - empty), full);
    float g = lum(col);
    vec3 dim = mix(uBg, mix(vec3(g), col, 0.3) * mix(0.85, 1.05, uLight), 0.42);
    vec3 shown = mix(dim, col, on);
    float rim = (1.0 - smoothstep(0.0, 1.3, abs(dpx))) * step(mk.y, uG.x) * (1.0 - full) * (1.0 - empty);
    shown = mix(shown, uPaperInk, rim * 0.85);
    // a linha de corte (cabeça de leitura dentro do formato)
    float cutA = (1.0 - smoothstep(0.0, 1.2 * uDpr, abs(fx - uG.z) * F.z)) * step(0.002, uG.z) * step(uG.z, 0.998);
    float cutB = (1.0 - smoothstep(0.0, 1.2 * uDpr, abs(fx - uG.w) * F.z)) * step(0.002, uG.w) * step(uG.w, 0.998);
    shown = mix(shown, uPaperInk, max(cutA, cutB) * 0.9);
    col = mix(col, shown, uGOn);
  }
  return col;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);   // origem no canto superior esquerdo
  vec3 bg = ground(px);
  vec3 col = bg;
  if (uSysMix < 1.0){
    // a borda tem a curva do pattern (deriva devagar) e, nas pistas, uma onda conhecida (o texto anda nela)
    vec2 t = px / (uPatScale * 2.4) + uPatOff * 0.35;
    vec2 warp = vec2(sdfAt(t), sdfAt(t + vec2(173.0, 59.0))) / uSdfRange * uWarpA;
    warp.y += uWaveA * sin(px.x * uWaveF + uWaveP);
    vec2 p = px + warp;
    float d1 = 1e9, d2 = 1e9, in1 = 0.0; int i1 = 0;
    for (int i = 0; i < 8; i++){
      float inst;
      float d = cellDist(i, p, inst);
      if (d < d1){ d2 = d1; d1 = d; i1 = i; in1 = inst; } else if (d < d2) d2 = d;
    }
    float covered = 1.0 - smoothstep(uCover - 0.8, uCover + 0.8, d1);
    vec3 c = covered > 0.0 ? cellCol(i1, in1, p) : bg;
    vec3 base = mix(bg, c, covered);
    // a linha: entre células (as duas menores distâncias empatam) ou o contorno (formatos)
    float e = mix(d2 - d1, abs(d1 - uCover), uCoverK);
    float w = mix(uLineW, 15.0 * uDpr, uTube);
    float x = e / max(w, 1e-3);
    float line = 1.0 - smoothstep(1.0 - 0.9 / max(w, 1.0), 1.0, x);
    // faixa de papel (pistas): papel no meio, tinta nas bordas
    vec3 band = mix(bg, uPaperInk, smoothstep(0.78, 0.95, x) * 0.7);
    // tubo: perfil redondo com luz de estúdio (o 2D ganha volume por um compasso)
    vec2 g = vec2(dFdx(e), -dFdy(e));
    float gl = length(g);
    vec2 gn = gl > 1e-4 ? g / gl : vec2(0.0);
    float xx = clamp(x, 0.0, 1.0);
    vec3 nrm = normalize(vec3(gn * xx, max(sqrt(max(1.0 - xx * xx, 0.0)), 1e-3)));
    float diff = max(dot(nrm, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
    float rim = pow(clamp(1.0 - nrm.z, 0.0, 1.0), 3.0) * 0.35;
    vec3 tube = uPaperInk * (0.22 + 0.9 * diff) + vec3(rim);
    vec3 lc = mix(mix(uPaperInk, band, uBand), tube, uTube);
    col = mix(base, lc, line * smoothstep(0.0, 1.0, uLineW));
    // cabeça de leitura
    float hd = abs(px.x - uHeadX);
    col = mix(col, vec3(0.96, 0.94, 0.91), (1.0 - smoothstep(0.4 * uDpr, 1.3 * uDpr, hd)) * uHeadA);
    if (uSysMix > 0.0) col = mix(col, bg, uSysMix);
  }
  if (uSysMix > 0.0){
    vec4 s = texture(uSala, vec2(px.x / uRes.x, 1.0 - px.y / uRes.y));
    vec3 sc = pow(max(s.rgb, 0.0), vec3(1.0 / 2.2));
    sc = mix(sc, 0.82 + 0.18 * (1.0 - exp(-(sc - 0.82) / 0.18)), step(0.82, sc));
    col = mix(col, sc, s.a * uSysMix);
  }
  vec2 q = px / uRes;
  float film = 1.0 - uStageOut;
  col *= mix(1.0, mix(0.8, 1.0, 1.0 - smoothstep(0.5, 1.3, length((q - 0.5) * vec2(uRes.x / uRes.y, 1.0)))), film * (1.0 - uLight * 0.6));
  col += (hash(px + fract(uGrainT) * vec2(91.7, 37.3)) - 0.5) * 0.028 * film;
  gl_FragColor = vec4(mix(col, uPage, uStageOut), 1.0);
}`;

/** cor CSS → vetor 0..1 (sem conversão; o passe final escreve direto) */
function cssColor(THREE, str, fallback) {
  const cv = cssColor.ctx || (cssColor.ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
  cv.fillStyle = fallback; cv.fillStyle = (str || '').trim() || fallback;
  cv.fillRect(0, 0, 1, 1);
  const d = cv.getImageData(0, 0, 1, 1).data;
  return new THREE.Vector3(d[0] / 255, d[1] / 255, d[2] / 255);
}

/** campo do gesto: distância (com sinal) ao tubo dos traços de caneta + ordem do desenho (traço + fração) */
async function markField(THREE) {
  const W = 528, H = 288, X0 = -0.55, Y1 = 0.3, S = 1.1 / W;
  const R = new Float32Array(W * H).fill(0.3), G = new Float32Array(W * H).fill(9);
  for (let s = 0; s < MARK_STROKES.length; s++) {
    const a = MARK_STROKES[s], n = a.length / 3;
    for (let i = 0; i < n - 1; i++) {
      const ax = a[i * 3], ay = a[i * 3 + 1], ah = a[i * 3 + 2], bx = a[i * 3 + 3], by = a[i * 3 + 4], bh = a[i * 3 + 5];
      const m = Math.max(ah, bh) + 0.06;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m - X0) / S)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + m - X0) / S));
      const j0 = Math.max(0, Math.floor((Y1 - Math.max(ay, by) - m) / S)), j1 = Math.min(H - 1, Math.ceil((Y1 - Math.min(ay, by) + m) / S));
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
      for (let j = j0; j <= j1; j++) {
        const py = Y1 - (j + 0.5) * S;
        for (let k = i0; k <= i1; k++) {
          const px = X0 + (k + 0.5) * S;
          const t = clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1);
          const d = Math.hypot(px - ax - dx * t, py - ay - dy * t) - (ah + (bh - ah) * t);
          const o = j * W + k;
          if (d < R[o]) { R[o] = d; G[o] = s + (i + t) / (n - 1); }
        }
      }
    }
    await yieldToMain();
  }
  const data = new Uint16Array(W * H * 2);
  for (let o = 0; o < W * H; o++) { data[o * 2] = THREE.DataUtils.toHalfFloat(R[o]); data[o * 2 + 1] = THREE.DataUtils.toHalfFloat(G[o]); }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

/** pontas afinam como caneta (o tubo não termina em conta) */
const tubeTaper = (i, n) => { const e = Math.min(1, Math.min(i, n - 1 - i) / 5); return 0.5 + 0.5 * e * e * (3 - 2 * e); };

/** tubo de espessura variável ao longo de um traço de caneta (para o símbolo 3D; desenha com drawRange) */
function strokeTube(THREE, arr, S, radial) {
  const n = arr.length / 3, pos = [], nor = [], idx = [];
  const P = (i) => new THREE.Vector3(arr[i * 3] * S, arr[i * 3 + 1] * S, 0);
  for (let i = 0; i < n; i++) {
    const t = P(Math.min(n - 1, i + 1)).sub(P(Math.max(0, i - 1))).normalize();
    const nx = -t.y, ny = t.x, r = arr[i * 3 + 2] * S * 0.92 * tubeTaper(i, n), c = P(i);
    for (let k = 0; k <= radial; k++) {
      const th = (k / radial) * Math.PI * 2, cx = Math.cos(th), sz = Math.sin(th);
      const vx = nx * cx, vy = ny * cx, vz = sz;
      pos.push(c.x + vx * r, c.y + vy * r, vz * r); nor.push(vx, vy, vz);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < radial; k++) {
    const a = i * (radial + 1) + k, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData = { segs: n - 1, per: radial * 6 };
  return g;
}

export async function createHeroFilm(engine, { sound, onTick }) {
  const { THREE, renderer, scene, tier, reduced } = engine;
  const stageEl = engine.stage;
  const high = tier >= 2;
  const conn = navigator.connection;
  const lowData = !!(conn?.saveData || /2g/.test(conn?.effectiveType || ''));
  scene.background = null; scene.fog = null;

  /* ── mídia: 2 atlas (vídeo quando dá; pôster sempre antes) ── */
  const small = !high || Math.min(screen.width, screen.height) < 700;
  const wpx = small ? 1280 : 1920;
  const texLoader = new THREE.TextureLoader();
  const atlas = ['a', 'b'].map((id) => {
    const at = { id, ready: false, video: null, vtex: null };
    at.ptex = texLoader.load(`${MEDIA}atlas-${id}-${wpx}.jpg`);
    at.ptex.flipY = false; at.ptex.colorSpace = THREE.NoColorSpace; at.ptex.minFilter = THREE.LinearFilter; at.ptex.generateMipmaps = false;
    return at;
  });
  const startVideo = (at) => {
    if (at.video || lowData) return;
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = `${MEDIA}atlas-${at.id}-${wpx}.mp4`;
    const t = new THREE.VideoTexture(v);
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    v.addEventListener('loadeddata', () => { at.ready = true; });
    at.video = v; at.vtex = t;
  };
  const texOf = (at) => (at.ready ? at.vtex : at.ptex);
  let visible = true, curT = 0;
  const syncVideos = () => {
    const want = visible && !engine.paused && curT < TIMELINE.stageOut[0] + 0.02;
    for (const at of atlas) {
      if (want) startVideo(at);
      const v = at.video;
      if (!v) continue;
      if (want && v.paused) v.play().catch(() => {});
      else if (!want && !v.paused) v.pause();
    }
  };
  engine.onVisible = (on) => { visible = on; syncVideos(); };

  const sdfTex = await new Promise((res, rej) => texLoader.load(SDF_URL, res, undefined, rej));
  sdfTex.wrapS = sdfTex.wrapT = THREE.MirroredRepeatWrapping; sdfTex.flipY = false;
  sdfTex.colorSpace = THREE.NoColorSpace; sdfTex.generateMipmaps = false;
  sdfTex.minFilter = THREE.LinearFilter; sdfTex.magFilter = THREE.LinearFilter;
  sdfTex.needsUpdate = true;
  await yieldToMain();
  const markTex = await markField(THREE);
  await yieldToMain();

  /* ── composição ── */
  const v4 = () => new THREE.Vector4();
  const U = {
    uRes: { value: new THREE.Vector2() }, uDpr: { value: 1 }, uLife: { value: 0 }, uGrainT: { value: 0 }, uLight: { value: 0 }, uStageOut: { value: 0 },
    uSdf: { value: sdfTex }, uSdfSize: { value: new THREE.Vector2(PATTERN_SDF.w, PATTERN_SDF.h) }, uSdfRange: { value: PATTERN_SDF.range }, uSdfHalf: { value: PATTERN_SDF.half },
    uPatScale: { value: 1 }, uPatC: { value: new THREE.Vector2() }, uPatOff: { value: new THREE.Vector2() }, uLineW0: { value: 1.6 }, uPatAlpha: { value: 1 },
    uBg: { value: new THREE.Vector3() }, uInk: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uPage: { value: new THREE.Vector3() }, uPaperInk: { value: new THREE.Vector3() },
    uClr: { value: Array.from({ length: 8 }, v4) },
    uAtA: { value: atlas[0].ptex }, uAtB: { value: atlas[1].ptex },
    uTileR: { value: TILES.map((t) => { const [aw, ah] = ATLAS_DIM[t.at]; return new THREE.Vector4(t.r[0] / aw, t.r[1] / ah, t.r[2] / aw, t.r[3] / ah); }) },
    uTileAt: { value: TILES.map((t) => t.at) }, uTileAr: { value: TILES.map((t) => t.ar) },
    uCellA: { value: Array.from({ length: 8 }, v4) }, uCellB: { value: Array.from({ length: 8 }, v4) }, uCellC: { value: Array.from({ length: 8 }, v4) },
    uCellF: { value: Array.from({ length: 8 }, v4) }, uCellT: { value: Array.from({ length: 8 }, v4) }, uCellM: { value: Array.from({ length: 8 }, v4) },
    uCover: { value: 0 }, uCoverK: { value: 1 }, uWarpA: { value: 0 }, uWaveA: { value: 0 }, uWaveF: { value: 0.004 }, uWaveP: { value: 0 },
    uLineW: { value: 2 }, uBand: { value: 0 }, uTube: { value: 0 }, uHeadX: { value: -10 }, uHeadA: { value: 0 },
    uMark: { value: markTex }, uG: { value: new THREE.Vector4(0, 0, 0, 0) }, uGOn: { value: 0 },
    uSala: { value: null }, uSysMix: { value: 0 },
  };
  const comp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: COMP_FRAG,
  }));
  comp.frustumCulled = false; comp.renderOrder = -1;
  scene.add(comp);

  /* ── tema ── */
  const hf = document.getElementById('hero-pin') || document.documentElement;
  const readTheme = () => {
    const light = document.documentElement.dataset.theme === 'light';
    const cs = getComputedStyle(hf);
    U.uBg.value.copy(cssColor(THREE, cs.getPropertyValue('--pf-bg'), light ? '#b6b0aa' : '#373330'));
    U.uInk.value.copy(cssColor(THREE, cs.getPropertyValue('--pf-ink'), light ? '#42403c' : '#bcb7b2'));
    U.uGlow.value.copy(cssColor(THREE, light ? '#c3bdb7' : '#58524d', '#58524d'));
    U.uPage.value.copy(cssColor(THREE, getComputedStyle(document.body).backgroundColor, light ? '#e6e3de' : '#0b0b0b'));
    U.uPaperInk.value.copy(cssColor(THREE, light ? '#1d1c1a' : '#ece7e1', '#ece7e1'));
    U.uLight.value = light ? 1 : 0;
    sysTheme?.(light);
  };

  /* ── a camada SVG: texto nas faixas (SC02), o gesto com alças (SC03), área segura ── */
  const ov = document.createElementNS(SVGNS, 'svg');
  ov.setAttribute('class', 'hf-v4-ov'); ov.setAttribute('aria-hidden', 'true');
  const mkEl = (tag, attrs, parent = ov) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const gText = mkEl('g', { class: 'v4-text' });
  const gTool = mkEl('g', { class: 'v4-tool' });
  const bands = [0, 1, 2].map((i) => {
    const path = mkEl('path', { id: `v4-band-${i}`, d: 'M0 0' }, mkEl('defs', {}));
    const text = mkEl('text', { class: 'v4-band' }, gText);
    const tp = mkEl('textPath', { href: `#v4-band-${i}` }, text);
    return { path, text, tp, len: 1, shift: 0 };
  });
  const toolPath = mkEl('path', { class: 'v4-gesture', d: '' }, gTool);
  const toolHandles = mkEl('path', { class: 'v4-handles', d: '' }, gTool);
  const toolKeysOff = mkEl('path', { class: 'v4-keys', d: '' }, gTool);
  const toolKeysOn = mkEl('path', { class: 'v4-keys is-on', d: '' }, gTool);
  const safeRect = mkEl('rect', { class: 'v4-safe', x: 0, y: 0, width: 0, height: 0 }, gTool);
  const head = document.createElement('div');
  head.className = 'hf-v4-head'; head.setAttribute('aria-hidden', 'true');
  head.innerHTML = '<i></i><span></span>';
  const headTc = head.querySelector('span');
  const fmtTags = FORMATS.map(() => {
    const d = document.createElement('div');
    d.className = 'hf-v4-fmt'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<b></b><span></span>';
    return d;
  });
  const anchor = stageEl.querySelector('.hf-hud');
  stageEl.insertBefore(ov, anchor);
  stageEl.insertBefore(head, anchor);
  fmtTags.forEach((d) => stageEl.insertBefore(d, anchor));
  const bandWords = () => (lang() === 'en'
    ? ['Suzano — BMW — Colcci — UniBrasil — Beleza na Web — Firedogs — EQI — ', 'Motion system — Campaign — CGI — LED wall — Social — Live events — ', 'Playa — Rio Carnaval — HEO — BC Mapping Festival — Suzano — BMW — ']
    : ['Suzano — BMW — Colcci — UniBrasil — Beleza na Web — Firedogs — EQI — ', 'Sistema de movimento — Campanha — CGI — Painel de LED — Social — Eventos — ', 'Playa — Rio Carnaval — HEO — BC Mapping Festival — Suzano — BMW — ']);
  const setBandText = () => bandWords().forEach((w, i) => { bands[i].tp.textContent = w.repeat(6); bands[i].len = 0; });
  const setFmtText = () => FORMATS.forEach((f, i) => {
    fmtTags[i].querySelector('b').textContent = f.label;
    fmtTags[i].querySelector('span').textContent = f.use[lang()];
  });
  setBandText(); setFmtText();
  document.addEventListener('plm:lang', () => { setBandText(); setFmtText(); creditKey = ''; });

  /* ── layout ── */
  const svg = stageEl.querySelector('.hf-lines');
  const CLEAR_SEL = ['#hf-title .hero-eyebrow .label', '#hf-title .hero-title > span', '#hf-title .hero-lead', '#hf-title .hero-actions .btn',
    '.nav-links', '.nav-logo', '.nav-tools', '.hf-bar', '.hf-hud'];
  const clr = [];
  let W = 1, H = 1, dpr = 1, cw = 1, ch = 1, portrait = false;
  const fmtRects = FORMATS.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));   // px do dispositivo, centro + tamanho
  const sysPose = FORMATS.map(() => ({}));
  function layoutFormats() {
    // em retrato a legenda e os controles ocupam o pé: os formatos param acima da legenda
    const subEl = document.querySelector('.hf-sub'), sr = stageEl.getBoundingClientRect();
    const subTop = subEl ? (subEl.getBoundingClientRect().bottom - sr.top - 62) * dpr : H;
    const top = (portrait ? 118 : 150) * dpr, bot = portrait ? Math.min(H - 210 * dpr, subTop - 10 * dpr) : H - 200 * dpr;
    const avail = bot - top;
    const put = (i, x0, y, w, h) => Object.assign(fmtRects[i], { x: x0 + w / 2, y: y + h / 2, w, h });
    if (!portrait) {
      // [16:9 sobre o LED] · 9:16 · [4:5 sobre o 1:1] — cada coluna com a altura disponível
      let A = avail;
      const g = 22 * dpr;
      const widths = (A) => [(A - g) / (9 / 16 + 9 / 21), A * 9 / 16, (A - g) / 2.25];
      let w = widths(A);
      const total = w[0] + w[1] + w[2] + 2 * g;
      if (total > W * 0.86) { A *= (W * 0.86 - 2 * g) / (total - 2 * g); w = widths(A); }
      const y0 = top + (avail - A) / 2;
      let x = (W - (w[0] + w[1] + w[2] + 2 * g)) / 2;
      put(0, x, y0, w[0], w[0] * 9 / 16);
      put(4, x, y0 + w[0] * 9 / 16 + g, w[0], w[0] * 9 / 21);
      x += w[0] + g;
      put(1, x, y0, w[1], A);
      x += w[1] + g;
      put(3, x, y0, w[2], w[2] * 1.25);
      put(2, x, y0 + w[2] * 1.25 + g, w[2], w[2]);
    } else {
      // retrato: 16:9 em cima · [9:16 | 4:5 sobre 1:1] · LED embaixo
      const g = 10 * dpr; let wd = W * 0.94;
      wd = Math.min(wd, (avail * 0.55) / (9 / 16 + 9 / 21));
      const x0 = (W - wd) / 2, h169 = wd * 9 / 16, hLed = wd * 9 / 21;
      const hm = avail - h169 - hLed - 2 * g;
      const w916 = hm * 9 / 16, wc = Math.min(wd - w916 - g, (hm - g) / 2.25);
      put(0, x0, top, wd, h169);
      const xm = x0 + (wd - (w916 + g + wc)) / 2;
      put(1, xm, top + h169 + g, w916, hm);
      put(3, xm + w916 + g, top + h169 + g, wc, wc * 1.25);
      put(2, xm + w916 + g, top + h169 + g + wc * 1.25 + g, wc, wc);
      put(4, x0, top + h169 + g + hm + g, wd, hLed);
    }
  }
  function measure() {
    const sr = stageEl.getBoundingClientRect();
    const size = new THREE.Vector2(); renderer.getDrawingBufferSize(size);
    W = size.x; H = size.y; cw = sr.width; ch = sr.height; dpr = W / Math.max(1, sr.width);
    portrait = sr.height > sr.width * 1.05;
    U.uRes.value.set(W, H); U.uDpr.value = dpr;
    const toPx = (x, y) => [(x - sr.left) * dpr, (y - sr.top) * dpr];
    const r = svg?.getBoundingClientRect();
    if (r && r.width > 10) {
      const [cx, cy] = toPx(r.left + r.width / 2, r.top + r.height / 2);
      U.uPatC.value.set(cx, cy);
      U.uPatScale.value = (r.width / 1300) * (1300 / PATTERN_SDF.w) * dpr;
      U.uLineW0.value = Math.max(0.7, 1.15 * (r.width / 1300) * dpr);
    } else {
      U.uPatC.value.set(W / 2, H / 2);
      U.uPatScale.value = Math.max(W / PATTERN_SDF.w, H / PATTERN_SDF.h) * 1.32;
    }
    ov.setAttribute('viewBox', `0 0 ${cw} ${ch}`);
    clr.length = 0;
    for (const sel of CLEAR_SEL) {
      document.querySelectorAll(sel).forEach((e) => {
        const b = e.getBoundingClientRect();
        if (b.width < 2 || b.height < 2 || clr.length >= 8) return;
        const [x0, y0] = toPx(b.left, b.top), [x1, y1] = toPx(b.right, b.bottom);
        clr.push({ v: [x0 - 6, y0 - 6, x1 + 6, y1 + 6], title: !!e.closest('#hf-title') });
      });
    }
    layoutFormats();
    bands.forEach((b) => { b.len = 0; });
    resizeSys?.();
  }
  engine.onResize = () => measure();
  if (document.fonts?.ready) document.fonts.ready.then(measure);
  document.addEventListener('plm:lang', () => requestAnimationFrame(measure));

  /* ── crédito (prova + caminho para o case) ── */
  const credit = document.getElementById('hf-credit');
  const creditA = credit?.querySelector('a');
  let creditKey = '';
  const setCredit = (tile) => {
    const k = tile ? tile.id + lang() : '';
    if (k === creditKey || !credit) return;
    creditKey = k;
    credit.classList.toggle('is-on', !!tile);
    if (!tile) return;
    creditA.href = tile.href;
    creditA.querySelector('.c').textContent = tile.client;
    creditA.querySelector('.w').textContent = tile.work[lang()];
  };

  /* ── o sistema no espaço (SC04): planos com o mesmo atlas + o gesto em tubo mate ── */
  const sala = new THREE.Scene();
  const cam3 = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
  const CAM0 = new THREE.Vector3(0, 1.25, 8), D0 = 6;
  sala.environment = engine.scene.environment;
  const salaRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: high ? 4 : 0 });
  U.uSala.value = salaRT.texture;
  const planeMat = (tileIdx) => new THREE.ShaderMaterial({
    uniforms: { uAt: { value: null }, uRect: { value: U.uTileR.value[tileIdx] }, uCrop: { value: new THREE.Vector4(1, 1, 0, 0) }, uGain: { value: 1 }, uInk: { value: U.uPaperInk.value }, uEdge: { value: new THREE.Vector2(0.004, 0.004) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform sampler2D uAt; uniform vec4 uRect, uCrop; uniform float uGain; uniform vec3 uInk; uniform vec2 uEdge; varying vec2 vUv;
      void main(){ vec2 q = vec2(vUv.x, 1.0 - vUv.y) * uCrop.xy + uCrop.zw;
        vec3 c = texture2D(uAt, uRect.xy + clamp(q, 0.002, 0.998) * uRect.zw).rgb * uGain;
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0); }`,
  });
  const planes = FORMATS.map((f, i) => {
    const k = T_ID[f.tile], m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), planeMat(k));
    m.userData = { tile: k, ar: f.ar }; sala.add(m);
    return m;
  });
  // três peças a mais, ao fundo: o sistema é maior que a vitrine
  const EXTRA = [{ tile: 'bmw', ar: 16 / 9 }, { tile: 'unibrasil', ar: 16 / 9 }, { tile: 'playa', ar: 9 / 16 }];
  const extras = EXTRA.map((e) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), planeMat(T_ID[e.tile])); m.userData = { tile: T_ID[e.tile], ar: e.ar }; sala.add(m); return m; });
  const setCrop = (m, sa) => {
    const ta = TILES[m.userData.tile].ar;
    m.material.uniforms.uCrop.value.set(...(sa > ta ? [1, ta / sa, 0, (1 - ta / sa) / 2] : [sa / ta, 1, (1 - sa / ta) / 2, 0]));
  };
  // destino no espaço (x, y do centro, z, altura, giro y)
  const SYS = [
    [-2.5, 2.35, -2.5, 1.4, 0.32], [-3.95, 1.4, -0.8, 2.5, 0.6], [2.5, 2.4, -2.3, 1.25, -0.32], [3.55, 1.2, -0.9, 1.6, -0.6], [0, 3.05, -5.0, 1.15, 0],
  ];
  const SYS_X = [[-5.9, 3.0, -4.6, 1.05, 0.45], [5.9, 3.05, -4.5, 1.05, -0.45], [6.4, 0.95, -2.6, 1.7, -0.7]];
  const symS = 2.5, tubes = [], caps = [];
  const tubeMat = new THREE.MeshPhysicalMaterial({ color: 0xd9d3cc, roughness: 0.62, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6, envMapIntensity: 0.55 });
  const sym = new THREE.Group(); sala.add(sym);
  MARK_STROKES.forEach((arr) => {
    const g = strokeTube(THREE, arr, symS, high ? 18 : 10);
    const m = new THREE.Mesh(g, tubeMat); sym.add(m); tubes.push(m);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, high ? 18 : 10, high ? 12 : 8), tubeMat); sym.add(cap); caps.push(cap);
  });
  sym.position.set(0, 0.2 * symS + 0.12, 0.2);
  const key = new THREE.DirectionalLight(0xfff1e2, 2.4); key.position.set(-3, 5, 4); sala.add(key);
  const rim = new THREE.DirectionalLight(0xd6e2ff, 1.2); rim.position.set(3, 2.5, -4); sala.add(rim);
  sala.add(new THREE.HemisphereLight(0xffffff, 0x4a4540, 0.5));
  const floorU = { uCol: { value: new THREE.Vector3() }, uA: { value: 0 }, uSP: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uSC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uSym: { value: new THREE.Vector2(symS * 0.47, 0.2) } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({
    uniforms: floorU, transparent: true, depthWrite: true,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform vec3 uCol; uniform float uA; uniform vec3 uSP[8]; uniform vec3 uSC[8]; uniform vec2 uSym; varying vec3 vW;
      void main(){
        vec3 c = uCol;
        vec3 E = vec3(0.0);
        for (int i = 0; i < 8; i++){ vec3 L = uSP[i] - vW; E += uSC[i] / (1.0 + dot(L, L) * 0.9); }
        float sh = exp(-pow(max(abs(vW.x) - uSym.x, 0.0) * 3.0, 2.0) - pow((vW.z - uSym.y) * 2.6, 2.0));
        c = c * (1.0 - 0.35 * sh) + E * 0.35;
        float fade = 1.0 - smoothstep(6.0, 18.0, length(vW.xz));
        gl_FragColor = vec4(pow(c, vec3(2.2)), uA * fade);
      }`,
  }));
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1; sala.add(floor);
  // cor média de cada peça (do pôster) para a luz das telas no piso
  const tileAvg = TILES.map(() => new THREE.Vector3(0.3, 0.3, 0.3));
  const readAvg = () => {
    const img = atlas.map((a) => a.ptex.image);
    if (!img[0] || !img[1]) return;
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 12;
    const x = cv.getContext('2d', { willReadFrequently: true });
    TILES.forEach((t, i) => {
      const [aw, ah] = ATLAS_DIM[t.at], im = img[t.at];
      try {
        x.drawImage(im, (t.r[0] / aw) * im.width, (t.r[1] / ah) * im.height, (t.r[2] / aw) * im.width, (t.r[3] / ah) * im.height, 0, 0, 4, 4);
        const d = x.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0;
        for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; b += d[k + 2]; }
        tileAvg[i].set(r / 4080, g / 4080, b / 4080);
      } catch (e) { /* sem leitura: cinza */ }
    });
  };
  let sysTheme = (light) => {
    tubeMat.color.setHex(light ? 0x2b2926 : 0xd9d3cc);
    floorU.uCol.value.copy(U.uBg.value);
  };
  const resizeSys = () => {
    salaRT.setSize(W, H);
    cam3.aspect = cw / Math.max(1, ch); cam3.fov = portrait ? 50 : 34; cam3.updateProjectionMatrix();
  };
  readTheme();
  new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });

  /* ── a passagem para Trabalhos (posição real da rolagem, ida = volta) ── */
  const pinEl = document.getElementById('hero-pin');
  const secEl = document.getElementById('trabalhos');

  /* ── estado ── */
  const st = {
    bb: CELLS.map(() => [0, 0, 0, 0]), bbN: CELLS.map(() => [0, 0, 0, 0]), bbInit: false,
    temp: 'precisa', T: 0, frame: 0, inkAt: -1, dark: undefined, hm: undefined, hh: undefined,
    w: new Float32Array(N), hov: new Float32Array(N), seed: CELLS.map(() => [0, 0]),
    lane: new Float32Array(4), laneV: new Float32Array(4), push: 0, lastQ: -1, laneH: new Float32Array(4).fill(1),
    hoverCell: -1, hoverFmt: -1, fmtHov: new Float32Array(FORMATS.length), gBeat: 0, tubeK: 0,
  };
  // pistas: célula → (pista, posição na pista), pela altura e pela ordem horizontal da semente
  const LANES = (p) => (p ? 3 : 4);
  const laneOf = new Int8Array(N), slotOf = new Int8Array(N);
  const assignLanes = () => {
    const nl = LANES(portrait), per = Math.ceil(N / nl);
    const order = CELLS.map((c, i) => [i, (portrait ? c.port : c.land)[1]]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    for (let l = 0; l < nl; l++) {
      const grp = order.slice(l * per, (l + 1) * per).sort((a, b) => (portrait ? CELLS[a].port : CELLS[a].land)[0] - (portrait ? CELLS[b].port : CELLS[b].land)[0]);
      grp.forEach((c, j) => { laneOf[c] = l; slotOf[c] = j; });
    }
  };
  measure(); assignLanes();
  let lastPortrait = portrait;

  // distância de uma célula (mesma conta do shader, sem a deriva da borda) — para o cursor e o crédito
  const P = { a: CELLS.map(() => [0, 0, 0, 0]), b: CELLS.map(() => [0, 0, 0, 0]), c: CELLS.map(() => [0, 0, 0, 0]) };
  const cellDistJS = (i, x, y) => {
    const A = P.a[i], B = P.b[i], C = P.c[i];
    const da = Math.hypot(x - A[0], y - A[1]) - A[2];
    let qx = x - B[0];
    if (C[0] > 0) qx -= Math.floor((qx + 0.5 * C[0]) / C[0]) * C[0];
    const dx = Math.abs(qx) - B[2], dy = Math.abs(y - B[1]) - B[3];
    const db = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
    return lerp(da, db, A[3]) + (1 - C[3]) * 1e5;
  };
  const cellAt = (x, y) => { let b = -1, bd = 1e9; for (let i = 0; i < N; i++) { const d = cellDistJS(i, x, y); if (d < bd) { bd = d; b = i; } } return [b, bd]; };

  /* gesto: 8 tempos por ciclo, o temperamento muda a curva do desenho */
  const gesture = (beats, temp) => {
    const g = ((beats % 8) + 8) % 8;
    let prog;
    if (temp === 'fluida') prog = 5 * (0.5 - 0.5 * Math.cos(Math.PI * clamp(g / 4, 0, 1)));
    else if (temp === 'energica') prog = Math.min(5, Math.floor(clamp(g / 2.6, 0, 1) * 5 * 6) / 6);
    else { prog = 0; for (let s = 0; s < 5; s++) prog += acc(seg(g, s * 0.78, 0.72)); }
    const thick = 0.022 * acc(seg(g, 4.05, 0.7));
    const w1 = acc(seg(g, 4.7, temp === 'energica' ? 0.5 : 1.0));
    const w2 = acc(seg(g, 6.9, temp === 'energica' ? 0.45 : 0.95));
    return [prog, thick, w1, w2];
  };

  engine.update = ({ time: life, clock, dt, T, pointer }) => {
    st.frame++; st.T = T; st.clock = clock; curT = T;
    if (portrait !== lastPortrait) { lastPortrait = portrait; assignLanes(); }
    U.uLife.value = life;
    U.uGrainT.value = reduced || engine.paused ? 0 : life * 7;
    U.uPatOff.value.set(life * 0.9, life * 0.35);
    U.uAtA.value = texOf(atlas[0]); U.uAtB.value = texOf(atlas[1]);
    if (st.frame % 10 === 0) syncVideos();
    if (st.frame === 30 || st.frame % 240 === 0) readAvg();
    const bpm = TEMPS[st.temp].bpm;
    const beats = (life * bpm) / 60;
    const red = reduced ? 0.5 : 1;

    /* abertura: o título sai; a cabeça de leitura entra e assenta em ~58% */
    const out = ease.move(seg(T, 0.012, 0.05));
    clr.forEach((q, i) => { if (q.title && out > 0.6) U.uClr.value[i].set(0, 0, 0, 0); else U.uClr.value[i].set(...q.v); });
    for (let i = clr.length; i < 8; i++) U.uClr.value[i].set(0, 0, 0, 0);
    const inkP = st.inkAt < 0 ? 0 : acc(clamp((clock - st.inkAt) / 1.5, 0, 1));
    const intro = Math.max(inkP, seg(T, 0.004, 0.02));
    const edge = portrait ? lerp(-0.08, 0.47, intro) : lerp(1.08, 0.58, intro);   // fração da tela
    const openK = ease.move(seg(T, ...TIMELINE.open));      // 0 = papel + 1ª peça, 1 = a peça toma a tela
    const cellsK = seg(T, ...TIMELINE.cells);
    const laneK = ease.move(seg(T, ...TIMELINE.lanes));
    const landK = seg(T, ...TIMELINE.land);
    const fmtK = ease.move(seg(T, ...TIMELINE.formats));
    U.uPatAlpha.value = lerp(1, 0.5, out) * lerp(1, 0.55, fmtK);
    // borda: espessura da linha por cena
    U.uWarpA.value = (portrait ? 16 : 22) * dpr * (1 - laneK);
    U.uWaveA.value = 7 * dpr * laneK * (1 - fmtK);
    U.uWaveF.value = (Math.PI * 2) / (W * 0.62);
    U.uWaveP.value = 0;

    /* parâmetros de cada célula */
    const nl = LANES(portrait);
    // pistas: altura de cada uma (a do cursor cresce)
    const py = (1 - pointer.sy) * 0.5 * H;
    let sumH = 0;
    for (let l = 0; l < nl; l++) {
      const c = (l + 0.5) / nl * H;
      const want = 1 + 0.55 * Math.exp(-Math.pow((py - c) / (H / nl * 0.6), 2)) * pointer.on * (1 - fmtK);
      st.laneH[l] += (want - st.laneH[l]) * (1 - Math.exp(-dt * 6));
      sumH += st.laneH[l];
    }
    const laneTop = [];
    { let y = 0; for (let l = 0; l < nl; l++) { laneTop.push(y); y += (st.laneH[l] / sumH) * H; } laneTop.push(H); }
    // pistas correm: o temperamento muda o jeito (segura-move-segura · contínuo · em dois, na batida)
    const runOn = (1 - landK) * seg(T, TIMELINE.lanes[0], 0.02) * (engine.paused ? 0 : 1);
    const ph = beats % 1;
    let gate;
    if (st.temp === 'fluida') gate = 1;
    else if (st.temp === 'energica') gate = ph < 0.28 ? Math.pow(Math.sin(Math.PI * ph / 0.28), 2) / 0.14 : 0;
    else gate = ph < 0.62 ? Math.pow(Math.sin(Math.PI * ph / 0.62), 4) / (0.375 * 0.62) : 0;
    st.push += ((pointer.vx * 0.32 * W) * pointer.on - st.push) * (1 - Math.exp(-dt * 3));
    const cwid = W * (portrait ? 0.82 : 0.58), per = cwid * Math.ceil(N / nl);
    if (T < TIMELINE.lanes[0]) st.lane.fill(0);   // antes das pistas: a cópia principal é a célula
    for (let l = 0; l < nl; l++) {
      const dir = l % 2 ? -1 : 1, sp = [0.9, 1.25, 0.75, 1.1][l] * W * 0.055 * red;
      st.lane[l] += (dir * sp * gate + st.push * (1 - landK)) * dt * runOn;
    }
    const q12 = st.temp === 'energica' ? Math.floor(life * 12) : -2;   // "em dois": a pista anda a 12 qps
    if (q12 !== st.lastQ || st.temp !== 'energica') { st.lastQ = q12; st.laneShown = Array.from(st.lane); }

    // batida nas células: rebalanceia o peso (segura-move-segura); fluida respira; enérgica estala
    const bn = Math.floor(beats), bf = beats - bn;
    let cellBest = -1, cellBestW = -1e9;
    // o quadro do conteúdo segue a região real de cada célula (grade grossa, quadro anterior)
    if (laneK < 1) {
      const GX = 40, GY = 25, mn = st.bbN;
      for (let i = 0; i < N; i++) { mn[i][0] = mn[i][1] = 1e9; mn[i][2] = mn[i][3] = -1e9; }
      for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
        const x = (gx + 0.5) / GX * W, y = (gy + 0.5) / GY * H;
        let best = -1, bd = 1e9;
        for (let i = 0; i < N; i++) {
          const A = P.a[i]; if (!P.c[i][3]) continue;
          const d = Math.hypot(x - A[0], y - A[1]) - A[2];
          if (d < bd) { bd = d; best = i; }
        }
        if (best < 0) continue;
        const m = mn[best];
        m[0] = Math.min(m[0], x); m[1] = Math.min(m[1], y); m[2] = Math.max(m[2], x); m[3] = Math.max(m[3], y);
      }
      const k = st.bbInit ? 1 - Math.exp(-dt * 6) : 1; st.bbInit = true;
      for (let i = 0; i < N; i++) {
        const m = mn[i]; if (m[2] < m[0]) continue;
        const pad = 0.5 * W / GX;
        const tgt = [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2, m[2] - m[0] + 2 * pad, m[3] - m[1] + 2 * pad];
        for (let j = 0; j < 4; j++) st.bb[i][j] += (tgt[j] - st.bb[i][j]) * k;
      }
    }
    for (let i = 0; i < N; i++) {
      const c = CELLS[i], sd = portrait ? c.port : c.land;
      const born = i === 0 ? 1 : acc(seg(T, c.at, 0.03));
      const sx = sd[0] * W + Math.sin(life * 0.21 + i * 1.7) * 0.012 * W * red, sy = sd[1] * H + Math.cos(life * 0.17 + i * 2.3) * 0.012 * H * red;
      st.seed[i][0] = sx; st.seed[i][1] = sy;
      let beatW;
      if (st.temp === 'fluida') beatW = Math.sin(life * 0.8 + i * 1.3);
      else {
        const a = hash(bn * 13 + i) * 2 - 1, b = hash((bn + 1) * 13 + i) * 2 - 1;
        const k = st.temp === 'energica' ? (bf < 0.22 ? acc(bf / 0.22) : 1) : acc(seg(bf, 0, 0.6));
        beatW = lerp(a, b, k);
      }
      st.hov[i] += ((st.hoverCell === i ? 1 : 0) - st.hov[i]) * (1 - Math.exp(-dt * 5));
      const base = c.w * W + beatW * 0.03 * W * red * (engine.paused ? 0 : 1) + st.hov[i] * 0.07 * W;
      const r = lerp(-0.9 * W, base, born);
      // célula → caixa: pista (SC02) e formato (SC03)
      const l = laneOf[i], j = slotOf[i];
      const lt = laneTop[Math.min(l, nl - 1)], lb = laneTop[Math.min(l, nl - 1) + 1];
      const lane = st.laneShown?.[l] ?? 0;
      const cx0 = (portrait ? 0.5 : 0.29) * W + j * cwid + lane;
      const f = CELL_FORMAT[i];
      let bx, by, bhx, bhy, period, tileB = T_ID[c.tile], instBase = 0;
      // a cópia da célula mais perto do centro (ou do formato) é a "principal"
      const target = f >= 0 ? fmtRects[f].x : W / 2;
      const gstar = Math.round((target - cx0) / per);
      instBase = gstar;
      const lx = cx0 + gstar * per;
      if (f >= 0) {
        const R = fmtRects[f];
        bx = lerp(lx, R.x, fmtK); by = lerp((lt + lb) / 2, R.y, fmtK);
        bhx = lerp(cwid / 2, R.w / 2, fmtK); bhy = lerp((lb - lt) / 2, R.h / 2, fmtK);
      } else {
        bx = lx; by = (lt + lb) / 2;
        bhx = cwid / 2 * (1 - fmtK); bhy = (lb - lt) / 2 * (1 - fmtK);
      }
      period = fmtK >= 1 ? 0 : per / Math.max(1e-3, 1 - fmtK * 0.995);
      // SC00: a 1ª peça é uma caixa do outro lado da cabeça de leitura; depois vira célula
      let shapeK = laneK;
      if (i === 0 && openK < 1) {
        const ex = edge * W, ey = edge * H;
        const ob = portrait ? [W / 2, ey / 2 - 0.5 * H, W, ey / 2 + 0.5 * H] : [(ex + W) / 2 + 0.5 * W, H / 2, (W - ex) / 2 + 0.5 * W, H];
        const k = 1 - openK;
        P.a[i] = [sx, sy, r, lerp(laneK, 1, k)];
        P.b[i] = [lerp(bx, ob[0], k), lerp(by, ob[1], k), lerp(bhx, ob[2], k), lerp(bhy, ob[3], k)];
        shapeK = lerp(laneK, 1, k);
      } else {
        P.a[i] = [sx, sy, r, shapeK];
        P.b[i] = [bx, by, bhx, bhy];
      }
      P.c[i] = [laneK > 0 && (i !== 0 || openK >= 1) ? period * laneK + 1e6 * (1 - laneK) : 0, 0, 0, born > 0.001 && !(CELL_FORMAT[i] < 0 && fmtK > 0.3) ? 1 : 0];
      if (P.c[i][0] > 5e5) P.c[i][0] = 0;
      U.uCellA.value[i].set(...P.a[i]); U.uCellB.value[i].set(...P.b[i]);
      U.uCellC.value[i].set(P.c[i][0], 0, 3 * dpr * fmtK, P.c[i][3]);
      // enquadramento do conteúdo: em volta da semente (células) → a caixa
      const fr = Math.max(Math.abs(r), 0.18 * W) * 2.1;
      const bb = st.bb[i], hasBB = bb[2] > 1;
      const fc = hasBB ? bb : [sx, sy, fr, fr * 0.75];
      const frame = [lerp(fc[0], bx, shapeK), lerp(fc[1], by, shapeK), lerp(fc[2], bhx * 2, shapeK), lerp(fc[3], bhy * 2, shapeK)];
      if (i === 0 && openK < 1) { const k = 1 - openK; frame[0] = lerp(frame[0], portrait ? W / 2 : (edge * W + W) / 2, k); frame[1] = lerp(frame[1], portrait ? edge * H / 2 : H / 2, k); frame[2] = lerp(frame[2], portrait ? W : W * (1 - edge), k); frame[3] = lerp(frame[3], portrait ? edge * H : H, k); }
      U.uCellF.value[i].set(...frame);
      const fmtTile = f >= 0 ? T_ID[FORMATS[f].tile] : tileB;
      const x = f >= 0 ? acc(seg(T, TIMELINE.formats[0] + 0.01, 0.04)) : 0;
      U.uCellT.value[i].set(tileB + instBase * 5, fmtTile, x, 5);
      // o gesto em cada formato, reenquadrado (o hover faz o formato "ajustar" o gesto)
      if (f >= 0) {
        const R = fmtRects[f], F = FORMATS[f];
        const hk = st.fmtHov[f];
        const mx = lerp(F.mark[0], F.fit[0], hk), my = lerp(F.mark[1], F.fit[1], hk), ms = lerp(F.mark[2], F.fit[2], hk);
        U.uCellM.value[i].set(bx + mx * R.w, by - my * R.h, ms * R.w * fmtK, 0);
      } else U.uCellM.value[i].set(0, 0, 0, 0);
      if (born > 0.5 && r > cellBestW && T < TIMELINE.lanes[0]) { cellBestW = r; cellBest = i; }
    }
    U.uCover.value = lerp(0, 3 * W, openK) * Math.pow(1 - fmtK, 4);
    U.uCoverK.value = Math.max(1 - openK, fmtK);
    // a linha por cena: fina (células) → faixa de papel com texto (pistas) → contorno (formatos)
    const bandW = (portrait ? 20 : 26) * dpr;
    const tubeBeat = (beats % 4) / 4;
    const tubeTarget = laneK * (1 - fmtK) * (tubeBeat > 0.75 ? Math.sin(Math.PI * (tubeBeat - 0.75) / 0.25) : 0);
    st.tubeK += (tubeTarget - st.tubeK) * (1 - Math.exp(-dt * 10));
    U.uTube.value = st.tubeK;
    U.uBand.value = laneK * (1 - fmtK);
    U.uLineW.value = lerp(lerp(1.6 * dpr, bandW, laneK), 1.4 * dpr, fmtK) * (T < 0.001 && inkP < 0.01 ? 0 : 1);

    /* cabeça de leitura: SC00 (é a borda) e SC02 (o centro da montagem) */
    const headA = (1 - openK) * intro + laneK * (1 - fmtK) * 0.85;
    const headX = (1 - openK) > 0.01 ? edge * W : W * 0.5;
    U.uHeadA.value = portrait && openK < 1 ? 0 : headA;
    U.uHeadX.value = headX;
    head.style.opacity = (portrait && openK < 1 ? 0 : headA * (1 - st.tubeK)).toFixed(3);
    head.style.transform = `translate3d(${(headX / dpr).toFixed(1)}px, 0, 0)`;
    if (st.frame % 2 === 0) {
      const f = Math.floor(life * 24);
      headTc.textContent = `00:00:${String(Math.floor(f / 24) % 60).padStart(2, '0')}:${String(f % 24).padStart(2, '0')}`;
    }

    /* SC03: o gesto */
    let [prog, thick, w1, w2] = gesture(beats - st.gBeat, st.temp);
    if (fmtK < 0.02) st.gBeat = beats - 6;   // os formatos chegam cheios; a linha de corte esvazia; o gesto desenha
    const fullK = acc(seg(T, ...TIMELINE.full));
    w1 = lerp(w1, 1, fullK); w2 = lerp(w2, 0, fullK);
    U.uG.value.set(prog, thick, w1, w2);
    U.uGOn.value = fmtK;

    /* cursor: célula / formato sob ele; crédito */
    const mx = (pointer.sx * 0.5 + 0.5) * W, my = (1 - (pointer.sy * 0.5 + 0.5)) * H;
    const hovering = pointer.on > 0.5;
    let creditTile = null;
    // a peça numa posição da célula (a cópia certa da pista; no formato, a peça do formato)
    const tileAt = (ci, x) => {
      const C = P.c[ci], Tu = U.uCellT.value[ci];
      const inst = C[0] > 0 ? Math.floor((x - P.b[ci][0] + 0.5 * C[0]) / C[0]) : 0;
      if (inst === 0 && Tu.z > 0.5) return TILES[Tu.y];
      return TILES[(((Tu.x + inst * Tu.w) % 12) + 12) % 12];
    };
    if (fmtK < 0.5 && T < TIMELINE.sys) {
      let [ci, cd] = hovering ? cellAt(mx, my) : [-1, 0];
      if (ci >= 0 && cd > U.uCover.value) ci = -1;   // no papel (SC00) não há peça
      st.hoverCell = ci;
      if (ci >= 0) creditTile = tileAt(ci, mx);
      else if (laneK > 0.5) { const [cc] = cellAt(W / 2, H / 2); if (cc >= 0) creditTile = tileAt(cc, W / 2); }
      else creditTile = TILES[T_ID[CELLS[cellBest >= 0 ? cellBest : 0].tile]];
    } else st.hoverCell = -1;
    // formatos
    st.hoverFmt = -1;
    if (fmtK > 0.9 && T < TIMELINE.sys && hovering) fmtRects.forEach((R, f) => { if (Math.abs(mx - R.x) < R.w / 2 && Math.abs(my - R.y) < R.h / 2) st.hoverFmt = f; });
    FORMATS.forEach((_, f) => { st.fmtHov[f] += ((st.hoverFmt === f ? 1 : 0) - st.fmtHov[f]) * (1 - Math.exp(-dt * 4)); });
    if (fmtK > 0.5 && T < TIMELINE.sys + 0.04) creditTile = TILES[T_ID[FORMATS[st.hoverFmt >= 0 ? st.hoverFmt : 0].tile]];
    if (T < 0.004 && inkP < 0.5) creditTile = null;
    if (T > TIMELINE.sys + 0.04) creditTile = null;
    st.creditTile = creditTile;
    setCredit(creditTile);
    stageEl.style.cursor = (st.hoverCell >= 0 || st.hoverFmt >= 0) ? 'pointer' : '';
    if (pointer.clicks.length && creditTile && (st.hoverCell >= 0 || st.hoverFmt >= 0)) location.href = creditTile.href;

    /* SVG: faixas com texto (pistas) e o gesto à mostra (formatos) */
    const bandsOn = laneK * (1 - fmtK) * (1 - st.tubeK);
    gText.style.opacity = bandsOn.toFixed(3);
    if (bandsOn > 0.01) {
      const A = 7 * laneK * (1 - fmtK), fr = (Math.PI * 2) / (cw * 0.62);
      bands.forEach((b, k) => {
        if (k >= nl - 1) { b.text.style.display = 'none'; return; }
        b.text.style.display = '';
        const yb = laneTop[k + 1] / dpr;
        let d = '';
        for (let x = -20; x <= cw + 20; x += 24) d += `${x === -20 ? 'M' : 'L'}${x.toFixed(1)} ${(yb + A * Math.sin(x * fr) + 4).toFixed(1)}`;
        b.path.setAttribute('d', d);
        if (!b.len) b.len = b.tp.getComputedTextLength?.() / 6 || 600;
        b.shift = ((st.laneShown?.[k] ?? 0) / dpr) * (k % 2 ? 0.6 : -0.6) - life * 14 * red * (engine.paused ? 0 : 1);
        const o = ((b.shift % b.len) + b.len) % b.len - b.len;
        b.tp.setAttribute('startOffset', o.toFixed(1));
      });
    }
    const toolOn = fmtK * (1 - seg(T, TIMELINE.sys - 0.02, 0.02));
    gTool.style.opacity = toolOn.toFixed(3);
    fmtTags.forEach((d, f) => {
      const R = fmtRects[f];
      d.style.opacity = (toolOn * (0.55 + 0.45 * st.fmtHov[f])).toFixed(3);
      d.style.transform = `translate3d(${((R.x - R.w / 2) / dpr).toFixed(1)}px, ${((R.y + R.h / 2) / dpr + 6).toFixed(1)}px, 0)`;
      d.classList.toggle('is-hover', st.hoverFmt === f);
    });
    if (toolOn > 0.01) {
      const f = st.hoverFmt >= 0 ? st.hoverFmt : 0, cell = CELL_FORMAT.indexOf(f);
      const M = U.uCellM.value[cell];
      const s = M.z / dpr, ox = M.x / dpr, oy = M.y / dpr;
      const R = fmtRects[f];
      const x0 = (R.x - R.w / 2) / dpr, y0 = (R.y - R.h / 2) / dpr, x1 = x0 + R.w / dpr, y1 = y0 + R.h / dpr;
      const inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
      let d = '', hd = '', kOff = '', kOn = '';
      MARK_STROKES.forEach((arr, si) => {
        const n = arr.length / 3;
        let open = false;
        for (let i = 0; i < n; i += 3) {
          const x = ox + arr[i * 3] * s, y = oy - arr[i * 3 + 1] * s;
          if (!inR(x, y)) { open = false; continue; }
          d += `${open ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; open = true;
        }
        // chaves: começo, terços e fim de cada traço; alças pela tangente
        [0, 0.33, 0.66, 1].forEach((u) => {
          const i = Math.round(u * (n - 1)), i0 = Math.max(0, i - 2), i1 = Math.min(n - 1, i + 2);
          const x = ox + arr[i * 3] * s, y = oy - arr[i * 3 + 1] * s;
          if (!inR(x, y)) return;
          let tx = arr[i1 * 3] - arr[i0 * 3], ty = -(arr[i1 * 3 + 1] - arr[i0 * 3 + 1]); const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
          const L = Math.max(10, s * 0.05);
          hd += `M${(x - tx * L).toFixed(1)} ${(y - ty * L).toFixed(1)}L${(x + tx * L).toFixed(1)} ${(y + ty * L).toFixed(1)}`;
          hd += `M${(x - tx * L + 2).toFixed(1)} ${(y - ty * L).toFixed(1)}a2 2 0 1 0 -4 0a2 2 0 1 0 4 0M${(x + tx * L + 2).toFixed(1)} ${(y + ty * L).toFixed(1)}a2 2 0 1 0 -4 0a2 2 0 1 0 4 0`;
          const sq = `M${(x - 3).toFixed(1)} ${(y - 3).toFixed(1)}h6v6h-6z`;
          if (si + u <= prog + 1e-3) kOn += sq; else kOff += sq;
        });
      });
      toolPath.setAttribute('d', d); toolHandles.setAttribute('d', hd); toolKeysOff.setAttribute('d', kOff); toolKeysOn.setAttribute('d', kOn);
      // área segura (90%) do formato sob o cursor
      const hk = st.hoverFmt >= 0 ? st.fmtHov[st.hoverFmt] : 0;
      safeRect.setAttribute('x', (x0 + (x1 - x0) * 0.05).toFixed(1)); safeRect.setAttribute('y', (y0 + (y1 - y0) * 0.05).toFixed(1));
      safeRect.setAttribute('width', ((x1 - x0) * 0.9).toFixed(1)); safeRect.setAttribute('height', ((y1 - y0) * 0.9).toFixed(1));
      safeRect.style.opacity = hk.toFixed(3);
    }

    /* SC04: o sistema no espaço */
    const sysK = T >= TIMELINE.sys ? 1 : 0;
    const stageOut = ease.move(seg(T, ...TIMELINE.stageOut));
    U.uSysMix.value = sysK; U.uStageOut.value = stageOut;
    if (T > TIMELINE.sys - 0.02 && stageOut < 0.999) {
      const fly = ease.move(seg(T, ...TIMELINE.fly));
      const tubeP = seg(T, ...TIMELINE.tube);
      const live = reduced ? 0 : 1;
      // câmera: do quadro 2D (casado) para o estúdio; deriva com o tempo, o cursor dá paralaxe
      cam3.position.copy(CAM0);
      const orbit = fly * (0.05 * Math.sin(life * 0.13) * live) + pointer.sx * 0.07 * fly;
      const dist = lerp(8, portrait ? 9.4 : 8.2, fly), elev = lerp(0, 0.14, fly) + pointer.sy * 0.03 * fly;
      const tgt = new THREE.Vector3(0, lerp(1.25, 1.05, fly), 0);
      cam3.position.set(Math.sin(orbit) * dist, tgt.y + Math.sin(elev) * dist, Math.cos(orbit) * dist);
      if (fly <= 0) cam3.position.copy(CAM0);
      cam3.lookAt(tgt);
      cam3.updateMatrixWorld();
      // posição casada: cada plano cobre exatamente o retângulo 2D visto da câmera inicial
      const vh = 2 * D0 * Math.tan((cam3.fov * Math.PI) / 360), k = vh / H;
      const all = planes.concat(extras);
      all.forEach((m, i) => {
        const isF = i < planes.length;
        let px0, py0, pz0, ph0, ry0;
        if (isF) { const R = fmtRects[i]; px0 = (R.x - W / 2) * k; py0 = CAM0.y + (H / 2 - R.y) * k; pz0 = CAM0.z - D0; ph0 = R.h * k; ry0 = 0; } else { const e = SYS_X[i - planes.length]; px0 = e[0] * 1.4; py0 = e[1]; pz0 = e[2] - 4; ph0 = e[3]; ry0 = e[4]; }
        const S0 = isF ? SYS[i] : SYS_X[i - planes.length];
        const ax = clamp(W / H / 1.6, 0.42, 1), ys = portrait ? 1.55 : 0.9;
        const S = [S0[0] * ax, 1.2 + (S0[1] - 1.2) * ys, S0[2], S0[3] * (portrait ? 0.8 : 1), S0[4]];
        const fi = isF ? acc(clamp((fly - i * 0.06) / 0.76, 0, 1)) : acc(seg(fly, 0.35, 0.65));
        const bob = Math.sin(life * 0.6 + i * 1.9) * 0.03 * live * fi;
        m.position.set(lerp(px0, S[0], fi), lerp(py0, S[1], fi) + bob, lerp(pz0, S[2], fi));
        const hh = lerp(ph0, S[3], fi), ar = m.userData.ar;
        m.scale.set(hh * ar, hh, 1);
        m.rotation.y = lerp(ry0, S[4], fi);
        m.visible = isF || fi > 0.001;
        m.material.uniforms.uAt.value = texOf(atlas[TILES[m.userData.tile].at]);
        setCrop(m, ar);
        if (i < 8) {
          floorU.uSP.value[i].set(m.position.x, m.position.y * 0.6, m.position.z + 0.3);
          const a = tileAvg[m.userData.tile];
          floorU.uSC.value[i].set(a.x, a.y, a.z).multiplyScalar(m.visible ? fi * 1.4 : 0);
        }
      });
      floorU.uA.value = fly;
      // o símbolo: o gesto se desenha em tubo, traço por traço
      const prog3 = tubeP * 5;
      tubes.forEach((m, s) => {
        const p = clamp(prog3 - s, 0, 1), g = m.geometry, segs = g.userData.segs;
        const ns = Math.floor(acc(p) * segs);
        g.setDrawRange(0, ns * g.userData.per);
        m.visible = ns > 0;
        const arr = MARK_STROKES[s], n = arr.length / 3, i = Math.min(n - 1, ns);
        caps[s].visible = ns > 0;
        caps[s].position.set(arr[i * 3] * symS, arr[i * 3 + 1] * symS, 0);
        caps[s].scale.setScalar(arr[i * 3 + 2] * symS * 0.92 * tubeTaper(i, n));
      });
      sym.rotation.y = Math.sin(life * 0.25) * 0.08 * live + pointer.sx * 0.12;
      renderer.setRenderTarget(salaRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sala, cam3);
      renderer.setRenderTarget(null);
    }

    /* passagem para Trabalhos: os cartões assumem por dissolução quando chegam */
    const pr = pinEl.getBoundingClientRect();
    const lift = pr.top + pr.height - innerHeight;
    const handM = 1 - clamp(lift / (innerHeight * 0.16), 0, 1);
    const handH = handM * handM;
    if (lift < innerHeight * 1.3 && secEl) {
      const m = handM.toFixed(3), h = handH.toFixed(3);
      if (m !== st.hm) { st.hm = m; secEl.style.setProperty('--hand-m', m); }
      if (h !== st.hh) { st.hh = h; secEl.style.setProperty('--hand-h', h); }
    } else if (st.hm !== undefined && secEl) {
      st.hm = st.hh = undefined; secEl.style.removeProperty('--hand-m'); secEl.style.removeProperty('--hand-h');
    }

    /* tela de filme (células, pistas) também no tema claro: a interface passa para tinta clara */
    const dark = openK > 0.5 && fmtK < 0.5 && stageOut < 0.5;
    if (dark !== st.dark) { st.dark = dark; stageEl.classList.toggle('is-dark', dark); }

    let shot = 0;
    HERO_SHOTS.forEach((h, i) => { if (T >= h.start) shot = i; });
    sound?.update?.(T, 0);
    if (Math.floor(beats) !== st.lastBeat) { st.lastBeat = Math.floor(beats); if (laneK > 0.5 && fmtK < 0.5 && st.lastBeat % 4 === 3) sound?.tick?.(); }
    onTick?.({ T, shot, time: life });
  };
  measure();

  return {
    setTemp(t) { if (TEMPS[t]) st.temp = t; },
    setPaused() { syncVideos(); },
    ink() { st.inkAt = st.clock ?? 0; },
    beat() {},
  };

}
