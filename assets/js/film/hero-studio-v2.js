/**
 * Filme do hero v2 — "O gesto".  (?hero=v2 até a aprovação; v1 segue em hero-studio.js)
 * O pattern é o conjunto de todos os gestos da marca; o símbolo é o gesto escolhido entre eles.
 * Uma ideia só, do começo ao fim; o vermelho é o gesto: só aparece desenhando (trim path), nunca piscando.
 *
 *   SC 01  Impressão   o pattern fiel ao original, em relevo, parado. Quem se mexe é a luz rasante (cursor).
 *                      Câmera zenital, teleobjetiva: a marca como superfície impressa.
 *   SC 02  Escolha     a luz se fecha; fora do círculo os traços afinam até sumir, dentro eles escorrem e se
 *                      fundem num traço só — o contorno do símbolo, com a mesma espessura e o mesmo material.
 *                      No tempo em que fecha, acende vermelho e volta. A câmera se aproxima do que foi escolhido.
 *   SC 03  Relevo      o traço ganha volume e o símbolo se ergue pela linha de base. A câmera é consequência:
 *                      acompanha a subida, desce em arco até 3/4 baixo e abre a lente (22° → 34°): o plano
 *                      gráfico vira espaço.
 *   SC 04  Compasso    o gesto tocado: um trecho vermelho percorre os traços de caneta do símbolo em sequência
 *                      (sai de um, entra no seguinte; nunca pinta o símbolo inteiro), com uma luz na ponta. Entra
 *                      desenhando assim que a cena começa e anda com o tempo e com a rolagem. O corpo responde ao
 *                      cursor com mola. O temperamento muda a velocidade, a curva e o comprimento do trecho.
 *   SC 05  Telas       a câmera recua e as peças reais sobem do piso, uma por vez, atrás do símbolo.
 *   SC 06  Corte       o estúdio vira a cor da página, o símbolo volta para dentro do piso, as três telas 16:9 se
 *                      alinham e pousam exatamente nos três primeiros cartões de Trabalhos (corte casado).
 *                      Nenhum quadro vazio: o que sobra na tela é o próprio site.
 *
 * Todos os tempos vivem em TIMELINE (fonte única: hero-film.js lê daqui).
 */
import { ease, seg, clamp, lerp } from '../motion.js';
import { MARK_DEPTH } from './targets.js';
import { MARK } from '../mark.js';
import { S, H, K, RED, markGeometry, buildStudio, floorBlob } from './studio.js';
import { createPatternField, markSdf } from './pattern-field.js';
import { createMarkTrim } from './mark-trim.js';
import { yieldToMain } from './engine.js';

/** fonte única dos tempos do filme (T = agulha da rolagem, 0..1) */
export const TIMELINE = {
  dissolve: [0.10, 0.11],      // [início, duração] — fora do círculo os traços secam
  morph: [0.13, 0.085],        // dentro, o campo vira o símbolo
  push: [0.09, 0.145],         // câmera se aproxima (zenital)
  grow: [0.232, 0.03],         // o traço ganha volume
  stand: [0.255, 0.085],       // o símbolo se ergue
  rise: [0.245, 0.11],         // a câmera acompanha a subida
  rhythm: [0.318, 0.03],       // o gesto começa a ser tocado (trim path), ainda no fim da subida
  pull: [0.565, 0.11],         // recuo que revela
  screens: [0.60, 0.15],       // as telas sobem do piso (escalonadas)
  uiOut: 0.78,                 // legendas e barra saem
  arrange: [0.79, 0.07],     // as 16:9 se alinham; o resto desce
  sink: [0.785, 0.04],         // o símbolo deita e recolhe; as verticais descem — tudo com o piso ainda opaco
  stageOut: [0.802, 0.08],    // o estúdio vira a cor da página
  front: [0.79, 0.11],        // câmera frontal, teleobjetiva (rima com a abertura)
  fly: [0.88, 0.11],           // as telas pousam onde os cartões de Trabalhos vão estar
};
export const HERO_SHOTS = [
  { id: 'impressao', start: 0, end: 0.12 },
  { id: 'escolha', start: 0.12, end: 0.235 },
  { id: 'relevo', start: 0.235, end: 0.325 },
  { id: 'compasso', start: 0.325, end: 0.58 },
  { id: 'telas', start: 0.58, end: 0.79 },
  { id: 'corte', start: 0.79, end: 1.0 },
];
export const SHOT_NAMES = [
  { pt: 'Impressão', en: 'Print' }, { pt: 'Escolha', en: 'Choice' }, { pt: 'Relevo', en: 'Relief' },
  { pt: 'Compasso', en: 'Beat' }, { pt: 'Telas', en: 'Screens' }, { pt: 'Trabalhos', en: 'Work' },
];
/** pontos de repouso da rolagem (encaixe suave por proximidade): cada cena tem um quadro que se lê parado */
export const SNAPS = [0.065, 0.222, 0.365, 0.47, 0.752];
export const FILM_SECONDS = 48;
export const FINALE = 2;                 // sem cartão de encerramento: o site assume
export const UI_OUT = TIMELINE.uiOut;
export const STAGE_OUT = TIMELINE.stageOut;

/** period = s por tempo; step = quanto do gesto o trecho anda por tempo; len = comprimento do trecho (fração do gesto) */
export const TEMPS = {
  precisa: { period: 1.0, step: 0.2, len: 0.14 },
  fluida: { period: 1.9, step: 0.32, len: 0.26 },
  energica: { period: 0.5, step: 0.11, len: 0.085 },
};
/** quanto do gesto a rolagem percorre ao longo do Compasso (rolar rápido = o traço corre junto) */
const TRIM_SCROLL = 1.6;

