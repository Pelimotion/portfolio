/**
 * Filme do hero v2 — "O traço".  (?hero=v2 até a aprovação; v1 segue em hero-studio.js)
 * Um único fio atravessa o filme: o traço tubular do pattern da marca.
 *
 *   SC 01  A digital     plano zenital do piso: o pattern da marca vivo (rasteja; a cada 4 tempos uma onda),
 *                        com uma clareira atrás do título; o cursor abre caminho, o toque solta a onda
 *   SC 02  Posição       os traços recolhem em onda; sobra um, que fica vermelho e vira a marcação de cena;
 *                        a câmera inclina do zenital para a grua (Acento) e revela que aquilo era o piso do estúdio
 *   SC 03  Ideia         a ponta vermelha segue da marcação e risca o contorno do símbolo (traço contínuo)
 *   SC 04  Ritmo         o desenho ganha corpo, se levanta e marca o compasso (metrônomo)
 *   SC 05  Presença      os formatos reais (capas e prévias dos trabalhos) ocupam o estúdio
 *   SC 06  Aplicações    no tempo forte, cada tela vira um uso diferente do mesmo sistema, gerado ao vivo:
 *                        ident, social, motion kit, interface, palco LED — todos no mesmo compasso
 *   Saída                as telas sobem uma a uma (Acento, 50% de sobreposição) e o estúdio escurece até a cor da página
 *
 * Todos os tempos vivem em TIMELINE (fonte única: hero-film.js lê daqui).
 */
import { ease, seg, clamp, lerp } from '../motion.js';
import { sampleOutline } from './targets.js';
import { MARK, MARK_D } from '../mark.js';
import { S, H, K, RED, ribbon, reveal, markGeometry, buildStudio, floorBlob } from './studio.js';
import { createPatternFloor, pointAt } from './pattern-floor.js';
import { createApps } from './apps.js';
import { yieldToMain } from './engine.js';

/** fonte única dos tempos do filme (T = agulha da rolagem, 0..1) */
export const TIMELINE = {
  opening: [0, 0.10],
  recall: [0.095, 0.075],      // [início, duração] — os traços recolhem em onda
  morph: [0.15, 0.06],         // o último traço vira a marcação
  tilt: [0.10, 0.10],          // zenital → grua
  cross: [0.205, 0.02],
  draw: [0.228, 0.13],         // a ponta risca o contorno
  lineOut: [0.42, 0.06],
  sweep: [0.375, 0.055],
  grow: [0.38, 0.06],
  stand: [0.44, 0.08],
  rhythm: [0.51, 0.04],
  pres: [0.60, 0.06],          // a marca abre espaço
  screens: [0.62, 0.12],       // as telas entram
  apps: 0.78,                  // o corte para as aplicações
  exit: [0.92, 0.08],          // saída em cascata
  dark: [0.955, 0.045],
  uiOut: 0.95,                 // legendas e barra saem
};
export const HERO_SHOTS = [
  { id: 'digital', start: 0, end: 0.10 },
  { id: 'posicao', start: 0.10, end: 0.22 },
  { id: 'ideia', start: 0.22, end: 0.38 },
  { id: 'ritmo', start: 0.38, end: 0.60 },
  { id: 'presenca', start: 0.60, end: 0.78 },
  { id: 'aplicacoes', start: 0.78, end: 1.0 },
];
export const SHOT_NAMES = [
  { pt: 'A digital', en: 'The print' }, { pt: 'Posição', en: 'Position' }, { pt: 'Ideia', en: 'Idea' },
  { pt: 'Ritmo', en: 'Rhythm' }, { pt: 'Presença', en: 'Presence' }, { pt: 'Aplicações', en: 'Applications' },
];
export const FILM_SECONDS = 56;
export const FINALE = TIMELINE.apps;
export const UI_OUT = TIMELINE.uiOut;

export const TEMPS = {
  precisa: { period: 1.0, amp: 0.26 },
  fluida: { period: 1.9, amp: 0.3 },
  energica: { period: 0.5, amp: 0.18 },
};

/** enquadramento zenital (o SVG da primeira pintura usa a mesma conta) */
export const ZENITH = { fov: 22, vhLandscape: 5, vhPortrait: 7, pattern: 13 };
const zenH = (vh) => vh / (2 * Math.tan((ZENITH.fov * Math.PI) / 360));

const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
const SCREENS = [
  { id: 'tv', w: 3.2, h: 1.8, href: '/portfolio/suzano', file: 'Suzano/SUZANO_LETRAS_QUE_TRANSFORMAM_ALTA2', t: 56.5, d: [0.9, -2.6, -0.04], m: [-0.35, -2.7, 0.06] },
  { id: 'stories', w: 1.12, h: 2.0, href: '/portfolio/funky-room', file: 'Funky%20Room/FUNKY%20ROOM%203%20-%20OVERVIEW', t: 16.4, d: [4.0, -1.5, -0.3], m: [1.65, -1.6, -0.35] },
  { id: 'feed', w: 1.3, h: 1.3, href: '/portfolio/isla-playa', file: 'lsla/MANIFESTO/ISLA%20-%20AFTERMOVIE%20FINAL', t: 38.6, d: [-1.75, -1.0, 0.3], m: [-2.0, -1.0, 0.32] },
  { id: 'ui', w: 0.74, h: 0.74, href: '/bora', file: null, d: [5.35, -0.3, -0.5], m: [1.05, 0.35, -0.4] },
  { id: 'led', w: 8.4, h: 3.15, href: '/portfolio/bmw', file: 'BMW/BMW_MY%20APP', t: 101.0, d: [1.5, -6.4, 0], m: [0.2, -6.6, 0] },
];
/** ordem de saída = ordem da grade de Trabalhos (16:9 primeiro), para as telas "virarem" os cartões */
const EXIT_ORDER = ['tv', 'led', 'feed', 'stories', 'ui'];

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

