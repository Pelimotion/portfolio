/**
 * Filme do hero v3 — "Sobre a imagem".  (?hero=v3 até a aprovação; v2 segue padrão)
 * O traço da marca passa por cima das peças reais do acervo e muda de função a cada cena:
 *
 *   SC 01  Traço     o pattern em traço fino (o SVG da 1ª pintura; o WebGL assume no mesmo lugar e espessura).
 *   SC 02  Leitura   o quadro de uma peça vira lente: dentro dele o pattern se comprime até virar retícula de
 *                    gravura; a espessura de cada traço é a luz da imagem; depois a peça revela em cor.
 *   SC 03  Corte     montagem no temperamento. A rolagem decide quando corta; o tempo toca o corte inteiro
 *                    (o traço cresce carregando a próxima peça). Na floresta, uma faixa infravermelha passa.
 *   SC 04  Luz       uma luz desenha o símbolo (traços de caneta) num plano escuro; onde passa, a peça aparece.
 *   SC 05  Sala      o símbolo em 3D, preto polido, entre telas que são a única luz; reflexo no piso.
 *                    Depois o estúdio vira a cor da página e os cartões de Trabalhos assumem.
 *
 * Vermelho só como fenômeno: halation em volta da luz forte e o infravermelho (Aerochrome) na floresta.
 * Tudo 2D é um passe de composição sobre as texturas dos vídeos; a Sala é renderizada numa textura e entra
 * no mesmo passe. O motor (engine.js) só desenha o quadro final.
 */
import { ease, seg, clamp, lerp, lang } from '../motion.js';
import { MARK } from '../mark.js';
import { markShape } from './targets.js';
import { MARK_STROKES } from './mark-centerline.js';
import { PATTERN_SDF } from './pattern-meta.js';
import { yieldToMain } from './engine.js';

const SDF_URL = '/assets/patterns/pattern01-sdf.webp';
const MEDIA = 'https://pelimotion-portfolio.b-cdn.net/Site/hero-v3/';

/** fonte única dos tempos (T = agulha da rolagem, 0..1) */
export const TIMELINE = {
  morph: [0.075, 0.085],       // a lente comprime o pattern dentro do quadro
  engrave: [0.13, 0.08],       // a espessura vira a luz da imagem
  develop: [0.19, 0.08],       // a peça revela em cor
  cuts: [0.3, 0.56],           // a rolagem atravessa seis cortes
  pen: [0.575, 0.125],         // a luz desenha o símbolo
  flood: [0.7, 0.035],         // a exposição inunda
  room: [0.725, 0.03],         // entra a Sala
  camera: [0.735, 0.2],        // a câmera recua
  uiOut: 0.93,
  stageOut: [0.93, 0.045],     // o estúdio vira a página
};
export const HERO_SHOTS = [
  { id: 'traco', start: 0, end: 0.07 },
  { id: 'leitura', start: 0.07, end: 0.3 },
  { id: 'corte', start: 0.3, end: 0.565 },
  { id: 'luz', start: 0.565, end: 0.725 },
  { id: 'sala', start: 0.725, end: 1 },
];
export const SHOT_NAMES = [
  { pt: 'Traço', en: 'Line' }, { pt: 'Leitura', en: 'Reading' }, { pt: 'Corte', en: 'Cut' },
  { pt: 'Luz', en: 'Light' }, { pt: 'Sala', en: 'Room' },
];
export const SNAPS = [0.285, 0.705];
export const FILM_SECONDS = 42;
export const FINALE = 2;
export const UI_OUT = TIMELINE.uiOut;
export const STAGE_OUT = TIMELINE.stageOut;

/** os trechos (scripts/media/hero-v3-clips.mjs) e o case de cada um */
const CLIPS = {
  surf: { ar: 9 / 16, client: 'Playa', work: { pt: 'Viva intensamente', en: 'Live intensely' }, href: '/portfolio/playa' },
  amc: { ar: 16 / 9, client: 'Colcci', work: { pt: 'AMC Têxtil', en: 'AMC Têxtil' }, href: '/portfolio/colcci' },
  rira: { ar: 16 / 9, client: 'Suzano', work: { pt: 'Rock in Rio', en: 'Rock in Rio' }, href: '/portfolio/suzano' },
  darts: { ar: 16 / 9, client: 'Firedogs', work: { pt: 'Rock at the Bar', en: 'Rock at the Bar' }, href: '/portfolio/firedogs' },
  canyon: { ar: 16 / 9, client: 'Wolfgarten', work: { pt: 'Teaser de marca', en: 'Brand teaser' }, href: '/portfolio/wolfgarten' },
  forest: { ar: 2, client: 'Suzano', work: { pt: 'Centro de Inovação · infravermelho', en: 'Innovation Center · infrared' }, href: '/portfolio/suzano' },
  rirb: { ar: 16 / 9, client: 'Suzano', work: { pt: 'Rock in Rio', en: 'Rock in Rio' }, href: '/portfolio/suzano' },
  fire: { ar: 16 / 9, client: 'Firedogs', work: { pt: 'Rock at the Bar', en: 'Rock at the Bar' }, href: '/portfolio/firedogs' },
};
/** 0 = peça · 1 = leitura · 2 = luz */
const SLOTS = [
  { mode: 1, clip: 'surf' }, { mode: 0, clip: 'amc' }, { mode: 0, clip: 'rira' }, { mode: 0, clip: 'darts' },
  { mode: 0, clip: 'canyon' }, { mode: 0, clip: 'forest', ir: true }, { mode: 0, clip: 'rirb' }, { mode: 2, clip: 'fire' },
];
const slotFor = (T) => {
  const [a, b] = TIMELINE.cuts;
  return T < a ? 0 : T >= b ? 7 : 1 + Math.min(5, Math.floor(((T - a) / (b - a)) * 6));
};
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outQuart = (t) => 1 - Math.pow(1 - t, 4);
const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
/** temperamento = método de montagem: Precisa corta seco numa frente reta; Fluida escorre de um ponto; Enérgica estoura de vários */
export const TEMPS = {
  precisa: { dur: 0.62, grow: 1.0, ease: inOut, origins: (W, H) => [[-0.4 * W, H * 0.5]] },
  fluida: { dur: 1.05, grow: 1.9, ease: outQuart, origins: (W, H) => [[W * (0.32 + Math.random() * 0.36), H * (0.3 + Math.random() * 0.4)]] },
  energica: { dur: 0.48, grow: 0.7, ease: outExpo, origins: (W, H) => [0, 1, 2].map(() => [W * Math.random(), H * Math.random()]) },
};