/** enquadramento zenital (o SVG da primeira pintura usa a mesma conta) */
export const ZENITH = { fov: 22, vhLandscape: 5, vhPortrait: 7, pattern: 13 };
const DEG = Math.PI / 180;
const zenH = (vh) => vh / (2 * Math.tan((ZENITH.fov * DEG) / 2));
/** curva suave da câmera (sem disparo): smootherstep */
/** o desenho da abertura (paths do SVG .hf-lines, unidades = cm do piso) rasterizado para o shader do piso */
function linesTexture(THREE, size, depth) {
  const svg = document.querySelector('.hf-lines');
  if (!svg) return null;
  const W = 1600, Hh = Math.round((W * depth) / size);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const x = cv.getContext('2d');
  if (!x || typeof Path2D === 'undefined') return null;
  const k = W / (size * 100);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, Hh);
  x.setTransform(k, 0, 0, k, W / 2, Hh / 2);
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  x.lineWidth = parseFloat(getComputedStyle(svg).strokeWidth) || 2.3;
  svg.querySelectorAll('path').forEach((p) => x.stroke(new Path2D(p.getAttribute('d'))));
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  return t;
}
const INK_S = 2.4;            // abertura: segundos da tinta (o desenho em SVG vem antes, enquanto carrega)
const glide = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
/** card = índice do cartão na 1ª linha de Trabalhos (as três 16:9 pousam neles) */
const SCREENS = [
  { id: 'tv', w: 3.2, h: 1.8, card: 0, href: '/portfolio/suzano', file: 'Suzano/SUZANO_LETRAS_QUE_TRANSFORMAM_ALTA2', t: 56.5, d: [-4.3, -2.1, 0.36], m: [-1.05, -2.5, 0.2] },
  { id: 'bmw', w: 3.2, h: 1.8, card: 1, href: '/portfolio/bmw', file: 'BMW/BMW_MY%20APP', t: 101.0, d: [0, -3.3, 0], m: [1.05, -3.9, -0.15] },
  { id: 'colcci', w: 3.2, h: 1.8, card: 2, href: '/portfolio/colcci', file: 'Colcci/AMC_TEXTIL_V02', t: 10.2, d: [4.3, -2.1, -0.36], m: [-0.4, -5.4, 0.1] },
  { id: 'stories', w: 1.12, h: 2.0, href: '/portfolio/funky-room', file: 'Funky%20Room/FUNKY%20ROOM%203%20-%20OVERVIEW', t: 16.4, d: [-6.7, -0.6, 0.6], m: [1.55, -0.9, -0.4] },
  { id: 'feed', w: 1.3, h: 1.3, href: '/portfolio/isla-playa', file: 'lsla/MANIFESTO/ISLA%20-%20AFTERMOVIE%20FINAL', t: 38.6, d: [6.7, -0.6, -0.6], m: [-1.6, -1.0, 0.4] },
];
/** as 16:9 em fila antes de pousar (a grade se forma no palco) */
const ROW = { d: [[-3.55, -2.2], [0, -2.2], [3.55, -2.2]], m: [[0, -1.8], [0, -3.7], [0, -5.6]] };

const conn = navigator.connection;
const lowData = !!(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));
const shotAt = (T) => {
  for (let i = HERO_SHOTS.length - 1; i >= 0; i--) if (T >= HERO_SHOTS[i].start) return i;
  return 0;
};
const tl = (T, k) => seg(T, TIMELINE[k][0], TIMELINE[k][1]);

function cover(tex, srcAspect, dstAspect) {
  if (srcAspect > dstAspect) { tex.repeat.set(dstAspect / srcAspect, 1); tex.offset.set((1 - dstAspect / srcAspect) / 2, 0); }
  else { tex.repeat.set(1, srcAspect / dstAspect); tex.offset.set(0, (1 - srcAspect / dstAspect) / 2); }
  tex.needsUpdate = true;
}