/** reescreve uma fita (gerada por ribbon) com novos pontos e largura, sem alocar */
function writeRibbon(g, pts, width, y = 0.006) {
  const a = g.attributes.position.array;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
    let tx = pts[i1 * 2] - pts[i0 * 2], tz = pts[i1 * 2 + 1] - pts[i0 * 2 + 1];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = -tz * width * 0.5, nz = tx * width * 0.5;
    const o = i * 6;
    a[o] = pts[i * 2] + nx; a[o + 1] = y; a[o + 2] = pts[i * 2 + 1] + nz;
    a[o + 3] = pts[i * 2] - nx; a[o + 4] = y; a[o + 5] = pts[i * 2 + 1] - nz;
  }
  g.attributes.position.needsUpdate = true;
  g.computeBoundingSphere();
}
/** reamostra uma polilinha [[x, z], …] em n pontos igualmente espaçados → Float32Array */
function resampleXZ(list, n) {
  const cum = [0];
  for (let i = 1; i < list.length; i++) cum.push(cum[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
  const L = cum[cum.length - 1];
  const out = new Float32Array(n * 2);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const d = (L * i) / (n - 1);
    while (j < list.length - 2 && cum[j + 1] < d) j++;
    const f = (d - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    out[i * 2] = list[j][0] + (list[j + 1][0] - list[j][0]) * f;
    out[i * 2 + 1] = list[j][1] + (list[j + 1][1] - list[j][1]) * f;
  }
  return out;
}

export async function createHeroFilm(engine, { sound, onTick, tags = {} }) {
  const { THREE, scene, camera, renderer } = engine;
  const reduced = engine.reduced;
  renderer.localClippingEnabled = true;

  const rig = buildStudio(engine);
  const { key, rim, torch, hemi } = rig;
  const pal = () => rig.pal;
  const _cyc = new THREE.Color();

  await yieldToMain();   // montagem em etapas: nenhuma tarefa longa no celular
  /* ── SC 01: o pattern no piso ── */
  const floor = createPatternFloor(engine, { size: ZENITH.pattern, color: pal().ink, red: RED });
  scene.add(floor.mesh);
  const strokes = floor.strokes;
  const win = strokes.map((st) => ({ a: 0, b: st.L, ca: 0, cb: st.L, ph: (st.id * 2.399) % (Math.PI * 2) }));
  // o traço que sobra: comprimento médio, perto do canto onde a marcação começa
  const survivor = (() => {
    let best = 0, bd = 1e9;
    strokes.forEach((st, i) => {
      if (st.L < 1.6 || st.L > 4.5) return;
      const d = Math.hypot(st.c[0] + 2.2, st.c[1] - 1.4);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  })();
  const surv = strokes[survivor];
  let dMax = 0;
  const dist = strokes.map((st) => { const d = Math.hypot(st.c[0] - surv.c[0], st.c[1] - surv.c[1]); dMax = Math.max(dMax, d); return d; });

  await yieldToMain();   // montagem em etapas: nenhuma tarefa longa no celular
  /* ── SC 02: a marcação de cena (o traço que sobra, morfado) ── */
  const tapeList = [];
  {
    const p0 = [-9.5, 3.4], p1 = [-5.2, 4.6], p2 = [-2.4, 0.2], p3 = [-0.35, 0.62];
    const bz = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
    for (let i = 0; i <= 400; i++) { const t = i / 400; tapeList.push([bz(t, p0[0], p1[0], p2[0], p3[0]), bz(t, p0[1], p1[1], p2[1], p3[1])]); }
  }
  const NM = 220;
  const tapeN = resampleXZ(tapeList, NM);
  const survN = new Float32Array(NM * 2);
  { const p = [0, 0]; for (let i = 0; i < NM; i++) { pointAt(surv, (surv.L * i) / (NM - 1), p); survN[i * 2] = p[0]; survN[i * 2 + 1] = p[1]; } }
  // começa pela ponta mais próxima do início da fita (a morfose não cruza o traço sobre si mesmo)
  if (Math.hypot(survN[0] - tapeN[0], survN[1] - tapeN[1]) > Math.hypot(survN[NM * 2 - 2] - tapeN[0], survN[NM * 2 - 1] - tapeN[1])) {
    for (let i = 0; i < NM / 2; i++) for (let c = 0; c < 2; c++) { const t = survN[i * 2 + c]; survN[i * 2 + c] = survN[(NM - 1 - i) * 2 + c]; survN[(NM - 1 - i) * 2 + c] = t; }
  }
  const morphPts = new Float32Array(NM * 2);
  const threadGeo = ribbon(THREE, Array.from({ length: NM }, (_, i) => [survN[i * 2], survN[i * 2 + 1]]), floor.width);
  const tapeMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.75, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const thread = new THREE.Mesh(threadGeo, tapeMat);
  thread.receiveShadow = true;
  thread.visible = false;
  const capGeo = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
  const capA = new THREE.Mesh(capGeo, tapeMat), capB = new THREE.Mesh(capGeo, tapeMat);
  capA.position.y = capB.position.y = 0.006;
  const crossGeoA = ribbon(THREE, [[-0.28, 0.62], [0.28, 0.62]], 0.05, 0.007);
  const crossGeoB = ribbon(THREE, [[0, 0.34], [0, 0.9]], 0.05, 0.007);
  const crossA = new THREE.Mesh(crossGeoA, tapeMat);
  const crossB = new THREE.Mesh(crossGeoB, tapeMat);
  scene.add(thread, capA, capB, crossA, crossB);

  /* ── SC 03: a ponta segue da marcação e risca o contorno (um traço contínuo) ── */
  const outline = sampleOutline(1800);
  const outPts = [];
  for (let i = 0; i < outline.length / 2; i++) outPts.push([outline[i * 2] * S, -(outline[i * 2 + 1] * S + H / 2)]);
  const linePts = [];
  {
    // ponte: sai do centro da cruz na direção do fim da fita e entra no contorno pela tangente dele
    const a = [-0.35, 0.62], b = outPts[0];
    const ta = [tapeN[NM * 2 - 2] - tapeN[NM * 2 - 6], tapeN[NM * 2 - 1] - tapeN[NM * 2 - 5]];
    const la = Math.hypot(...ta); ta[0] /= la; ta[1] /= la;
    const tb = [outPts[4][0] - b[0], outPts[4][1] - b[1]];
    const lb = Math.hypot(...tb); tb[0] /= lb; tb[1] /= lb;
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.5;
    const c1 = [a[0] + ta[0] * k, a[1] + ta[1] * k], c2 = [b[0] - tb[0] * k, b[1] - tb[1] * k];
    for (let i = 0; i < 90; i++) {
      const t = i / 90, u = 1 - t;
      linePts.push([u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]]);
    }
    linePts.push(...outPts);
  }
  const lineGeo = ribbon(THREE, linePts, 0.016, 0.006);
  const lineMat = new THREE.MeshStandardMaterial({ color: pal().ink, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const line = new THREE.Mesh(lineGeo, lineMat);
  line.receiveShadow = true;
  const nibMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.45 });
  const nib = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), nibMat);
  nib.castShadow = true;
  scene.add(line, nib);

  await yieldToMain();   // montagem em etapas: nenhuma tarefa longa no celular
  /* ── SC 04: o corpo ── */
  const geo = markGeometry(THREE);
  const sweep = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: pal().body, roughness: 0.46, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.5, sheen: 0.2, sheenRoughness: 0.8,
    clippingPlanes: [sweep], clipShadows: true,
  });
  const body = new THREE.Mesh(geo, bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  const pivot = new THREE.Group(); pivot.add(body);
  const markGroup = new THREE.Group(); markGroup.add(pivot);
  const markAO = floorBlob(THREE, { opacity: 0 });
  markGroup.add(markAO);
  scene.add(markGroup);

  await yieldToMain();   // montagem em etapas: nenhuma tarefa longa no celular
  /* ── SC 05–06: as telas (trabalhos reais → aplicações ao vivo) ── */
  const apps = createApps(THREE, { tier: engine.tier });
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const screens = SCREENS.map((cfg) => {
    const g = new THREE.Group();
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.55, metalness: 0.2 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.07, cfg.h + 0.07, 0.07), slabMat);
    slab.castShadow = true; slab.receiveShadow = true;
    const mat = new THREE.MeshBasicMaterial({ color: 0x777777, toneMapped: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), mat);
    face.position.z = 0.037;
    face.userData.screen = cfg.id;
    g.add(slab, face);
    g.visible = false;
    scene.add(g);
    const s = { cfg, g, slabMat, face, mat, video: null, started: false, hover: 0, on: 0, aspect: cfg.w / cfg.h, enabled: false, base: { x: 0, z: 0, yaw: 0 }, work: null };
    const app = apps.items[cfg.id];
    s.appTex = app.tex;
    if (cfg.id === 'ui') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const x = cv.getContext('2d');
      x.fillStyle = '#101010'; x.fillRect(0, 0, 256, 256);
      const k = 190 / MARK.w;
      x.setTransform(k, 0, 0, k, 33 - MARK.x * k, 128 - (MARK.y + MARK.h / 2) * k);
      x.fillStyle = '#e7e3dc'; x.fill(new Path2D(MARK_D));
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; s.work = t; mat.map = t; mat.color.setHex(0xffffff);
    } else if (cfg.file) {
      loader.load(`${CDN}${cfg.file}_cover-v1-720.jpg`, (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        cover(t, t.image.width / t.image.height, s.aspect);
        if (!s.video?.vtex) { s.work = t; if (!st.apps) { mat.map = t; mat.needsUpdate = true; } }
      }, undefined, () => {});
    }
    // a aplicação ocupa a tela inteira na proporção do canvas (cover)
    cover(app.tex, app.canvas.width / app.canvas.height, s.aspect);
    return s;
  });
  const screenFaces = screens.map((s) => s.face);
  screens.forEach((s) => {
    s.ao = floorBlob(THREE, { opacity: 0 });
    s.spill = floorBlob(THREE, { additive: true, color: 0xfff0e2, opacity: 0 });
    s.ao.visible = s.spill.visible = false;
    scene.add(s.ao, s.spill);
  });
  const tagsRoot = Object.values(tags)[0]?.parentElement || null;

  function startVideo(s) {
    if (s.started || !s.cfg.file || lowData) return;
    s.started = true;
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = `${CDN}${s.cfg.file}_preview.mp4${s.cfg.t ? `#t=${s.cfg.t}` : ''}`;
    s.video = v;
    v.addEventListener('loadeddata', () => {
      const t = new THREE.VideoTexture(v);
      t.colorSpace = THREE.SRGBColorSpace;
      cover(t, v.videoWidth / v.videoHeight, s.aspect);
      v.vtex = t;
      s.work = t;
      if (!st.apps) { s.mat.map = t; s.mat.needsUpdate = true; }
    }, { once: true });
    v.addEventListener('error', () => { s.video = null; });
    if (!reduced) v.play().catch(() => {});
  }
  const screenVideos = (play) => screens.forEach((s) => {
    if (!s.video || reduced) return;
    if (play && s.video.paused) s.video.play().catch(() => {});
    else if (!play && !s.video.paused) s.video.pause();
  });

  await yieldToMain();   // montagem em etapas: nenhuma tarefa longa no celular
  /* ── poeira no feixe ── */
  let dust = null;
  if (engine.tier >= 2 && !reduced) {
    const N = 420;
    const dp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) dp.set([(Math.random() - 0.5) * 12, Math.random() * 5, (Math.random() - 0.5) * 7], i * 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xfff1e2, size: 0.018, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    dust.userData.base = dp.slice();
    scene.add(dust);
  }

  /* ── layout e câmera ── */
  const lay = { mobile: false, markX: -3.3, markZ: 0.6, markS: 0.6, tvX: 0.9, tvZ: -2.9, dist: 1, shiftY: 0, zh: zenH(ZENITH.vhLandscape) };
  let posCurve, lookCurve, keyT = [];
  const buildCamera = () => {
    const m = lay.mobile;
    const { tvX, zh } = lay;
    const KEYS = [
      { t: 0.0, p: [0, zh + 0.9, 0.012], l: [0, 0, 0] },
      { t: 0.10, p: [0, zh, 0.01], l: [0, 0, 0] },
      { t: 0.20, p: [-2.6, 7.4, 6.8], l: [-1.6, 0, 0.6] },
      { t: 0.27, p: [0.4, 7.9, 5.4], l: [0, 0, -0.2] },
      { t: 0.33, p: [1.9, 6.1, 4.6], l: [0, 0, -0.85] },
      { t: 0.40, p: [2.6, 3.4, 5.6], l: [0, 0.15, -0.7] },
      { t: 0.47, p: [1.3, 1.8, 6.8], l: [0, 0.55, -0.3] },
      { t: 0.53, p: [0, 1.2, 7.8], l: [0, H * 0.4, 0] },
      { t: 0.60, p: [0.35, 1.05, 6.9], l: [0, H * 0.4, 0] },
      { t: 0.68, p: [0.4, 1.7, 10.6], l: [0.2, 0.95, -0.8] },
      { t: 0.76, p: m ? [tvX + 0.3, 1.5, 6.4] : [tvX + 0.7, 2.0, 11.4], l: m ? [tvX + 0.2, 1.0, -1.3] : [tvX + 0.6, 1.2, -2.2] },
      { t: 0.86, p: m ? [0.15, 2.2, 7.6] : [0.9, 2.9, 12.6], l: m ? [0.1, 0.8, -1.2] : [0.7, 0.95, -2.0] },
      { t: 0.92, p: m ? [0.05, 2.5, 8.1] : [0.7, 3.3, 13.4], l: m ? [0.05, 0.85, -1.2] : [0.55, 0.9, -2.0] },
      { t: 1.0, p: m ? [0.05, 2.52, 8.12] : [0.7, 3.32, 13.42], l: m ? [0.05, 0.86, -1.2] : [0.55, 0.91, -2.0] },
    ];
    keyT = KEYS.map((k) => k.t);
    posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal');
    lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.l)), false, 'centripetal');
  };
  const curveU = (T) => {
    let i = 0;
    while (i < keyT.length - 2 && T >= keyT[i + 1]) i++;
    let f = clamp((T - keyT[i]) / (keyT[i + 1] - keyT[i]), 0, 1);
    if (i === 1) f = ease.accent(f);              // zenital → grua: segurar, mover, segurar
    return (i + f) / (keyT.length - 1);
  };

  engine.onResize = (view) => {
    lay.mobile = view.aspect < 0.9;
    const need = S / (0.84 * 2 * Math.tan((30 * Math.PI) / 360) * view.aspect);
    lay.dist = Math.max(1, need / 7.6);
    lay.markX = lay.mobile ? -1.55 : -3.3;
    lay.markZ = lay.mobile ? 1.2 : 0.6;
    lay.markS = lay.mobile ? 0.42 : 0.6;
    lay.shiftY = lay.mobile ? -0.13 : 0;
    lay.zh = zenH(lay.mobile ? ZENITH.vhPortrait : ZENITH.vhLandscape);
    const k = lay.mobile ? 'm' : 'd';
    screens.forEach((s) => {
      const p = s.cfg[k];
      s.enabled = !!p;
      if (p) s.base = { x: p[0], z: p[1], yaw: p[2] };
    });
    lay.tvX = screens[0].base.x; lay.tvZ = screens[0].base.z;
    st.shift = NaN;
    buildCamera();
    measureTitle();
  };

  /* ── clareiras: cada bloco de texto/controle da abertura projetado no piso (zenital = escala linear);
        os traços recuam pelo próprio caminho e passam entre as linhas do título ── */
  const titleEl = document.getElementById('hf-title');
  const CLEAR_SEL = ['#hf-title .hero-eyebrow .label', '#hf-title .hero-title > span', '#hf-title .hero-lead', '#hf-title .hero-actions .btn',
    '.hf-hud .label', '.hf-rail', '.hf-ch', '.hf-ctrl', '.nav-links', '.nav-logo', '.nav-tools', '.hf-hint', '.hf-sub-item[data-v="2"] p', '.hf-sub-item[data-v="2"] .label'];
  const clear = { rects: [], world: [] };
  function measureTitle() {
    const sr = engine.stage.getBoundingClientRect();
    clear.rects = [];
    for (const sel of CLEAR_SEL) {
      document.querySelectorAll(sel).forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const title = !!e.closest('#hf-title');
        clear.rects.push({ l: (r.left - sr.left) / sr.width, r: (r.right - sr.left) / sr.width, t: (r.top - sr.top) / sr.height, b: (r.bottom - sr.top) / sr.height, title });
      });
    }
    clear.world = clear.rects.map(() => ({ x0: 0, x1: 0, z0: 0, z1: 0, title: false }));
  }
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function clearWorld() {
    if (!clear.rects.length) return false;
    clear.rects.forEach((q, i) => {
      engine.floorAt(q.l * 2 - 1, -(q.t * 2 - 1), tmpA);
      engine.floorAt(q.r * 2 - 1, -(q.b * 2 - 1), tmpB);
      const w = clear.world[i];
      w.x0 = Math.min(tmpA.x, tmpB.x); w.x1 = Math.max(tmpA.x, tmpB.x);
      w.z0 = Math.min(tmpA.z, tmpB.z); w.z1 = Math.max(tmpA.z, tmpB.z);
      w.title = q.title;
    });
    return true;
  }
  document.addEventListener('plm:lang', () => requestAnimationFrame(measureTitle));
  if (document.fonts?.ready) document.fonts.ready.then(measureTitle);

  /* ── estado ── */
  const st = { temp: 'precisa', clock: 0, beatN: 0, from: 0, to: 0, kick: 0, shot: -1, hov: null, videosOn: false, apps: false, waveT: -99, waveX: 0, waveZ: 0, shift: NaN, fov: 0 };
  const cp = new THREE.Vector3(), cl = new THREE.Vector3(), off = new THREE.Vector3(), fp = new THREE.Vector3(), tp3 = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();
  const px = {};

  rig.onTheme = (p) => {
    bodyMat.color.setHex(p.body);
    bodyMat.roughness = rig.light ? 0.38 : 0.46;
    bodyMat.clearcoat = rig.light ? 0.55 : 0.18;
    lineMat.color.setHex(p.ink);
    floor.mat.color.setHex(p.ink);
    screens.forEach((s) => s.slabMat.color.setHex(rig.light ? 0x1a1a19 : 0x0e0e0e));
  };
  rig.onTheme(pal(), rig.light);
  engine.onVisible = (v) => screenVideos(v && st.videosOn);

  const beat = () => {
    st.beatN++;
    st.from = st.to;
    st.to = st.beatN % 2 ? 1 : -1;
    st.clock = 0;
    st.kick = 1;
  };

  /* ── o pattern vivo: rastejar + onda + clareira + recolher ── */
  const WAVE_PERIOD = 4;          // tempos
  let waveClock = 0;
  function animatePattern(time, dt, T, pointer, recallP, morphP, redK) {
    const live = !reduced;
    const titleK = 1 - seg(T, 0.012, 0.05);              // a clareira some junto com o título
    const hasClear = recallP < 1 && clearWorld();
    const breathe = live ? Math.sin(time * 1.3) * 0.08 : 0;
    const m = 0.1 + breathe * 0.5;
    engine.floorAt(pointer.sx, pointer.sy, fp);
    const curR = (0.75 + 0.1 * breathe) * pointer.on * (1 - recallP);
    // onda a cada 4 tempos (a partir do centro ou do cursor), ou no clique/toque
    if (live) {
      waveClock += dt / TEMPS[st.temp].period;
      if (waveClock >= WAVE_PERIOD) { waveClock -= WAVE_PERIOD; st.waveT = time; st.waveX = pointer.on > 0.3 ? fp.x : 0; st.waveZ = pointer.on > 0.3 ? fp.z : 0; }
    }
    const speed = 7.5;                                    // m/s
    const beatS = TEMPS[st.temp].period;
    const n = strokes.length;
    const kDt = live ? 1 - Math.exp(-dt * 5) : 1;   // reduzido: sem tempo autônomo, vai direto ao alvo
    for (let i = 0; i < n; i++) {
      const sk = strokes[i], w = win[i], L = sk.L;
      // alvo pela clareira: maior trecho contínuo fora do título e do cursor
      let ta = 0, tb = L;
      if (hasClear || curR > 0.05) {
        const { pts, len } = sk;
        let bestA = 0, bestB = -1, runA = -1;
        for (let k = 0; k < len.length; k++) {
          const x = pts[k * 2], z = pts[k * 2 + 1];
          let inside = false;
          if (hasClear) {
            for (let q = 0; q < clear.world.length && !inside; q++) {
              const c = clear.world[q];
              if (c.title && titleK < 0.5) continue;      // o título saiu: a clareira dele fecha
              inside = x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m;
            }
          }
          if (!inside && curR > 0.05) inside = Math.hypot(x - fp.x, z - fp.z) < curR;
          if (!inside) { if (runA < 0) runA = len[k]; if (len[k] - runA > bestB - bestA) { bestA = runA; bestB = len[k]; } }
          else runA = -1;
        }
        if (bestB < 0) { const mid = L / 2; ta = mid; tb = mid - 1e-3; } else { ta = bestA; tb = bestB; }
      }
      w.ca += (ta - w.ca) * kDt; w.cb += (tb - w.cb) * kDt;
      let a = w.ca, b = w.cb;
      // rastejar: a janela anda pelo próprio caminho (ciclo de 8 tempos, fase por traço)
      if (live) {
        const c = 0.09 * L;
        const om = (Math.PI * 2) / (beatS * 8);
        a += c * (0.5 + 0.5 * Math.sin(time * om + w.ph));
        b -= c * (0.5 + 0.5 * Math.sin(time * om + w.ph + 2.1));
      }
      // onda: recua até 30% e volta, com Acento (segura → move → segura)
      const age = time - st.waveT - Math.hypot(sk.c[0] - st.waveX, sk.c[1] - st.waveZ) / speed;
      if (age > 0 && age < beatS * 1.6) {
        const q = age / (beatS * 1.6);
        const k = ease.accent(seg(q, 0, 0.4)) * (1 - ease.accent(seg(q, 0.5, 0.5)));
        const mid = (a + b) / 2;
        a = lerp(a, mid, k * 0.3); b = lerp(b, mid, k * 0.3);
      }
      // recolher (SC 02): de fora para dentro, em direção ao traço que sobra
      let hide = b < a;
      let red = 0;
      if (i === survivor) {
        red = redK;
        if (morphP > 0) hide = true;
      } else if (recallP > 0) {
        const delay = (1 - dist[i] / dMax) * 0.55;
        const p = ease.accent(seg(recallP, delay, 0.45));
        const mid = (a + b) / 2;
        a = lerp(a, mid, p); b = lerp(b, mid, p);
        if (p > 0.995) hide = true;
      }
      if (hide) floor.set(i, 1, 0, 0); else floor.set(i, a, b, red);
    }
    floor.commit();
  }

  engine.update = ({ time, dt, T, vel, pointer }) => {
    const tp = TEMPS[st.temp];
    const P = pal();
    const shot = shotAt(T);
    if (shot !== st.shot) { st.shot = shot; sound?.tick(); }
    renderer.shadowMap.autoUpdate = true;
    const appsOn = T >= TIMELINE.apps;
    if (appsOn !== st.apps) {
      st.apps = appsOn; beat(); st.kick = 1.6; if (appsOn) sound?.kick(1);
      screens.forEach((s) => { const m = appsOn ? s.appTex : s.work; if (m) { s.mat.map = m; s.mat.color.setScalar(1); s.mat.needsUpdate = true; } });
      tagsRoot?.classList.toggle('is-apps', appsOn);
    }

    /* ── tempos ── */
    const recallP = tl(T, 'recall');
    const morphP = ease.accent(tl(T, 'morph'));
    const tiltP = ease.accent(tl(T, 'tilt'));
    const redK = ease.move(seg(T, 0.13, 0.03));
    const crossP = ease.enter(tl(T, 'cross'));
    const drawP = ease.move(tl(T, 'draw'));
    const growP = ease.move(tl(T, 'grow'));
    const sweepP = ease.move(tl(T, 'sweep'));
    const standP = ease.accent(tl(T, 'stand'));
    const rhythm = tl(T, 'rhythm');
    const outro = tl(T, 'lineOut');
    const presP = ease.move(tl(T, 'pres'));
    const stagePres = tl(T, 'screens');
    const exitP = tl(T, 'exit');
    const darkP = ease.move(tl(T, 'dark'));

    /* ── metrônomo (tempo real) ── */
    st.clock += dt / tp.period;
    if (st.clock >= 1) { beat(); if (rhythm > 0.5) sound?.kick(st.beatN % 4 === 0 ? 0.9 : 0.5); }
    for (let i = 0; i < pointer.clicks.length; i++) {
      if (st.hov) { window.location.assign(st.hov); break; }
      if (T < 0.1) { engine.floorAt(pointer.clicks[i].x, pointer.clicks[i].y, fp); st.waveT = time; st.waveX = fp.x; st.waveZ = fp.z; }
      beat(); sound?.kick(0.8);
    }

    /* ── SC 01–02: pattern, recolher, morfose ── */
    floor.mesh.visible = recallP < 1 || morphP < 0.01;
    if (floor.mesh.visible) animatePattern(time, dt, T, pointer, recallP, morphP, redK);
    floor.mat.opacity = 1;
    // quando o título sai, o pattern baixa o contraste para a legenda ler por cima (volta ao tom cheio no traço vermelho)
    const dimK = seg(T, 0.02, 0.05) * (1 - seg(T, 0.095, 0.04)) * 0.62;
    floor.mat.color.setHex(P.ink).lerp(_cyc.setHex(P.cyc), dimK);

    thread.visible = morphP > 0 && standP < 1;
    if (thread.visible) {
      for (let i = 0; i < NM; i++) {
        const k = ease.accent(seg(morphP, (i / NM) * 0.25, 0.75));
        morphPts[i * 2] = lerp(survN[i * 2], tapeN[i * 2], k);
        morphPts[i * 2 + 1] = lerp(survN[i * 2 + 1], tapeN[i * 2 + 1], k);
      }
      const wdt = lerp(floor.width, 0.05, morphP);
      writeRibbon(threadGeo, morphPts, wdt);
      capA.scale.setScalar(wdt); capB.scale.setScalar(wdt);
      capA.position.x = morphPts[0]; capA.position.z = morphPts[1];
      capB.position.x = morphPts[NM * 2 - 2]; capB.position.z = morphPts[NM * 2 - 1];
    }
    capA.visible = capB.visible = thread.visible;
    tapeMat.opacity = 1 - standP;
    reveal(crossGeoA, crossP); reveal(crossGeoB, seg(T, TIMELINE.cross[0] + 0.006, 0.016));
    crossA.visible = crossB.visible = crossP > 0.001 && standP < 1;

    reveal(lineGeo, drawP);
    lineMat.opacity = 1 - outro;
    line.visible = drawP > 0.001 && outro < 1;
    const ni = Math.min(linePts.length - 1, Math.round(drawP * (linePts.length - 1)));
    nib.position.set(linePts[ni][0], 0.035, linePts[ni][1]);
    nib.visible = drawP > 0.002 && drawP < 0.998;

    /* ── SC 04: corpo ── */
    body.visible = growP > 0.002;
    sweep.constant = sweepP >= 1 ? 1e3 : lerp(-S / 2 - 0.3, S / 2 + 0.3, sweepP);
    body.scale.set(K, K, K * Math.max(0.01, growP));
    const settle = Math.sin(clamp((standP - 0.82) / 0.18, 0, 1) * Math.PI) * 0.03;
    pivot.rotation.x = lerp(-Math.PI / 2, 0, standP) + settle;
    {
      const x1 = Math.min(S / 2, sweep.constant), x0 = -S / 2;
      const depth = lerp(H, 0.5, standP) * 1.15;
      markAO.visible = body.visible && x1 > x0;
      markAO.position.set((x0 + x1) / 2, 0.003, -(H / 2) * (1 - standP) + 0.04 * standP);
      markAO.scale.set(Math.max(0.01, (x1 - x0) * 1.1), depth, 1);
      markAO.material.opacity = (rig.light ? 0.32 : 0.6) * growP;
    }
    const ph = clamp(st.clock, 0, 1);
    let m;
    if (st.temp === 'fluida') m = Math.sin((st.beatN + ph) * Math.PI);
    else if (st.temp === 'energica') m = lerp(st.from, st.to, ease.enter(clamp(ph / 0.16, 0, 1)));
    else m = lerp(st.from, st.to, ease.move(clamp(ph / 0.5, 0, 1)));
    const amp = tp.amp * (reduced ? 0.45 : 1) * rhythm;
    st.kick *= Math.exp(-dt * 6);
    pivot.rotation.y = m * amp + pointer.sx * 0.22 * standP;
    pivot.position.y = st.temp === 'energica' ? Math.abs(Math.sin(ph * Math.PI)) * 0.035 * rhythm * (reduced ? 0 : 1) : 0;
    markGroup.scale.setScalar(lerp(1, lay.markS, presP));
    markGroup.position.set(lerp(0, lay.markX, presP), 0, lerp(0, lay.markZ, presP));

    /* ── SC 05–06: telas ── */
    const wantVideos = T > 0.56 && T < TIMELINE.apps + 0.02;
    if (wantVideos !== st.videosOn) { st.videosOn = wantVideos; if (wantVideos) screens.forEach(startVideo); screenVideos(wantVideos); }
    const pulse = 0.8 + 0.2 * st.kick;
    v2.set(pointer.sx, pointer.sy);
    ray.setFromCamera(v2, camera);
    const hits = stagePres > 0.6 && exitP < 0.05 ? ray.intersectObjects(screenFaces, false) : [];
    const hovId = hits.length && pointer.on > 0.3 ? hits[0].object.userData.screen : null;
    st.hov = hovId && !appsOn ? SCREENS.find((c) => c.id === hovId).href : hovId && appsOn ? '/bora' : null;
    engine.stage.style.cursor = st.hov ? 'pointer' : '';
    // compasso das aplicações: o mesmo metrônomo; com movimento reduzido, a rolagem é o relógio
    let ab, aph;
    if (reduced) { const v = clamp((T - TIMELINE.apps) / (TIMELINE.exit[0] - TIMELINE.apps), 0, 1) * 8; ab = Math.floor(v * 4) % 4; aph = (v * 4) % 1; }
    else { ab = st.beatN % 4; aph = ph; }
    const appState = { beat: ab, ph: aph, bar: (ab + aph) / 4, temp: st.temp, px: pointer.sx, py: pointer.sy, L: document.documentElement.lang?.startsWith('en') ? 'en' : 'pt' };
    const drawApps = appsOn && exitP < 1 && (engine.tier >= 2 || (st.appFrame = (st.appFrame || 0) + 1) % 2 === 0);
    screens.forEach((s) => {
      const on = s.enabled ? ease.enter(seg(stagePres, SCREENS.indexOf(s.cfg) * 0.13, 0.4)) : 0;
      s.on = on;
      // saída em cascata: sobe para fora do quadro, girando de leve para a câmera
      const ei = EXIT_ORDER.indexOf(s.cfg.id);
      const ex = ease.accent(seg(exitP, ei * 0.1, 0.5));
      s.g.visible = on > 0.002 && ex < 0.999;
      s.ao.visible = s.spill.visible = s.g.visible;
      if (!s.g.visible) return;
      if (drawApps) apps.draw(s.cfg.id, appState, time);
      s.hover += ((hovId === s.cfg.id ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 10));
      s.g.position.set(s.base.x, s.cfg.h / 2 + 0.035 - (1 - on) * s.cfg.h * 0.55 + s.hover * 0.06 + ex * (s.cfg.h + 6.5), s.base.z);
      s.g.rotation.y = s.base.yaw * (1 - ex) + (reduced ? 0 : pointer.sx * 0.05) * on;
      s.g.rotation.x = -0.35 * ex;
      s.g.scale.setScalar(0.96 + 0.04 * on);
      const level = (0.82 + 0.18 * s.hover) * pulse * (0.2 + 0.8 * on) * (1 - 0.6 * darkP);
      s.mat.color.setScalar(s.mat.map ? level : 0.2 * level);
      const yaw = s.g.rotation.y, sc = s.g.scale.x;
      s.ao.position.set(s.base.x, 0.003, s.base.z);
      s.ao.rotation.z = yaw;
      s.ao.scale.set(s.cfg.w * 1.12 * sc, 0.5, 1);
      s.ao.material.opacity = (rig.light ? 0.3 : 0.55) * on * (1 - ex);
      s.spill.position.set(s.base.x + Math.sin(yaw) * 1.05, 0.004, s.base.z + Math.cos(yaw) * 1.05);
      s.spill.rotation.z = yaw;
      s.spill.scale.set(s.cfg.w * 1.6 * sc, 1.9, 1);
      s.spill.material.opacity = rig.light || !s.mat.map ? 0 : 0.085 * level * on * (1 - ex);
      if (s.video && reduced && s.video.duration && !appsOn) {
        const target = clamp((T - 0.62) / (TIMELINE.apps - 0.62), 0, 1) * s.video.duration * 0.95;
        if (Math.abs(s.video.currentTime - target) > 0.05) s.video.currentTime = target;
      }
    });

    /* ── luz ── */
    const az = -0.95 + pointer.sx * 0.95 * (0.35 + 0.65 * standP);
    const el = 0.8 + pointer.sy * 0.2;
    const Rr = 12;
    const lx = lerp(0, 1.4, presP);
    key.position.set(lx + Math.sin(az) * Math.cos(el) * Rr, Math.sin(el) * Rr, Math.cos(az) * Math.cos(el) * Rr * 0.75);
    key.target.position.set(lx, 0, -0.5);
    const graphic = 1 - tiltP;                        // abertura: luz gráfica, uniforme (piso impresso)
    key.angle = lerp(0.62, 0.4, tiltP);
    key.intensity = P.key * lerp(0.75, 1, tiltP) * (1 + st.kick * 0.06 * rhythm) * (1 - 0.85 * darkP);
    rim.intensity = P.rim * (0.3 + 0.7 * standP) * (1 - darkP);
    hemi.intensity = lerp(P.hemi, P.hemi * (rig.light ? 1.6 : 5), graphic) * (1 - 0.8 * darkP);
    torch.position.set(fp.x * 0.85, 6.5, fp.z + 2.2);
    torch.target.position.copy(fp);
    torch.intensity = pointer.on * P.torch * 0.4 * (1 - 0.6 * standP) * (1 - darkP);
    if (dust) {
      dust.material.opacity = (rig.light ? 0 : 0.55) * tiltP * (1 - darkP);
      const a = dust.geometry.attributes.position, b = dust.userData.base;
      for (let i = 0; i < a.count; i++) {
        a.array[i * 3] = b[i * 3] + Math.sin(time * 0.11 + i) * 0.25;
        a.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(time * 0.07 + i * 1.7) * 0.2;
        a.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(time * 0.09 + i * 0.6) * 0.25;
      }
      a.needsUpdate = true;
    }

    /* ── câmera ── */
    const fov = lerp(ZENITH.fov, 30, tiltP);
    if (Math.abs(fov - st.fov) > 1e-3) { st.fov = fov; camera.fov = fov; camera.updateProjectionMatrix(); }
    const shiftY = lerp(0, lay.shiftY, tiltP);
    if (shiftY !== st.shift) { st.shift = shiftY; engine.setShift(0, shiftY); }
    const u = curveU(T);
    posCurve.getPoint(u, cp);
    lookCurve.getPoint(u, cl);
    const back = lerp(1, lerp(lay.dist, lay.dist * (lay.mobile ? 1.2 : 1), presP), tiltP);
    off.subVectors(cp, cl).multiplyScalar(back);
    cp.copy(cl).add(off);
    const breathe = reduced ? 0 : 1;
    cp.x += (pointer.sx * 0.35 + Math.sin(time * 0.23) * 0.04 * breathe) * tiltP;
    cp.y += (pointer.sy * 0.18 + Math.sin(time * 0.31 + 1.2) * 0.03 * breathe) * tiltP;
    camera.position.copy(cp);
    camera.lookAt(cl);
    { const fd = cp.distanceTo(cl); scene.fog.near = Math.max(9, fd * 0.85); scene.fog.far = Math.max(24, fd * 2.2); }

    /* ── rótulos HTML das telas (trabalho → aplicação) ── */
    screens.forEach((s) => {
      const elT = tags[s.cfg.id];
      if (!elT) return;
      if (!s.enabled || s.on < 0.9 || exitP > 0.02) { elT.style.opacity = 0; return; }
      tp3.set(s.base.x - (s.cfg.w / 2) * Math.cos(s.base.yaw), s.cfg.h + 0.12, s.base.z + (s.cfg.w / 2) * Math.sin(s.base.yaw));
      engine.project(tp3, px);
      elT.style.opacity = px.visible ? 1 : 0;
      const vw = engine.stage.clientWidth, tw = elT.offsetWidth || 0;
      const tx = clamp(px.x, 8, Math.max(8, vw - tw - 8));          // rótulo nunca sai pela borda (retrato)
      elT.style.transform = `translate3d(${tx.toFixed(1)}px, ${px.y.toFixed(1)}px, 0) translateY(-100%)`;
      elT.classList.toggle('is-hover', hovId === s.cfg.id);
    });

    sound?.update(T, vel);
    onTick?.({ T, shot, time });
  };

  return {
    setTemp(t) { if (TEMPS[t]) st.temp = t; },
    beat() { beat(); },
  };
}