const SCREENS = [
  { clip: 'rirb', w: 6.6, h: 6.6 * 9 / 21, p: [0.3, 2.35, -5.4], ry: 0, on: 0.08 },
  { clip: 'amc', w: 3.4, h: 3.4 * 9 / 16, p: [-3.9, 0.99, -1.9], ry: 0.52, on: 0 },
  { clip: 'surf', w: 1.25, h: 1.25 * 16 / 9, p: [3.6, 1.15, -1.3], ry: -0.55, on: 0.04 },
  { clip: 'canyon', w: 1.45, h: 1.45, p: [-2.5, 0.76, 1.7], ry: 0.85, on: 0.12 },
];

const COMP_FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform float uTime, uGrainT;
uniform sampler2D uSdf; uniform vec2 uSdfSize, uPatC, uPatOff; uniform float uSdfRange, uSdfHalf, uPatScale, uLineW, uPatAlpha;
uniform vec3 uBg, uInk, uGlow, uPage, uDark; uniform float uLight, uStageOut;
uniform vec4 uClr[8];
uniform sampler2D uLeit; uniform vec4 uLeitRect; uniform float uLeitAr, uMorph, uEng, uDev;
uniform int uModeA, uModeB, uOn; uniform sampler2D uA, uB; uniform float uArA, uArB, uIrA, uIrB, uCut, uGrowExp; uniform vec2 uO0, uO1, uO2;
uniform sampler2D uExp, uFire; uniform float uFireAr, uFlood, uPenOn; uniform vec4 uSym; uniform vec2 uPen;
uniform sampler2D uSala; uniform float uSalaMix;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec2 cover(vec2 q, float va, float ta){ vec2 uv = q; if (va > ta) uv.y = (q.y - 0.5) * ta / va + 0.5; else uv.x = (q.x - 0.5) * va / ta + 0.5; return uv; }
float sdfAt(vec2 t){ return (texture(uSdf, t / uSdfSize).r * 255.0 - 128.0) * uSdfRange / 127.0; }
// distância (px) até a linha de centro do traço do pattern, na escala sc (px por texel)
float patDist(vec2 px, float sc, vec2 off){
  vec2 t = (px - uPatC) / sc + 0.5 * uSdfSize + off;
  return abs(sdfAt(t) + uSdfHalf * 1.04) * sc;
}
float wFill(float sc){ return (uSdfRange + uSdfHalf) * sc + 2.0; }
float clearing(vec2 px){
  float k = 0.0;
  for (int i = 0; i < 8; i++){
    vec4 r = uClr[i];
    if (r.z <= r.x) continue;
    float o = max(max(r.x - px.x, px.x - r.z), max(r.y - px.y, px.y - r.w));
    k = max(k, 1.0 - smoothstep(-2.0, 26.0, o));
  }
  return k;
}
// halation: a borda vermelha que a película faz em volta da luz forte
vec3 halate(vec3 c, sampler2D t, vec2 uv, float k){
  vec3 b = textureLod(t, uv, 4.5).rgb; float lb = lum(b);
  float h = max(lb - lum(c) * 0.8, 0.0) * smoothstep(0.35, 0.85, lb);
  return c + vec3(1.0, 0.22, 0.08) * h * k;
}
// infravermelho colorido (Aerochrome): a folha viva reflete infravermelho e vira vermelho
vec3 aero(vec3 c){
  float ir = clamp(c.g * 1.75 - c.r * 0.6 - c.b * 0.35 + 0.1, 0.0, 1.0);
  return vec3(ir * 1.1, c.r * 0.9, c.g * 0.55 + c.b * 0.45);
}
vec3 shot(sampler2D t, float ar, float ir, vec2 px){
  vec2 q = px / uRes, uv = cover(q, uRes.x / uRes.y, ar);
  vec3 c = halate(texture(t, uv).rgb, t, uv, 0.5);
  if (ir > 0.0){
    float s = ir * 1.75 - 0.04;
    float band = (1.0 - smoothstep(s - 0.0015, s + 0.0015, q.x)) * smoothstep(s - 0.62, s - 0.18, q.x);
    c = mix(c, aero(c), band);
    c += vec3(1.0, 0.93, 0.86) * exp(-abs(q.x - s) * uRes.x * 0.8) * 0.9 * step(ir, 0.999);
  }
  return c;
}
vec3 ground(vec2 px){
  vec2 q = px / uRes;
  float g = 1.0 - smoothstep(0.0, 0.72, length((vec2(q.x, 1.0 - q.y) - vec2(0.04, 0.02)) / vec2(0.75, 0.95)));
  return mix(uBg, uGlow, g);
}
// a lente: dentro do quadro o pattern se comprime até virar retícula; a espessura de cada traço é a luz da imagem
vec3 leitura(vec2 px){
  vec2 q = (px - uLeitRect.xy) / uLeitRect.zw;
  float hard = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
  vec2 e = min(q, 1.0 - q) * uLeitRect.zw;
  float inner = smoothstep(-90.0, 110.0, min(e.x, e.y));
  float k = uMorph * inner;
  float z = mix(1.0, 0.21, k);
  vec2 C = uLeitRect.xy + 0.5 * uLeitRect.zw;
  vec2 t = (C - uPatC) / uPatScale + (px - C) / (uPatScale * z) + 0.5 * uSdfSize + uPatOff * (1.0 + 2.0 * k);
  float D = abs(sdfAt(t) + uSdfHalf * 1.04) * uPatScale * z;
  vec2 uv = cover(clamp(q, 0.0, 1.0), uLeitRect.z / uLeitRect.w, uLeitAr);
  vec3 c = texture(uLeit, uv).rgb;
  float Lf = lum(c);
  float Lm = mix(Lf, 1.0 - Lf, uLight);           // no tema claro a gravura é tinta sobre papel
  float w = mix(uLineW, 17.5 * uPatScale * z, uEng * hard * pow(Lm, 1.35));
  float a = 1.0 - smoothstep(w - 0.85, w + 0.85, D);
  float vis = mix(uPatAlpha * (1.0 - clearing(px)), 1.0, k);
  vec3 inkImg = mix(c * 1.25 + 0.02, c * 0.8, uLight);
  vec3 lineCol = mix(uInk, inkImg, clamp(k * 0.35 + uEng * hard, 0.0, 1.0));
  vec3 col = mix(ground(px), lineCol, a * vis);
  float dev = clamp(uDev * 1.7 - (1.0 - Lf) * 0.55 - hash(floor(px / 2.0)) * 0.12, 0.0, 1.0) * hard;
  return mix(col, halate(c, uLeit, uv, 0.5), smoothstep(0.0, 1.0, dev));
}
vec3 luz(vec2 px){
  vec2 q = px / uRes, uv = cover(q, uRes.x / uRes.y, uFireAr);
  vec3 f = texture(uFire, uv).rgb;
  vec2 s = (px - uSym.xy) / uSym.z;
  vec2 eu = vec2(s.x / 1.1 + 0.5, s.y / 0.55 + 0.5);
  float inb = step(0.0, eu.x) * step(eu.x, 1.0) * step(0.0, eu.y) * step(eu.y, 1.0);
  float e = texture(uExp, eu).r * inb;
  float g1 = textureLod(uExp, eu, 3.0).r, g2 = textureLod(uExp, eu, 5.2).r;
  vec3 col = uDark + f * 0.03;
  col = mix(col, f * 1.35 + vec3(0.04, 0.025, 0.015), clamp(e * 1.4, 0.0, 1.0));
  col += vec3(1.0, 0.88, 0.72) * max(e - 0.75, 0.0) * 0.9;
  col += vec3(1.0, 0.7, 0.45) * g1 * 0.26 + vec3(1.0, 0.2, 0.07) * g2 * 0.5;
  float sg = uSym.z * 0.007, dpn = length(px - uPen);
  col += uPenOn * (vec3(1.0, 0.94, 0.86) * exp(-dpn * dpn / (2.0 * sg * sg)) * 1.3 + vec3(1.0, 0.28, 0.1) * exp(-dpn / (uSym.z * 0.035)) * 0.28);
  return mix(col, halate(f * 1.25, uFire, uv, 1.2) + vec3(0.05, 0.028, 0.014), uFlood);
}
vec3 salaCol(vec2 px){
  vec2 q = px / uRes;
  vec3 h = texture(uSala, q).rgb, bl = textureLod(uSala, q, 4.0).rgb, bw = textureLod(uSala, q, 6.5).rgb;
  vec3 c = h + bl * 0.07 + bw * 0.08;
  c += vec3(1.0, 0.2, 0.07) * max(lum(bw) - lum(h) * 0.5, 0.0) * 0.45;
  c = 1.0 - exp(-c * 1.2);
  return pow(c, vec3(1.0 / 2.2));
}
vec3 slot(int mode, sampler2D t, float ar, float ir, vec2 px){
  if (mode == 1) return leitura(px);
  if (mode == 2) return luz(px);
  return shot(t, ar, ir, px);
}
void main(){
  vec2 px = gl_FragCoord.xy;
  vec3 col = slot(uModeA, uA, uArA, uIrA, px);
  if (uCut > 0.0){
    vec3 b = slot(uModeB, uB, uArB, uIrB, px);
    float sc = uPatScale * 0.62;
    float dp = patDist(px, sc, uPatOff + vec2(311.0, 97.0));
    float r = length(px - uO0);
    if (uOn > 1) r = min(r, length(px - uO1));
    if (uOn > 2) r = min(r, length(px - uO2));
    float span = length(uRes), R = uCut * span * 1.75;
    float grow = clamp((R - r) / (0.5 * span), 0.0, 1.0);
    float w = pow(grow, uGrowExp) * wFill(sc);
    float m = 1.0 - smoothstep(w - 0.9, w + 0.9, dp);
    float rim = (1.0 - smoothstep(0.0, 1.7, abs(dp - w))) * step(1.2, w) * (1.0 - grow);
    col = mix(col, b, m) + uInk * rim * 0.8 * (1.0 - uLight * 0.5);
  }
  if (uSalaMix > 0.0) col = mix(col, salaCol(px), uSalaMix);
  vec2 q = px / uRes;
  float film = 1.0 - uStageOut;
  col *= mix(1.0, mix(0.72, 1.0, 1.0 - smoothstep(0.45, 1.25, length((q - 0.5) * vec2(uRes.x / uRes.y, 1.0)))), film);
  col += (hash(px + fract(uGrainT) * vec2(91.7, 37.3)) - 0.5) * 0.03 * film;
  gl_FragColor = vec4(mix(col, uPage, uStageOut), 1.0);
}`;

/** cor CSS → vetor linear 0..1 (sem conversão; o passe final escreve direto) */
function cssColor(THREE, str, fallback) {
  const cv = cssColor.ctx || (cssColor.ctx = document.createElement('canvas').getContext('2d'));
  cv.fillStyle = fallback; cv.fillStyle = (str || '').trim() || fallback;
  cv.fillRect(0, 0, 1, 1);
  const d = cv.getImageData(0, 0, 1, 1).data;
  return new THREE.Vector3(d[0] / 255, d[1] / 255, d[2] / 255);
}

export async function createHeroFilm(engine, { sound, onTick }) {
  const { THREE, renderer, scene, camera, tier, reduced } = engine;
  const stageEl = engine.stage;
  const high = tier >= 2;
  const conn = navigator.connection;
  const lowData = !!(conn?.saveData || /2g/.test(conn?.effectiveType || ''));

  // o motor desenha só o passe de composição (o quad escreve gl_Position direto; a câmera não importa)
  scene.background = null; scene.fog = null;

  /* ── mídia: vídeo quando dá, pôster sempre (antes de carregar, em Save-Data, ou sem permissão de tocar) ── */
  const texLoader = new THREE.TextureLoader();
  for (const [name, c] of Object.entries(CLIPS)) {
    c.name = name;
    c.ptex = texLoader.load(`${MEDIA}${name}.jpg`);
    c.ptex.colorSpace = THREE.NoColorSpace; c.ptex.generateMipmaps = true; c.ptex.minFilter = THREE.LinearMipmapLinearFilter;
    c.ready = false; c.want = false; c.video = null; c.vtex = null;
    c.avg = new THREE.Color(0.05, 0.05, 0.05);
  }
  const makeVideo = (c) => {
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = `${MEDIA}${c.name}.mp4`;
    const t = new THREE.VideoTexture(v);
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    v.addEventListener('loadeddata', () => { c.ready = true; });
    c.video = v; c.vtex = t;
  };
  const texOf = (c) => (c.ready ? c.vtex : c.ptex);
  const syncVideos = (T) => {
    if (lowData) return;
    for (const c of Object.values(CLIPS)) {
      if (c.want && !c.video) makeVideo(c);
      const v = c.video;
      if (!v) continue;
      if (engine.paused) {
        // "Pausar movimento": o vídeo não toca sozinho, anda com a rolagem (D1: o reduzido toca no lugar)
        if (!v.paused) v.pause();
        if (c.want && v.duration && !v.seeking) {
          const target = ((T * 97) % 1) * v.duration * 0.98;
          if (Math.abs(v.currentTime - target) > 0.08) v.currentTime = target;
        }
        continue;
      }
      if (c.want && v.paused) v.play().catch(() => {});
      else if (!c.want && !v.paused) v.pause();
    }
  };

  const sdfTex = await new Promise((res, rej) => texLoader.load(SDF_URL, res, undefined, rej));
  sdfTex.wrapS = sdfTex.wrapT = THREE.MirroredRepeatWrapping;
  sdfTex.colorSpace = THREE.NoColorSpace; sdfTex.generateMipmaps = false;
  sdfTex.minFilter = THREE.LinearFilter; sdfTex.magFilter = THREE.LinearFilter;
  await yieldToMain();

  /* ── o desenho de luz: exposição no espaço do símbolo (x ∈ ±0,55 · y ∈ ±0,275 da largura) ── */
  const EXP_W = high ? 1536 : 1024, EXP_H = EXP_W / 2;
  const expRT = new THREE.WebGLRenderTarget(EXP_W, EXP_H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const expScene = new THREE.Scene();
  const expCam = new THREE.OrthographicCamera(-0.55, 0.55, 0.275, -0.275, -1, 1);
  const strokeAt = (arr, f) => {
    const n = arr.length / 3, x = f * (n - 1), i = Math.min(n - 2, Math.floor(x)), u = x - i;
    return [lerp(arr[i * 3], arr[i * 3 + 3], u), lerp(arr[i * 3 + 1], arr[i * 3 + 4], u), lerp(arr[i * 3 + 2], arr[i * 3 + 5], u)];
  };
  const expMat = new THREE.ShaderMaterial({
    uniforms: { uP: { value: 0 }, uScale: { value: EXP_W / 1.1 } },
    vertexShader: /* glsl */`
      uniform float uP, uScale; attribute float aOrder, aHw, aRnd; varying float vI;
      void main(){
        float on = step(aOrder, uP);
        float head = exp(-pow((uP - aOrder) * 30.0, 2.0)) * on;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = on * aHw * 2.0 * uScale * (1.3 + aRnd * 0.25 + head * 0.9);
        vI = (0.82 + 0.3 * aRnd) * (1.0 + head * 1.8);
        if (on < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying float vI;
      void main(){ vec2 d = gl_PointCoord * 2.0 - 1.0; float r2 = dot(d, d); if (r2 > 1.0) discard;
        gl_FragColor = vec4(vec3(exp(-r2 * 3.4) * vI), 1.0); }`,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    depthTest: false, depthWrite: false, transparent: true,
  });
  {
    const P = [], O = [], HW = [], R = [];
    MARK_STROKES.forEach((arr, s) => {
      let len = 0;
      for (let i = 3; i < arr.length; i += 3) len += Math.hypot(arr[i] - arr[i - 3], arr[i + 1] - arr[i - 2]);
      const n = Math.ceil(len / (high ? 0.0011 : 0.0016));
      for (let j = 0; j < n; j++) {
        const f = j / (n - 1);
        const [x, y, hw] = strokeAt(arr, f);
        const [x2, y2] = strokeAt(arr, Math.min(1, f + 0.002));
        let nx = -(y2 - y), ny = x2 - x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const a = f * len * 60 + s * 7;   // mão: o traço de luz oscila e varia de espessura como gesto
        const wob = (Math.sin(a * 0.9) * 0.55 + Math.sin(a * 2.3 + 1.7) * 0.3 + Math.sin(a * 5.1) * 0.15) * 0.0022;
        P.push(x + nx * wob, y + ny * wob, 0);
        O.push(s + f);
        HW.push(hw * (0.78 + 0.22 * Math.sin(a * 0.37 + s) + 0.12 * Math.sin(a * 1.9)));
        R.push(0.5 + 0.5 * Math.sin(a * 0.61 + s * 3.1));
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aOrder', new THREE.Float32BufferAttribute(O, 1));
    g.setAttribute('aHw', new THREE.Float32BufferAttribute(HW, 1));
    g.setAttribute('aRnd', new THREE.Float32BufferAttribute(R, 1));
    const pts = new THREE.Points(g, expMat); pts.frustumCulled = false;
    expScene.add(pts);
  }
  let expP = -1;
  const renderExposure = (p) => {
    if (Math.abs(p - expP) < 1e-4) return;
    expP = p;
    expMat.uniforms.uP.value = p;
    renderer.setRenderTarget(expRT);
    renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.render(expScene, expCam);
  };
  await yieldToMain();

  /* ── a Sala (3D) ── */
  const sala = new THREE.Scene();
  sala.background = new THREE.Color(0.003, 0.0028, 0.0026);
  const root = new THREE.Group(); sala.add(root);
  const cam3 = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
  const cubeRT = high ? new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }) : null;
  const cubeCam = cubeRT ? new THREE.CubeCamera(0.1, 60, cubeRT) : null;
  if (cubeCam) { cubeCam.position.set(0, 0.8, 0.7); sala.add(cubeCam); }
  else sala.environment = engine.scene.environment;

  const symW = 3.2, symS = symW / MARK.w, depth = MARK.w * 0.075;
  const sg = new THREE.ExtrudeGeometry(markShape(THREE), { depth, bevelEnabled: true, bevelThickness: 5, bevelSize: 3.2, bevelSegments: high ? 4 : 2, curveSegments: high ? 12 : 7 });
  sg.translate(0, 0, -depth / 2);
  const symMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMap: cubeRT?.texture ?? null, envMapIntensity: high ? 1.1 : 0.6 });
  const sym = new THREE.Mesh(sg, symMat);
  sym.scale.setScalar(symS); sym.position.set(0, (MARK.h * symS) / 2 + 0.05, 0); root.add(sym);
  const key = new THREE.SpotLight(0xffd6ae, 46, 0, 0.5, 0.7, 2); key.position.set(2.4, 4.6, 3.4); key.target.position.set(0, 0.7, 0); root.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xb9ccff, 1.1); rim.position.set(-2, 3.2, -4); root.add(rim);
  sala.add(new THREE.HemisphereLight(0x15161b, 0x040302, 0.35));

  const scrMat = (c, sa) => {
    const ta = c.ar;
    const crop = sa > ta ? [1, ta / sa, 0, (1 - ta / sa) / 2] : [sa / ta, 1, (1 - sa / ta) / 2, 0];
    return new THREE.ShaderMaterial({
      uniforms: { uTex: { value: c.ptex }, uCrop: { value: new THREE.Vector4(...crop) }, uGain: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`uniform sampler2D uTex; uniform vec4 uCrop; uniform float uGain; varying vec2 vUv;
        void main(){ vec3 c = texture2D(uTex, vUv * uCrop.xy + uCrop.zw).rgb; gl_FragColor = vec4(pow(c, vec3(2.2)) * uGain, 1.0); }`,
    });
  };
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.45, metalness: 0.2 });
  for (const s of SCREENS) {
    const c = CLIPS[s.clip];
    s.c = c; s.mat = scrMat(c, s.w / s.h);
    const grp = new THREE.Group(); grp.position.set(...s.p); grp.rotation.y = s.ry;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), s.mat); scr.position.z = 0.021;
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.05, s.h + 0.05, 0.04), bezelMat), scr);
    root.add(grp);
    s.light = new THREE.PointLight(0xffffff, 0, 9, 2);
    s.light.position.set(s.p[0] + Math.sin(s.ry) * 0.5, s.p[1], s.p[2] + Math.cos(s.ry) * 0.5);
    root.add(s.light);
    s.n = new THREE.Vector3(Math.sin(s.ry), 0, Math.cos(s.ry));
  }
  const reflRT = high ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null;
  const salaRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: high ? 4 : 0 });
  const floorU = {
    uRefl: { value: reflRT?.texture ?? null }, uReflK: { value: reflRT ? 1 : 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: new THREE.Vector3() },
    uSP: { value: SCREENS.map((s) => new THREE.Vector3(...s.p)) }, uSN: { value: SCREENS.map((s) => s.n) },
    uSC: { value: SCREENS.map(() => new THREE.Vector3()) }, uSA: { value: SCREENS.map((s) => s.w * s.h) },
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({
    uniforms: floorU,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
      uniform sampler2D uRefl; uniform float uReflK; uniform vec2 uRes; uniform vec3 uCam; uniform vec3 uSP[4]; uniform vec3 uSN[4]; uniform vec3 uSC[4]; uniform float uSA[4];
      varying vec3 vW;
      float h2(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 suv = gl_FragCoord.xy / uRes;
        float n = vn(vW.xz * 1.3) * 0.55 + vn(vW.xz * 4.1) * 0.3 + vn(vW.xz * 13.0) * 0.15;
        float rough = 0.28 + 0.42 * n;
        vec3 V = normalize(uCam - vW); float dist = length(uCam - vW);
        float fres = 0.035 + 0.965 * pow(1.0 - clamp(V.y, 0.0, 1.0), 5.0);
        vec3 E = vec3(0.0);
        for (int i = 0; i < 4; i++){
          vec3 L = uSP[i] - vW; float d2 = dot(L, L); vec3 Ln = L * inversesqrt(d2);
          E += uSC[i] * uSA[i] * max(dot(-Ln, uSN[i]), 0.0) * max(Ln.y, 0.0) / (3.14159 * (d2 + 0.25));
        }
        float pool = exp(-dot(vW.xz - vec2(0.0, 0.35), vW.xz - vec2(0.0, 0.35)) * 0.55);
        vec3 alb = vec3(0.10, 0.095, 0.09) * (0.85 + 0.3 * n);
        vec3 col = alb * (E + vec3(1.0, 0.8, 0.6) * pool * 0.35 + 0.004);
        if (uReflK > 0.0){
          vec2 jit = (vec2(vn(vW.xz * 9.0), vn(vW.xz * 9.0 + 7.0)) - 0.5) * 0.006 * rough;
          vec3 refl = textureLod(uRefl, suv + jit, 0.6 + rough * 3.6 + clamp(dist * 0.12, 0.0, 1.6)).rgb;
          col += refl * mix(0.1, 0.75, fres) * (1.0 - rough * 0.55);
        } else {
          for (int i = 0; i < 4; i++){   // sem passe de reflexo: brilho difuso das telas no verniz
            vec3 L = uSP[i] - vW; col += uSC[i] * 0.05 * fres / (1.0 + dot(L.xz, L.xz) * 0.4);
          }
        }
        col = mix(col, vec3(0.003, 0.0028, 0.0026), smoothstep(9.0, 26.0, dist));
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  floor.rotation.x = -Math.PI / 2; sala.add(floor);
  const camPos = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.8, 2.35), new THREE.Vector3(0.7, 1.0, 5.2), new THREE.Vector3(1.2, 1.45, 8.0), new THREE.Vector3(1.35, 1.6, 9.0)]);
  const camTgt = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.78, 0), new THREE.Vector3(0, 0.9, -0.6), new THREE.Vector3(0, 1.25, -1.6), new THREE.Vector3(0, 1.3, -1.8)]);
  const avgCtx = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d', { willReadFrequently: true });
  const sampleAvg = (c) => {
    const src = c.ready ? c.video : c.ptex.image;
    if (!src || (c.ready && c.video.readyState < 2)) return;
    try {
      avgCtx.drawImage(src, 0, 0, 4, 4);
      const d = avgCtx.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const k = 1 / (16 * 255);
      c.avg.setRGB(Math.pow(r * k, 2.2), Math.pow(g * k, 2.2), Math.pow(b * k, 2.2));
    } catch (e) { /* sem leitura de pixels: mantém a cor anterior */ }
  };
  await yieldToMain();

  /* ── composição ── */
  const U = {
    uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uGrainT: { value: 0 },
    uSdf: { value: sdfTex }, uSdfSize: { value: new THREE.Vector2(PATTERN_SDF.w, PATTERN_SDF.h) }, uSdfRange: { value: PATTERN_SDF.range }, uSdfHalf: { value: PATTERN_SDF.half },
    uPatScale: { value: 1 }, uPatC: { value: new THREE.Vector2() }, uPatOff: { value: new THREE.Vector2() }, uLineW: { value: 1.6 }, uPatAlpha: { value: 1 },
    uBg: { value: new THREE.Vector3() }, uInk: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uPage: { value: new THREE.Vector3() },
    uDark: { value: new THREE.Vector3(0.036, 0.033, 0.03) }, uLight: { value: 0 }, uStageOut: { value: 0 },
    uClr: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    uLeit: { value: CLIPS.surf.ptex }, uLeitRect: { value: new THREE.Vector4() }, uLeitAr: { value: CLIPS.surf.ar },
    uMorph: { value: 0 }, uEng: { value: 0 }, uDev: { value: 0 },
    uModeA: { value: 1 }, uModeB: { value: 0 }, uA: { value: CLIPS.amc.ptex }, uB: { value: CLIPS.amc.ptex }, uArA: { value: 1 }, uArB: { value: 1 },
    uIrA: { value: 0 }, uIrB: { value: 0 }, uCut: { value: 0 }, uO0: { value: new THREE.Vector2() }, uO1: { value: new THREE.Vector2() }, uO2: { value: new THREE.Vector2() }, uOn: { value: 1 }, uGrowExp: { value: 1 },
    uExp: { value: expRT.texture }, uFire: { value: CLIPS.fire.ptex }, uFireAr: { value: CLIPS.fire.ar }, uFlood: { value: 0 }, uSym: { value: new THREE.Vector4() },
    uPen: { value: new THREE.Vector2(-999, -999) }, uPenOn: { value: 0 },
    uSala: { value: salaRT.texture }, uSalaMix: { value: 0 },
  };
  const comp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: COMP_FRAG,
  }));
  comp.frustumCulled = false;
  scene.add(comp);

  /* ── tema: abertura com as cores do SVG; o filme escuro a partir da Luz; saída na cor da página ── */
  const hf = document.getElementById('hero-pin') || document.documentElement;
  const readTheme = () => {
    const light = document.documentElement.dataset.theme === 'light';
    const cs = getComputedStyle(hf);
    U.uBg.value.copy(cssColor(THREE, cs.getPropertyValue('--pf-bg'), light ? '#b6b0aa' : '#373330'));
    U.uInk.value.copy(cssColor(THREE, cs.getPropertyValue('--pf-ink'), light ? '#42403c' : '#bcb7b2'));
    U.uGlow.value.copy(cssColor(THREE, light ? '#c3bdb7' : '#58524d', '#58524d'));
    U.uPage.value.copy(cssColor(THREE, getComputedStyle(document.body).backgroundColor, light ? '#e6e3de' : '#0b0b0b'));
    U.uLight.value = light ? 1 : 0;
  };
  readTheme();
  new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });

  /* ── layout: o pattern no mesmo lugar e escala do SVG da abertura; clareiras em volta do texto ── */
  const svg = stageEl.querySelector('.hf-lines');
  const CLEAR_SEL = ['#hf-title .hero-eyebrow .label', '#hf-title .hero-title > span', '#hf-title .hero-lead', '#hf-title .hero-actions .btn',
    '.nav-links', '.nav-logo', '.nav-tools', '.hf-bar', '.hf-hud'];
  const clr = [];
  let W = 1, H = 1, dprNow = 1;
  const mk = { x: 0, y: 0, w: 1 };
  function measure() {
    const sr = stageEl.getBoundingClientRect();
    const size = new THREE.Vector2(); renderer.getDrawingBufferSize(size);
    W = size.x; H = size.y; dprNow = W / Math.max(1, sr.width);
    U.uRes.value.set(W, H); floorU.uRes.value.set(W, H);
    const toGl = (x, y) => [(x - sr.left) * dprNow, H - (y - sr.top) * dprNow];
    const r = svg?.getBoundingClientRect();
    if (r && r.width > 10) {
      const [cx, cy] = toGl(r.left + r.width / 2, r.top + r.height / 2);
      U.uPatC.value.set(cx, cy);
      U.uPatScale.value = (r.width / 1300) * (1300 / PATTERN_SDF.w) * dprNow;
      U.uLineW.value = Math.max(0.7, 1.15 * (r.width / 1300) * dprNow);
    } else {
      U.uPatC.value.set(W / 2, H / 2);
      U.uPatScale.value = Math.max(W / PATTERN_SDF.w, H / PATTERN_SDF.h) * 1.32;
    }
    const portrait = sr.height > sr.width;
    if (portrait) U.uLeitRect.value.set(0, 0, W, H);
    else { const rh = H * 0.84, rw = (rh * 9) / 16; U.uLeitRect.value.set((W - rw) / 2, (H - rh) / 2, rw, rh); }
    mk.w = portrait ? W * 0.9 : Math.min(W * 0.6, H * 1.25); mk.x = W / 2; mk.y = H * (portrait ? 0.56 : 0.53);
    U.uSym.value.set(mk.x, mk.y, mk.w, 0);
    cam3.aspect = sr.width / Math.max(1, sr.height); cam3.fov = portrait ? 52 : 34; cam3.updateProjectionMatrix();
    salaRT.setSize(W, H); reflRT?.setSize(Math.round(W / 2), Math.round(H / 2));
    clr.length = 0;
    for (const sel of CLEAR_SEL) {
      document.querySelectorAll(sel).forEach((e) => {
        const b = e.getBoundingClientRect();
        if (b.width < 2 || b.height < 2 || clr.length >= 8) return;
        const [x0, y1] = toGl(b.left, b.top), [x1, y0] = toGl(b.right, b.bottom);
        clr.push({ v: [x0 - 6, y0 - 6, x1 + 6, y1 + 6], title: !!e.closest('#hf-title') });
      });
    }
  }
  engine.onResize = () => measure();
  if (document.fonts?.ready) document.fonts.ready.then(measure);
  document.addEventListener('plm:lang', () => requestAnimationFrame(measure));

  /* ── crédito da peça em cena (prova + caminho para o case) ── */
  const credit = document.getElementById('hf-credit');
  const creditA = credit?.querySelector('a');
  let creditKey = '';
  const setCredit = (c) => {
    const k = c ? c.name + lang() : '';
    if (k === creditKey || !credit) return;
    creditKey = k;
    credit.classList.toggle('is-on', !!c);
    if (!c) return;
    const L = lang();
    creditA.href = c.href;
    creditA.querySelector('.c').textContent = c.client;
    creditA.querySelector('.w').textContent = c.work[L];
  };

  /* ── a passagem para Trabalhos (posição real da rolagem, ida = volta) ── */
  const pinEl = document.getElementById('hero-pin');
  const secEl = document.getElementById('trabalhos');

  /* ── estado ── */
  const st = { temp: 'precisa', cur: 0, nxt: -1, cutStart: 0, cutDur: 1, cutEase: inOut, irClock: -1, Pd: 0, frame: 0, time: 0, hm: undefined, hh: undefined };
  const setSlot = (s, which) => {
    const sl = SLOTS[s], c = CLIPS[sl.clip];
    U['uMode' + which].value = sl.mode; U['u' + which].value = texOf(c); U['uAr' + which].value = c.ar;
  };

  engine.update = ({ time: life, clock: time, dt, T, vel, pointer }) => {
    st.time = time; st.frame++;
    U.uTime.value = life;
    U.uGrainT.value = reduced ? 0 : life * 7;
    U.uPatOff.value.set(life * 1.2, life * 0.45);

    /* abertura e Leitura */
    const out = ease.move(seg(T, 0.012, 0.05));
    clr.forEach((q, i) => { if (q.title && out > 0.6) U.uClr.value[i].set(0, 0, 0, 0); else U.uClr.value[i].set(...q.v); });
    for (let i = clr.length; i < 8; i++) U.uClr.value[i].set(0, 0, 0, 0);
    U.uPatAlpha.value = lerp(1, 0.42, seg(T, 0.05, 0.07));
    U.uMorph.value = ease.move(seg(T, ...TIMELINE.morph));
    U.uEng.value = ease.move(seg(T, ...TIMELINE.engrave));
    U.uDev.value = ease.move(seg(T, ...TIMELINE.develop));
    U.uLeit.value = texOf(CLIPS.surf);

    /* Corte: a rolagem decide quando; o tempo toca o corte inteiro */
    const target = slotFor(T);
    if (st.nxt < 0 && target !== st.cur) {
      st.nxt = st.cur + Math.sign(target - st.cur);
      const cfg = TEMPS[st.temp], gap = Math.abs(target - st.cur);
      st.cutDur = (cfg.dur * (reduced ? 0.7 : 1)) / (1 + 0.5 * (gap - 1)); st.cutEase = cfg.ease; st.cutStart = time;
      const o = cfg.origins(W, H);
      U.uO0.value.set(...o[0]); U.uO1.value.set(...(o[1] || o[0])); U.uO2.value.set(...(o[2] || o[0]));
      U.uOn.value = o.length; U.uGrowExp.value = cfg.grow;
      if (SLOTS[st.nxt].ir) st.irClock = time + st.cutDur * 0.7;
      if (st.nxt >= 1 && st.nxt <= 7) sound?.tick?.();
    }
    let cut = 0;
    if (st.nxt >= 0) {
      cut = st.cutEase(clamp((time - st.cutStart) / st.cutDur, 0, 1));
      if (time - st.cutStart >= st.cutDur) { st.cur = st.nxt; st.nxt = -1; cut = 0; }
    }
    setSlot(st.cur, 'A');
    if (st.nxt >= 0) setSlot(st.nxt, 'B');
    U.uCut.value = cut;
    const irP = st.irClock > 0 ? clamp((time - st.irClock) / 3.2, 0, 1) : 0;
    U.uIrA.value = SLOTS[st.cur].ir ? irP : 0;
    U.uIrB.value = st.nxt >= 0 && SLOTS[st.nxt].ir ? irP : 0;
    if (!SLOTS[st.cur].ir && !(st.nxt >= 0 && SLOTS[st.nxt].ir)) st.irClock = -1;

    /* Luz: a caneta segue a rolagem com atraso de mão */
    const P = seg(T, ...TIMELINE.pen) * 5;
    st.Pd += (P - st.Pd) * (1 - Math.exp(-dt * 4.5));
    if (T > 0.5) renderExposure(st.Pd);
    const si = Math.min(4, Math.floor(st.Pd)), lf = Math.min(1, st.Pd - si);
    const [px, py] = strokeAt(MARK_STROKES[si], lf);
    const jx = reduced ? 0 : Math.sin(life * 13.1) * 0.0012 + Math.sin(life * 7.3) * 0.0009, jy = reduced ? 0 : Math.cos(life * 11.7) * 0.0012;
    U.uPen.value.set(mk.x + (px + jx) * mk.w, mk.y + (py + jy) * mk.w);
    U.uPenOn.value = ease.move(seg(T, 0.562, 0.016)) * (1 - ease.move(seg(T, 0.692, 0.016))) * (st.Pd < 4.995 ? 1 : 0);
    U.uFlood.value = ease.move(seg(T, ...TIMELINE.flood));
    U.uFire.value = texOf(CLIPS.fire);
    const roomK = ease.move(seg(T, ...TIMELINE.room));
    const stageOut = ease.move(seg(T, ...TIMELINE.stageOut));
    U.uSalaMix.value = roomK; U.uStageOut.value = stageOut;

    /* vídeos que tocam agora (o atual, o próximo e o que vem pela rolagem) */
    const keys = new Set();
    if (T < 0.34) keys.add('surf');
    keys.add(SLOTS[st.cur].clip); if (st.nxt >= 0) keys.add(SLOTS[st.nxt].clip);
    keys.add(SLOTS[target].clip); keys.add(SLOTS[clamp(target + 1, 0, 7)].clip);
    if (T > 0.52 && T < 0.75) keys.add('fire');
    if (T > 0.68 && stageOut < 1) SCREENS.forEach((s) => keys.add(s.clip));
    for (const c of Object.values(CLIPS)) c.want = keys.has(c.name);
    if (st.frame % 8 === 0) syncVideos(T);

    /* Sala */
    if (T > 0.69 && stageOut < 0.999) {
      const s = seg(T, ...TIMELINE.camera), e = inOut(s);
      cam3.position.copy(camPos.getPoint(e)); cam3.lookAt(camTgt.getPoint(e));
      const live = 1;   // D1: o cursor é comando do usuário, continua no modo reduzido
      cam3.position.x += pointer.sx * 0.35 * live; cam3.position.y += pointer.sy * 0.12 * live;
      floorU.uCam.value.copy(cam3.position);
      SCREENS.forEach((sc, i) => {
        const on = ease.move(seg(s, sc.on, 0.07));
        const flick = on < 1 && !reduced ? 0.75 + 0.25 * Math.sin(time * 60 + i) : 1;
        const gain = 1.12 * on * flick;
        sc.mat.uniforms.uGain.value = gain;
        sc.mat.uniforms.uTex.value = texOf(sc.c);
        if ((st.frame + i) % 10 === 0) sampleAvg(sc.c);
        const col = sc.c.avg, mx = Math.max(col.r, col.g, col.b, 0.02);
        floorU.uSC.value[i].set(col.r * gain * 2.4, col.g * gain * 2.4, col.b * gain * 2.4);
        sc.light.color.copy(col).multiplyScalar(1 / mx);
        sc.light.intensity = gain * 3.2 * mx;
      });
      if (cubeCam && st.frame % 3 === 0) { sym.visible = false; floor.visible = false; cubeCam.update(renderer, sala); sym.visible = true; floor.visible = true; }
      if (reflRT) {
        root.scale.y = -1; floor.visible = false;
        renderer.setRenderTarget(reflRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sala, cam3);
        root.scale.y = 1; floor.visible = true;
      }
      renderer.setRenderTarget(salaRT); renderer.clear(); renderer.render(sala, cam3);
    }
    renderer.setRenderTarget(null);

    /* passagem para Trabalhos: os cartões assumem por dissolução quando chegam */
    const pr = pinEl.getBoundingClientRect();
    const lift = pr.top + pr.height - innerHeight;
    const L0 = innerHeight * 0.16;
    const handM = 1 - clamp(lift / L0, 0, 1);
    const handH = handM * handM;
    if (lift < innerHeight * 1.3 && secEl) {
      const m = handM.toFixed(3), h = handH.toFixed(3);
      if (m !== st.hm) { st.hm = m; secEl.style.setProperty('--hand-m', m); }
      if (h !== st.hh) { st.hh = h; secEl.style.setProperty('--hand-h', h); }
    } else if (st.hm !== undefined && secEl) {
      st.hm = st.hh = undefined; secEl.style.removeProperty('--hand-m'); secEl.style.removeProperty('--hand-h');
    }

    /* crédito: a peça que está na tela */
    const shownSlot = st.nxt >= 0 && cut > 0.5 ? st.nxt : st.cur;
    setCredit(T > 0.2 && T < 0.71 ? CLIPS[SLOTS[shownSlot].clip] : null);

    /* do 1º corte à Sala a tela é filme (tela cheia) ou sala escura, também no tema claro:
       a interface do palco passa para tinta clara, como legenda de cinema */
    const dark = (shownSlot >= 1 || T > 0.562) && stageOut < 0.5;
    if (dark !== st.dark) { st.dark = dark; stageEl?.classList.toggle('is-dark', dark); }

    let shot = 0;
    HERO_SHOTS.forEach((h, i) => { if (T >= h.start) shot = i; });
    sound?.update?.(T, vel);
    onTick?.({ T, shot, time });
  };
  measure();

  return {
    setTemp(t) { if (TEMPS[t]) st.temp = t; },
    ink() {},
    beat() {},
  };
}