export async function createHeroFilm(engine, { sound, onTick }) {
  const { THREE, scene, camera, renderer } = engine;
  const reduced = engine.reduced;
  renderer.localClippingEnabled = true;

  const rig = buildStudio(engine);
  const { key, rim, torch, hemi, stageMat } = rig;
  const pal = () => rig.pal;
  stageMat.transparent = true;                      // o estúdio some na cor da página (SC 06)
  const _c1 = new THREE.Color(), _c2 = new THREE.Color();
  const pageBg = new THREE.Color();
  const readPageBg = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    try { pageBg.setStyle(v || '#0a0a0a', THREE.SRGBColorSpace); } catch { pageBg.setHex(pal().bg); }
  };
  readPageBg();

  /* ── layout (o símbolo no piso tem a espessura do tubo do pattern) ── */
  const lay = { mobile: false, aspect: 1.6, G: 1.25, zh: zenH(ZENITH.vhLandscape), shiftY: 0 };
  const sdf = markSdf({ width: 720, pad: 48, dilate: 5 });   // dilata o bisel do volume (5 unidades do path)
  const symRect = () => {
    const k = lay.G * K;                                    // m por unidade do path
    const symZ = (lay.G * H) / 2;                           // linha de base do símbolo (o centro fica na origem)
    const cx = MARK.x + MARK.w / 2;
    return {
      x0: (sdf.rect.x - cx) * k, x1: (sdf.rect.x + sdf.rect.w - cx) * k,
      z0: (sdf.rect.y - MARK.y - MARK.h) * k + symZ, z1: (sdf.rect.y + sdf.rect.h - MARK.y - MARK.h) * k + symZ,
      half: (19 + 5) * k, symZ,
    };
  };

  await yieldToMain();
  /* ── SC 01–02: o pattern no piso (SDF) ── */
  const sr0 = symRect();
  const field = await createPatternField(engine, { size: ZENITH.pattern, color: pal().ink, red: RED, symbol: { ...sr0, sdf } });
  scene.add(field.mesh);
  // abertura: o desenho do SVG (.hf-lines) vira uma textura no mesmo retângulo do pattern — o filme assume o
  // traço fino idêntico ao da página, e a tinta cresce a partir dele
  const lines = linesTexture(THREE, ZENITH.pattern, field.depth);
  if (lines) { field.u.uLines.value = lines; field.u.uLineK.value = 1; }
  field.mat.userData.tex = field.u.uPat.value;
  field.u.uPat.value.flipY = false;
  field.u.uPat.value.needsUpdate = true;

  await yieldToMain();
  /* ── SC 03–04: o corpo ── */
  const geo = markGeometry(THREE);
  const floorClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0005);   // abaixo do piso não existe (subir/descer)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: pal().body, roughness: 0.34, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.28, sheen: 0.35, sheenRoughness: 0.6,
    clippingPlanes: [floorClip], clipShadows: true,
  });
  const body = new THREE.Mesh(geo, bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  const pivot = new THREE.Group(); pivot.add(body);
  const markGroup = new THREE.Group(); markGroup.add(pivot);
  const markAO = floorBlob(THREE, { opacity: 0 });
  const pool3 = floorBlob(THREE, { additive: true, color: 0xffd9b8, opacity: 0 });   // foco quente rebatido (só escuro)
  scene.add(markGroup, markAO, pool3);
  const thick = (MARK_DEPTH * MARK.w + 14) * K;            // espessura do volume (m, antes da escala G)

  // o gesto tocado: trim path vermelho sobre a face + uma luz na ponta (filhos do pivô: acompanham o símbolo de pé)
  const trim = createMarkTrim(THREE, { S, H, color: RED, clip: floorClip });
  pivot.add(trim.mesh);
  const glint = new THREE.PointLight(0xff8a66, 0, 1.4, 2);
  pivot.add(glint);

  await yieldToMain();
  /* ── SC 05–06: as telas (trabalhos reais) ── */
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const screenClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0005);   // sobem do piso; no pouso, sem corte
  const screens = SCREENS.map((cfg) => {
    const g = new THREE.Group();
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.55, metalness: 0.2, clippingPlanes: [screenClip] });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.07, cfg.h + 0.07, 0.07), slabMat);
    slab.castShadow = true; slab.receiveShadow = true;
    const mat = new THREE.MeshBasicMaterial({ color: 0x222222, toneMapped: false, fog: false, clippingPlanes: [screenClip] });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), mat);
    face.position.z = 0.037;
    face.userData.screen = cfg.id;
    g.add(slab, face);
    g.visible = false;
    scene.add(g);
    const s = { cfg, g, slab, slabMat, face, mat, video: null, started: false, cover: null, hover: 0, on: 0, aspect: cfg.w / cfg.h, enabled: false, base: { x: 0, z: 0, yaw: 0 }, showing: null };
    loader.load(`${CDN}${cfg.file}_cover-v1-720.jpg`, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      cover(t, t.image.width / t.image.height, s.aspect);
      s.cover = t;
    }, undefined, () => {});
    s.ao = floorBlob(THREE, { opacity: 0 });
    s.spill = floorBlob(THREE, { additive: true, color: 0xfff0e2, opacity: 0 });
    s.ao.visible = s.spill.visible = false;
    scene.add(s.ao, s.spill);
    return s;
  });
  const screenFaces = screens.map((s) => s.face);
  // a cor de cada peça rebate no piso: média do quadro atual (4×4 px), uma tela a cada 1/4 s
  const avgCv = document.createElement('canvas'); avgCv.width = avgCv.height = 4;
  const avgCx = avgCv.getContext('2d', { willReadFrequently: true });
  const _hsl = { h: 0, s: 0, l: 0 };
  let avgNext = 0, avgI = 0;
  function sampleAvg(s) {
    const src = s.video && s.video.readyState >= 2 ? s.video : s.cover?.image;
    if (!src || s.avgOff) return;
    try {
      avgCx.drawImage(src, 0, 0, 4, 4);
      const d = avgCx.getImageData(0, 0, 4, 4).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      s.avg.setRGB(r / 4080, g / 4080, b / 4080, THREE.SRGBColorSpace).getHSL(_hsl);
      s.avg.setHSL(_hsl.h, Math.min(1, _hsl.s * 1.25), clamp(_hsl.l, 0.35, 0.6));
    } catch { s.avgOff = true; }   // sem CORS: fica no branco quente
  }
  screens.forEach((s) => { s.avg = new THREE.Color(0xfff0e2); });
  const setMap = (s, tex) => {
    if (s.showing === tex) return;
    s.showing = tex; s.mat.map = tex; s.mat.needsUpdate = true;
  };

  // a tela 16:9 usa o MESMO <video> do cartão de Trabalhos: no corte, palco e página mostram o mesmo quadro
  const cardVideo = (s) => {
    if (s.cfg.card === undefined) return null;
    const v = document.querySelectorAll('#trabalhos .work-row.r169')[0]?.querySelectorAll('.work-media video')[s.cfg.card];
    if (!v || (v.getAttribute('src') && v.crossOrigin !== 'anonymous')) return null;   // já carregou sem CORS: segue com a capa
    return v;
  };
  function startVideo(s) {
    if (s.started || !s.cfg.file || lowData) return;
    s.started = true;
    let v = cardVideo(s);
    if (v) {
      s.shared = true;
      v.dataset.film = '1';
      if (!v.getAttribute('src')) { v.crossOrigin = 'anonymous'; v.preload = 'auto'; if (v.dataset.poster) v.poster = v.dataset.poster; v.src = v.dataset.src; }
    } else {
      v = document.createElement('video');
      v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.src = `${CDN}${s.cfg.file}_preview.mp4${s.cfg.t ? `#t=${s.cfg.t}` : ''}`;
    }
    s.video = v;
    const mk = () => {
      if (v.vtex) return;
      const t = new THREE.VideoTexture(v);
      t.colorSpace = THREE.SRGBColorSpace;
      cover(t, v.videoWidth / v.videoHeight, s.aspect);
      v.vtex = t;
    };
    if (v.readyState >= 2) mk(); else v.addEventListener('loadeddata', mk, { once: true });
    v.addEventListener('error', () => { s.video = null; });
    if (!engine.paused) v.play().catch(() => {});
  }
  const screenVideos = (playOwn, playShared) => screens.forEach((s) => {
    if (!s.video) return;
    if (engine.paused) { if (!s.video.paused && !(s.shared && s.video.dataset.inView === '1')) s.video.pause(); return; }
    const play = s.shared ? playShared : playOwn;
    // o vídeo do cartão: enquanto o palco precisa dele, a página não o pausa; fora disso, a página manda
    if (s.shared) { if (play) s.video.dataset.filmHold = '1'; else delete s.video.dataset.filmHold; }
    if (play && s.video.paused) s.video.play().catch(() => {});
    else if (!play && !s.video.paused && !(s.shared && s.video.dataset.inView === '1')) s.video.pause();
  });

  /* ── poeira no feixe (só nível alto, só escuro) ── */
  let dust = null;
  if (engine.tier >= 2 && !reduced) {
    const N = 360;
    const dp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) dp.set([(Math.random() - 0.5) * 12, Math.random() * 5, (Math.random() - 0.5) * 7], i * 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xfff1e2, size: 0.016, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust.userData.base = dp.slice();
    scene.add(dust);
  }

  /* ── os cartões de Trabalhos (destino do corte casado) ── */
  const cardEls = () => [...document.querySelectorAll('#trabalhos .work-row.r169')].slice(0, 1).flatMap((r) => [...r.querySelectorAll('.work-media')]);
  let cards = [];
  const pinEl = document.getElementById('hero-pin');
  const secEl = document.getElementById('trabalhos');

  /* ── layout ── */
  const fitDist = (w, h, fovDeg) => {
    const tv = Math.tan((fovDeg * DEG) / 2);
    return Math.max(w / 2 / (tv * lay.aspect), h / 2 / tv);
  };
  engine.onResize = (view) => {
    lay.mobile = view.aspect < 0.9;
    lay.aspect = view.aspect;
    lay.G = lay.mobile ? 0.94 : 1.25;
    lay.zh = zenH(lay.mobile ? ZENITH.vhPortrait : ZENITH.vhLandscape);
    lay.shiftY = lay.mobile ? -0.1 : 0;
    const r = symRect();
    field.setSymbol(r);
    lay.symZ = r.symZ;
    const k = lay.mobile ? 'm' : 'd';
    screens.forEach((s) => { const p = s.cfg[k]; s.enabled = !!p; if (p) s.base = { x: p[0], z: p[1], yaw: p[2] }; });
    const Ws = S * lay.G, Hs = H * lay.G;
    lay.dPush = fitDist(Ws * 1.45, Hs * 2.3, ZENITH.fov);
    lay.dSym = fitDist(Ws * 1.75, Hs * 2.9, 34);
    lay.dPull = fitDist(lay.mobile ? 6.4 : 17, lay.mobile ? 7.5 : 6, 34);
    lay.dFront = fitDist(lay.mobile ? 4.2 : 11.6, lay.mobile ? 9 : 4, 28);
    cards = cardEls();
    st.shift = NaN;
    measureClear();
  };

  /* ── clareiras: os blocos de texto da abertura projetados no piso; os traços afinam até a linha de centro ── */
  const CLEAR_SEL = ['#hf-title .hero-eyebrow .label', '#hf-title .hero-title > span', '#hf-title .hero-lead', '#hf-title .hero-actions .btn',
    '.hf-hud .label', '.hf-rail', '.hf-ctrl', '.nav-links', '.nav-logo', '.nav-tools', '.hf-hint', '.hf-sub-item[data-v="2"] p', '.hf-sub-item[data-v="2"] .label'];
  const clear = { rects: [], out: [] };
  function measureClear() {
    const sr = engine.stage.getBoundingClientRect();
    const groups = new Map();
    for (const sel of CLEAR_SEL) {
      document.querySelectorAll(sel).forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        // título e legendas viram um bloco cada; o resto fica como está
        const g = e.closest('#hf-title') ? 'title' : e.closest('.hf-sub') ? 'sub' : `${sel}#${groups.size}`;
        const q = groups.get(g);
        if (q) { q.l = Math.min(q.l, r.left); q.r = Math.max(q.r, r.right); q.t = Math.min(q.t, r.top); q.b = Math.max(q.b, r.bottom); }
        else groups.set(g, { l: r.left, r: r.right, t: r.top, b: r.bottom, title: g === 'title' });
      });
    }
    clear.rects = [...groups.values()].slice(0, 16).map((q) => ({ l: (q.l - sr.left) / sr.width, r: (q.r - sr.left) / sr.width, t: (q.t - sr.top) / sr.height, b: (q.b - sr.top) / sr.height, title: q.title }));
    clear.out = clear.rects.map(() => ({ x0: 0, z0: 0, x1: 0, z1: 0, k: 0 }));
  }
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function updateClear(titleK, allK) {
    clear.rects.forEach((q, i) => {
      engine.floorAt(q.l * 2 - 1, -(q.t * 2 - 1), tmpA);
      engine.floorAt(q.r * 2 - 1, -(q.b * 2 - 1), tmpB);
      const o = clear.out[i];
      o.x0 = Math.min(tmpA.x, tmpB.x); o.x1 = Math.max(tmpA.x, tmpB.x);
      o.z0 = Math.min(tmpA.z, tmpB.z); o.z1 = Math.max(tmpA.z, tmpB.z);
      o.k = (q.title ? titleK : 1) * allK;
    });
    field.setRects(clear.out);
  }
  document.addEventListener('plm:lang', () => requestAnimationFrame(measureClear));
  if (document.fonts?.ready) document.fonts.ready.then(measureClear);

  /* ── estado ── */
  const st = { ink: 0, inkOn: false, temp: 'precisa', clock: 0, beatN: 0, trimN: 0, trimOn: false, kick: 0, shot: -1, hov: null, videosOn: false, shift: NaN, fov: 0, rotY: 0, velY: 0, rotX: 0, velX: 0, cards: false };
  const cp = new THREE.Vector3(), cl = new THREE.Vector3(), fp = new THREE.Vector3(), gp = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), v3 = new THREE.Vector3(), fwd = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();

  rig.onTheme = (p) => {
    bodyMat.color.setHex(p.body);
    bodyMat.roughness = rig.light ? 0.3 : 0.34;
    bodyMat.clearcoat = rig.light ? 0.8 : 0.6;
    field.mat.color.setHex(p.ink);
    trim.mat.emissiveIntensity = rig.light ? 0.3 : 0.06;   // no laqueado preto a cor precisa de mais luz própria
    screens.forEach((s) => s.slabMat.color.setHex(rig.light ? 0x1a1a19 : 0x0e0e0e));
    readPageBg();
  };
  rig.onTheme(pal(), rig.light);
  engine.onVisible = (v) => {
    screenVideos(v && st.videosOn, v && st.sharedOn);
    // filme fora da tela: Trabalhos volta ao estado normal (vale para saltos diretos pelo menu)
    if (!v && secEl) { st.hm = st.hh = undefined; secEl.style.removeProperty('--hand-m'); secEl.style.removeProperty('--hand-h'); }
  };

  const beat = () => { st.beatN++; st.trimN++; st.clock = 0; st.kick = 1; };

  engine.update = ({ time, dt, T, vel, pointer }) => {
    const tp = TEMPS[st.temp];
    const P = pal();
    const shot = shotAt(T);
    if (shot !== st.shot) { st.shot = shot; sound?.tick(); }

    /* ── tempos ── */
    const titleK = 1 - ease.move(seg(T, 0.012, 0.05));
    const dissP = ease.move(tl(T, 'dissolve'));
    const morphP = tl(T, 'morph');
    const pushP = glide(tl(T, 'push'));
    const growP = ease.move(tl(T, 'grow'));
    const standP = tl(T, 'stand');
    const riseP = glide(tl(T, 'rise'));
    const rhythm = tl(T, 'rhythm');
    const pullP = glide(tl(T, 'pull'));
    const stageOut = ease.move(tl(T, 'stageOut'));
    const arrangeP = ease.move(tl(T, 'arrange'));
    const frontP = glide(tl(T, 'front'));
    const flyP = ease.move(tl(T, 'fly'));

    /* ── metrônomo (tempo real) ── */
    st.clock += dt / tp.period;
    if (st.clock >= 1) { beat(); if (rhythm > 0.5 && pullP < 0.5) sound?.kick(st.beatN % 4 === 0 ? 0.9 : 0.5); }
    for (let i = 0; i < pointer.clicks.length; i++) {
      if (st.hov) { window.location.assign(st.hov); break; }
      beat(); sound?.kick(0.8);
      st.velY += (pointer.sx >= 0 ? 1 : -1) * 1.6;         // o toque empurra o corpo (mola)
    }
    st.kick *= Math.exp(-dt * 6);

    /* ── abertura: o desenho (SVG) já está no piso em traço fino; a tinta sai do lugar do símbolo e engrossa
       o traço até o pattern, o relevo sobe e a luz rasante entra. Por tempo (≈ 2,4 s); a rolagem apressa. ── */
    if (st.inkOn && st.ink < 1) st.ink = Math.min(1, st.ink + (dt / INK_S) * (T > 0.004 ? 3 : 1));
    const inkP = ease.move(st.ink);
    const inkL = ease.enter(clamp(st.ink * 1.25 - 0.1, 0, 1));          // a luz chega um pouco depois da tinta

    /* ── SC 01–02: o campo ── */
    const fieldOn = growP < 1;
    field.mesh.visible = fieldOn;
    if (fieldOn) {
      if (morphP < 1) updateClear(titleK, 1 - seg(T, 0.185, 0.03));
      else field.setRects([]);
      const u = field.u;
      // o raio fecha da borda do pattern até envolver o símbolo
      const R0 = S * lay.G * 0.62;
      u.uDiss.value = lerp(30, lerp(6.2, R0, dissP), inkP);           // no traço fino a borda não seca
      // a frente desacelera para fora (tinta no papel): rápida perto do símbolo, longa nas bordas
      // no retrato o quadro é estreito: frente mais curta e sem a arrancada (senão cruza a tela num instante)
      const inkF = lay.mobile ? ease.move(st.ink) : 1 - (1 - st.ink) * (1 - st.ink);
      u.uInkR.value = st.ink >= 1 ? 99 : lerp(-1.2, lay.mobile ? 5 : 8, inkF);
      if (st.ink >= 1 && u.uLines.value) { u.uLineK.value = 0; u.uLines.value.dispose(); u.uLines.value = null; }
      u.uInkE.value = field.thin;
      u.uRelief.value = 0.42 * lerp(0.12, 1, inkP);
      u.uDissBand.value = lerp(2.4, 0.9, dissP);
      u.uMorph.value = morphP;
      u.uMorphR.value = S * lay.G * 0.75;
      u.uSymOnly.value = seg(T, TIMELINE.morph[0] + TIMELINE.morph[1] - 0.01, 0.012);
      u.uRed.value = 0;
      u.uFade.value = 1 - seg(T, TIMELINE.grow[0] + 0.006, 0.022);
      // enquanto a legenda divide a tela com o pattern cheio, o contraste baixa (volta no fechamento)
      const dimK = seg(T, 0.02, 0.04) * (1 - seg(T, 0.17, 0.04)) * 0.42;
      field.mat.color.setHex(P.ink).lerp(_c1.setHex(P.cyc), dimK);
    }

    /* ── SC 03–04: o corpo ── */
    markGroup.scale.setScalar(lay.G);
    // a volta é a ida ao contrário: o símbolo deita pela linha de base e o relevo recolhe para o piso
    const [k0, k1] = TIMELINE.sink;
    const layP = ease.move(seg(T, k0, k1 * 0.62));
    const sinkP = ease.move(seg(T, k0 + k1 * 0.5, k1 * 0.5));
    markGroup.position.set(0, 0, lay.symZ);
    body.visible = growP > 0.002 && sinkP < 1;
    body.scale.set(K, K, K * Math.max(0.02, growP * (1 - sinkP)));
    // ergue pela linha de base: Travessia com um assentamento pequeno no fim (peso)
    const sp = ease.move(clamp(standP / 0.92, 0, 1)) * (1 - layP);
    const settle = Math.sin(clamp((standP - 0.86) / 0.14, 0, 1) * Math.PI) * 0.025;
    // mola: o corpo segue o cursor com inércia (sem loop automático)
    const tgtY = (pointer.sx * 0.32 + (reduced ? 0 : 0)) * sp * (1 - stageOut);
    const tgtX = -pointer.sy * 0.06 * sp * (1 - stageOut);
    const kS = 26, cS = 2 * 0.45 * Math.sqrt(kS);
    const ddt = Math.min(dt, 1 / 30);
    st.velY += ((tgtY - st.rotY) * kS - st.velY * cS) * ddt; st.rotY += st.velY * ddt;
    st.velX += ((tgtX - st.rotX) * kS - st.velX * cS) * ddt; st.rotX += st.velX * ddt;
    pivot.rotation.set(lerp(-Math.PI / 2, 0, sp) + settle + st.rotX, st.rotY * sp, 0);
    {
      const Ws = S * lay.G, Hs = H * lay.G;
      markAO.visible = body.visible;
      markAO.position.set(0, 0.003, lay.symZ - (Hs / 2) * (1 - sp) + 0.05 * sp);
      markAO.scale.set(Ws * 1.08, lerp(Hs, 0.55, sp) * 1.15, 1);
      markAO.material.opacity = (rig.light ? 0.32 : 0.6) * growP * (1 - sinkP) * (1 - stageOut);
    }
    // o gesto tocado: o trecho anda um passo por tempo (curva do temperamento) e também com a rolagem.
    // Entra desenhando a partir do começo do gesto assim que a cena começa (sem esperar o metrônomo);
    // na saída (recuo das Telas) a cauda alcança a ponta e o trecho some desenhando.
    {
      const r0 = TIMELINE.rhythm[0];
      if (T >= r0 && !st.trimOn) { st.trimOn = true; st.trimN = 0; st.clock = 0; st.kick = 1; }
      else if (T < r0 - 0.004 && st.trimOn) st.trimOn = false;
      const Lt = trim.total;
      let head = Math.max(0, T - r0) / (TIMELINE.pull[0] - r0) * TRIM_SCROLL * Lt;
      if (!reduced && st.trimOn) {
        const ph = clamp(st.clock, 0, 1);
        const f = st.temp === 'fluida' ? ph : st.temp === 'energica' ? ease.enter(clamp(ph / 0.3, 0, 1)) : ease.accent(clamp(ph / 0.7, 0, 1));
        head += (st.trimN + f) * tp.step * Lt;
      }
      const outK = 1 - ease.move(seg(T, TIMELINE.pull[0], TIMELINE.pull[1] * 0.45));
      const len = st.trimOn ? Math.min(head, tp.len * Lt) * outK * (1 - stageOut) : 0;
      trim.set(head, body.visible && sp > 0.4 ? len : 0);
      trim.mesh.position.z = thick * Math.max(0.02, growP * (1 - sinkP)) + 0.004;
      trim.pointAt(head, gp);
      glint.position.set(gp.x, gp.y, thick + 0.16);
      glint.distance = 1.8;
      glint.intensity = (trim.mesh.visible ? 1 : 0) * Math.min(1, len / (0.05 * Lt)) * (1 - stageOut) * (rig.light ? 1.6 : 1.2) * (0.85 + 0.3 * st.kick) * sp;
      glint.visible = glint.intensity > 0.01;
    }

    /* ── SC 05–06: telas ── */
    const wantVideos = T > 0.55 && T < TIMELINE.fly[0];
    const wantShared = T > 0.55;   // os vídeos dos cartões seguem até o pouso (e depois a página assume)
    if (wantVideos !== st.videosOn || wantShared !== st.sharedOn) {
      st.videosOn = wantVideos; st.sharedOn = wantShared;
      if (wantShared) screens.forEach(startVideo);
      screenVideos(wantVideos, wantShared);
    }
    v2.set(pointer.sx, pointer.sy);
    ray.setFromCamera(v2, camera);
    const hits = pullP > 0.9 && arrangeP < 0.02 ? ray.intersectObjects(screenFaces, false) : [];
    const hovId = hits.length && pointer.on > 0.3 ? hits[0].object.userData.screen : null;
    st.hov = hovId ? SCREENS.find((c) => c.id === hovId).href : null;
    engine.stage.style.cursor = st.hov ? 'pointer' : '';
    // o corte, ligado à rolagem real (não à agulha com inércia): as telas esperam L0 px abaixo do lugar final;
    // quando os cartões chegam, colam neles e sobem juntos; o cartão assume por dissolução nesse trecho.
    // Tudo é função da posição: ida e volta dão o mesmo quadro, sem classe, sem salto.
    if (!cards.length && T > 0.7) cards = cardEls();
    const pr = pinEl.getBoundingClientRect();
    const lift = pr.top + pr.height - innerHeight;            // px que faltam para o fim do filme
    const L0 = innerHeight * 0.16;
    const handM = 1 - clamp(lift / L0, 0, 1);
    const handH = handM * handM;   // o título só aparece quando já anda junto com os cartões (nunca por cima das telas)
    if (lift < innerHeight * 1.3 && secEl) {   // posição real: Trabalhos pode estar entrando na tela
      const m = handM.toFixed(3), h = handH.toFixed(3);
      if (m !== st.hm) { st.hm = m; secEl.style.setProperty('--hand-m', m); }
      if (h !== st.hh) { st.hh = h; secEl.style.setProperty('--hand-h', h); }
    } else if (st.hm !== undefined && secEl) {   // longe do corte, Trabalhos ainda está fora da tela: estado normal
      st.hm = st.hh = undefined; secEl.style.removeProperty('--hand-m'); secEl.style.removeProperty('--hand-h');
    }
    const flyE = Math.max(flyP, 1 - clamp(lift / (L0 * 2.5), 0, 1));
    const sr = engine.stage.getBoundingClientRect();
    screenClip.constant = flyP > 0 ? 100 : 0.0005;
    const rowK = lay.mobile ? 'm' : 'd';
    if (time > avgNext) {
      avgNext = time + 0.25;
      const vs = screens.filter((s) => s.g.visible && s.mat.map);
      if (vs.length) sampleAvg(vs[avgI++ % vs.length]);
    }
    screens.forEach((s, idx) => {
      const [t0, dur] = TIMELINE.screens;
      const on = s.enabled ? ease.move(seg(T, t0 + idx * (dur - 0.05) / 4, 0.05)) : 0;
      const is169 = s.cfg.card !== undefined;
      const down = is169 ? 0 : ease.move(seg(T, TIMELINE.sink[0], TIMELINE.sink[1]));
      const vis = on * (1 - down);
      s.on = vis;
      const card = is169 ? cards[s.cfg.card] : null;
      const fly = card ? flyE : 0;
      s.g.visible = vis > 0.002 && !(card && handM >= 1);
      s.ao.visible = s.spill.visible = s.g.visible && stageOut < 1;
      if (!s.g.visible) return;
      // a peça: vídeo ao vivo no palco; capa (= pôster do cartão) no pouso, para o corte casar
      const tex = fly > 0 && !s.shared ? s.cover : (s.video?.vtex || s.cover);
      if (tex) setMap(s, tex);
      s.hover += ((hovId === s.cfg.id ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 10));
      // posição no palco (com a fila da SC 06)
      let bx = s.base.x, bz = s.base.z, yaw = s.base.yaw;
      if (is169) { const rp = ROW[rowK][s.cfg.card]; bx = lerp(bx, rp[0], arrangeP); bz = lerp(bz, rp[1], arrangeP); yaw = lerp(yaw, 0, arrangeP); }
      const y = s.cfg.h / 2 + 0.035 - (1 - vis) * (s.cfg.h + 0.12) + s.hover * 0.05;
      s.g.position.set(bx, y, bz);
      e1.set(0, yaw + (reduced ? 0 : pointer.sx * 0.04) * vis * (1 - arrangeP), 0);
      s.g.quaternion.setFromEuler(e1);
      s.g.scale.set(1, 1, 1);
      s.slab.scale.set(1, 1, 1);
      // pouso: a tela vai exatamente para o retângulo do cartão (mesma tela do navegador)
      if (fly > 0 && card) {
        const r = card.getBoundingClientRect();
        const nx = ((r.left + r.width / 2 - sr.left) / sr.width) * 2 - 1;
        const ny = -(((r.top - Math.max(0, lift - L0) + r.height / 2 - sr.top) / sr.height) * 2 - 1);
        camera.getWorldDirection(fwd);
        v3.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
        const D = 7;
        const t = D / Math.max(1e-3, v3.dot(fwd));
        const wpp = (2 * D * Math.tan((camera.fov * DEG) / 2)) / (sr.height * (camera.view?.enabled ? camera.view.height / camera.view.fullHeight : 1));
        cp.copy(camera.position).addScaledVector(v3, t);
        s.g.position.lerp(cp, fly);
        s.g.quaternion.slerp(camera.quaternion, fly);
        s.g.scale.set(lerp(1, (r.width * wpp) / s.cfg.w, fly), lerp(1, (r.height * wpp) / s.cfg.h, fly), 1);
        const shrink = lerp(1, s.cfg.w / (s.cfg.w + 0.07), fly);
        s.slab.scale.set(shrink, lerp(1, s.cfg.h / (s.cfg.h + 0.07), fly), 1);
      }
      // brilho: o palco tem luz de cena; no pouso, a imagem fica exatamente como o cartão (nível 1)
      const level = lerp((0.84 + 0.16 * s.hover) * (0.25 + 0.75 * vis), 1, Math.max(fly, stageOut));
      s.mat.color.setScalar(s.mat.map ? level : 0.18 * level);
      const sc = s.g.scale.x;
      s.ao.position.set(bx, 0.003, bz);
      s.ao.rotation.z = yaw;
      s.ao.scale.set(s.cfg.w * 1.12 * sc, 0.5, 1);
      s.ao.material.opacity = (rig.light ? 0.3 : 0.55) * vis * (1 - stageOut);
      s.spill.position.set(bx + Math.sin(yaw) * 1.05, 0.004, bz + Math.cos(yaw) * 1.05);
      s.spill.rotation.z = yaw;
      s.spill.scale.set(s.cfg.w * 1.6, 1.9, 1);
      s.spill.material.color.lerp(s.avg, 1 - Math.exp(-dt * 3));
      s.spill.material.opacity = !s.mat.map ? 0 : (rig.light ? 0.05 : 0.2) * vis * (1 - stageOut) * (1 - fly);
      if (s.video && engine.paused && s.video.duration && fly === 0) {   // pausado: o trecho anda com a rolagem
        const target = clamp((T - 0.6) / 0.2, 0, 1) * s.video.duration * 0.95;
        if (Math.abs(s.video.currentTime - target) > 0.05) s.video.currentTime = target;
      }
    });

    /* ── o estúdio vira a página ── */
    stageMat.opacity = 1 - stageOut;
    stageMat.depthWrite = stageOut < 0.5;
    rig.cyc.visible = stageOut < 0.999;
    _c2.setHex(P.bg).lerp(pageBg, stageOut);
    scene.background.copy(_c2); scene.fog.color.copy(_c2);

    /* ── luz ── */
    // abertura: luz rasante que segue o cursor (revela o relevo); depois, refletor de estúdio
    const az = -0.95 - 0.9 * (1 - inkL) + pointer.sx * 0.95 * (0.5 + 0.5 * riseP);   // abertura: a luz vem de lado e se assenta
    const el = lerp(0.42 + pointer.sy * 0.12, 0.8 + pointer.sy * 0.2, riseP);
    const Rr = 12;
    const lx = lerp(0, 0.8, pullP) * (1 - frontP);
    key.position.set(lx + Math.sin(az) * Math.cos(el) * Rr, Math.sin(el) * Rr, Math.cos(az) * Math.cos(el) * Rr * 0.75);
    key.target.position.set(lx, 0, -0.5);
    // claro-escuro: na Escolha a luz se fecha como uma íris sobre o que foi escolhido (o resto do piso escurece);
    // de pé, o símbolo fica num foco recortado, com o piso caindo para o escuro em volta (o branco vira o ponto mais claro).
    // O recuo das Telas reabre um pouco a luz. Chave quente (tungstênio), contraluz fria: cor sem pôr cor.
    const pool = 1 - 0.55 * pullP;
    key.angle = lerp(lerp(0.62, 0.4, dissP), lerp(lay.mobile ? 0.2 : 0.3, 0.42, pullP), riseP);
    key.penumbra = lerp(1, 0.72, Math.max(dissP, riseP) * pool);
    key.intensity = P.key * lerp(0.9, 1.08, riseP) * (1 - 0.7 * stageOut);
    key.color.setHex(0xfff3e8).lerp(_c1.setHex(0xffe1c2), (rig.light ? 0.4 : 1) * riseP * (1 - stageOut));
    rim.color.setHex(0xdfe6ff).lerp(_c1.setHex(0xcfdcff), 0.5 * riseP * (1 - stageOut));
    rim.intensity = P.rim * (0.25 + 0.75 * sp) * (1 - stageOut);
    // o piso escurece com a íris e fica escuro em volta do símbolo; um foco quente rebatido marca o lugar dele
    {
      const deep = rig.light ? 0.86 : lay.mobile ? 0.3 : 0.42;   // no retrato o piso ocupa metade da tela
      const floorK = lerp(lerp(1, rig.light ? 0.9 : 0.55, dissP), lerp(deep, rig.light ? 0.95 : 0.72, pullP), riseP);
      stageMat.color.setHex(P.cyc).multiplyScalar(lerp(floorK, 1, stageOut));
      // o que clareia o piso de lado é o reflexo do ambiente (rasante), não a cor: ele também baixa no foco
      stageMat.envMapIntensity = rig.light ? 1 : lerp(1, lerp(0.3, 0.7, pullP), riseP * (1 - stageOut));
      const Ws = S * lay.G;
      pool3.visible = !rig.light && stageOut < 1 && dissP > 0;
      pool3.position.set(0, 0.002, lay.symZ * lerp(0, 0.35, riseP));
      pool3.scale.set(Ws * lerp(1.5, 1.9, riseP), Ws * lerp(1.0, 0.95, riseP), 1);
      pool3.material.opacity = 0.07 * dissP * (1 - 0.6 * pullP) * (1 - stageOut);
    }
    const hemiOpen = P.hemi * (rig.light ? 1.5 : 3.2), hemiIris = P.hemi * (rig.light ? 1.1 : 0.7);
    hemi.intensity = lerp(lerp(hemiOpen, hemiIris, dissP), P.hemi * lerp(rig.light ? 0.9 : 0.55, 1, pullP), riseP) * (1 - 0.5 * stageOut);
    engine.floorAt(pointer.sx, pointer.sy, fp);
    torch.position.set(fp.x * 0.85, 6.5, fp.z + 2.2);
    torch.target.position.copy(fp);
    torch.intensity = pointer.on * P.torch * 0.3 * (1 - riseP) * (1 - dissP * 0.6);
    if (dust) {
      dust.material.opacity = (rig.light ? 0 : 0.45) * riseP * (1 - stageOut);
      dust.visible = dust.material.opacity > 0.01;
      if (dust.visible) {
        const a = dust.geometry.attributes.position, b = dust.userData.base;
        for (let i = 0; i < a.count; i++) {
          a.array[i * 3] = b[i * 3] + Math.sin(time * 0.11 + i) * 0.25;
          a.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(time * 0.07 + i * 1.7) * 0.2;
          a.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(time * 0.09 + i * 0.6) * 0.25;
        }
        a.needsUpdate = true;
      }
    }

    /* ── câmera: alvo, azimute, elevação, distância e lente — cada fase com o seu motivo ── */
    const Hs = H * lay.G;
    // zenital → aproxima (escolha) → acompanha a subida (relevo) → recua (telas) → frontal (corte)
    let elev = lerp(89.4, lerp(13, 15.5, pullP), riseP);
    elev = lerp(elev, lay.mobile ? 6 : 4, frontP);
    let azim = lerp(0, lerp(-21, -7, pullP), riseP);
    azim = lerp(azim, 0, frontP);
    let fov = lerp(ZENITH.fov, 34, riseP);
    fov = lerp(fov, 28, frontP);
    let dist = lerp(lay.zh + 0.9, lay.dPush, pushP);
    dist = lerp(dist, lay.dSym, riseP);
    dist = lerp(dist, lay.dPull, pullP);
    dist = lerp(dist, lay.dFront, frontP);
    // compasso: a câmera chega 4% mais perto, guiada pela rolagem (vida sem loop)
    dist *= 1 - 0.04 * seg(T, 0.33, 0.235) * (1 - pullP);
    cl.set(0, lerp(0, Hs * 0.48, riseP), lerp(0, lay.symZ * 0.6, riseP));
    cl.lerp(v3.set(0, lay.mobile ? 1.4 : 0.95, lay.mobile ? -2.4 : -1.3), pullP);
    cl.lerp(v3.set(0, lay.mobile ? 1.9 : 0.95, lay.mobile ? -3.7 : -2.2), frontP);
    const live = (1 - frontP) * riseP;
    azim += (pointer.sx * 7 + (reduced ? 0 : Math.sin(time * 0.21) * 0.6)) * live;
    elev += (pointer.sy * 2.5 + (reduced ? 0 : Math.sin(time * 0.29 + 1.2) * 0.35)) * live;
    const ce = Math.cos(elev * DEG);
    cp.set(cl.x + Math.sin(azim * DEG) * ce * dist, cl.y + Math.sin(elev * DEG) * dist, cl.z + Math.cos(azim * DEG) * ce * dist);
    camera.position.copy(cp);
    camera.lookAt(cl);
    if (Math.abs(fov - st.fov) > 1e-3) { st.fov = fov; camera.fov = fov; camera.updateProjectionMatrix(); }
    const shiftY = lay.shiftY * riseP * (1 - frontP);
    if (Math.abs(shiftY - st.shift) > 1e-5 || Number.isNaN(st.shift)) { st.shift = shiftY; engine.setShift(0, shiftY); }
    { const fd = dist; scene.fog.near = Math.max(9, fd * 0.85); scene.fog.far = Math.max(24, fd * 2.2); }

    sound?.update(T, vel);
    onTick?.({ T, shot, time });
  };

  return {
    setTemp(t) { if (TEMPS[t]) { st.temp = t; st.velY += 0.9; } },
    /** abertura: o filme assume o desenho do SVG e espalha a tinta (chamar depois que o canvas aparece) */
    ink() { st.inkOn = true; },
    beat() { beat(); },
  };
}
