/**
 * Filme do hero — "O palco".
 * Um estúdio real (ciclorama, refletor, sombras suaves). Tudo é função de T (a agulha da rolagem);
 * por baixo, o tempo real mantém o metrônomo, a poeira no feixe e a câmera respirando.
 *
 *   SC 01  Abertura   palco vazio no escuro; as luzes sobem; o cursor é uma lanterna no chão
 *   SC 02  Posição    grua; uma fita vermelha cruza o piso e marca o lugar (marcação de cena)
 *   SC 03  Ideia      sobre a marcação, o contorno do símbolo é riscado no chão (trim path)
 *   SC 04  Ritmo      o desenho ganha corpo, se levanta e marca o compasso (metrônomo); o mouse gira a luz
 *   SC 05  Presença   a marca abre espaço; os formatos reais (16:9, 9:16, 1:1, UI, LED) ocupam o estúdio,
 *                     todos batendo no mesmo tempo
 *   Corte final       no tempo forte, todas as telas cortam juntas para monitores ao vivo do set: a mesma marca,
 *                     cada formato com o seu enquadramento (plano médio, detalhe vertical, plongée, plano geral);
 *                     a grua sobe e abre o plano geral do estúdio. O cursor move a luz em todas as telas ao mesmo tempo.
 */
import { ease, seg, clamp, lerp } from '../motion.js';
import { sampleOutline } from './targets.js';
import { MARK, MARK_D } from '../mark.js';
import { S, H, K, RED, ribbon, reveal, markGeometry, buildStudio, floorBlob } from './studio.js';

export const HERO_SHOTS = [
  { id: 'abertura', start: 0, end: 0.09 },
  { id: 'posicao', start: 0.09, end: 0.26 },
  { id: 'ideia', start: 0.26, end: 0.43 },
  { id: 'ritmo', start: 0.43, end: 0.72 },
  { id: 'presenca', start: 0.72, end: 1.0 },
];
export const FILM_SECONDS = 48;
/** o corte final: as telas deixam os trabalhos e viram monitores ao vivo do set */
export const FINALE = 0.865;

export const TEMPS = {
  precisa: { period: 1.0, amp: 0.26 },
  fluida: { period: 1.9, amp: 0.3 },
  energica: { period: 0.5, amp: 0.18 },
};

const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
/* telas: tamanho do conteúdo (mundo), posição [x, z, giro] por layout (d = desktop, m = retrato), mídia real do portfólio
   (t = segundo da capa _cover-v1: o vídeo começa no mesmo quadro, sem pulo) */
const SCREENS = [
  { id: 'tv', w: 3.2, h: 1.8, href: '/portfolio/suzano', file: 'Suzano/SUZANO_LETRAS_QUE_TRANSFORMAM_ALTA2', t: 56.5, feed: { fov: 30, o: [0.28, 0.1, 1.7], l: [0, -0.02, 0] }, d: [0.9, -2.6, -0.04], m: [-0.35, -2.7, 0.06] },
  { id: 'stories', w: 1.12, h: 2.0, href: '/portfolio/funky-room', file: 'Funky%20Room/FUNKY%20ROOM%203%20-%20OVERVIEW', t: 16.4, feed: { fov: 36, o: [-0.5, -0.1, 0.62], l: [-0.22, 0.02, 0] }, d: [4.0, -1.5, -0.3], m: [1.65, -1.6, -0.35] },
  { id: 'feed', w: 1.3, h: 1.3, href: '/portfolio/isla-playa', file: 'lsla/MANIFESTO/ISLA%20-%20AFTERMOVIE%20FINAL', t: 38.6, feed: { fov: 34, o: [0.62, 0.95, 0.85], l: [0.02, -0.12, 0] }, d: [-1.75, -1.0, 0.3], m: null },
  { id: 'ui', w: 0.74, h: 0.74, href: '/bora', file: null, d: [5.35, -0.3, -0.5], m: null },
  { id: 'led', w: 8.4, h: 3.15, href: '/portfolio/bmw', file: 'BMW/BMW_MY%20APP', t: 101.0, feed: { fov: 15, o: [0.7, -0.13, 4.8], l: [0.04, 0.02, 0] }, d: [1.5, -6.4, 0], m: null },
];

const conn = navigator.connection;
const lowData = !!(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));

const shotAt = (T) => {
  for (let i = HERO_SHOTS.length - 1; i >= 0; i--) if (T >= HERO_SHOTS[i].start) return i;
  return 0;
};

/** "cover": recorta o conteúdo para a proporção da tela sem esticar */
function cover(tex, srcAspect, dstAspect) {
  if (srcAspect > dstAspect) { tex.repeat.set(dstAspect / srcAspect, 1); tex.offset.set((1 - dstAspect / srcAspect) / 2, 0); }
  else { tex.repeat.set(1, srcAspect / dstAspect); tex.offset.set(0, (1 - srcAspect / dstAspect) / 2); }
  tex.needsUpdate = true;
}

export function createHeroFilm(engine, { sound, onTick, tags = {} }) {
  const { THREE, scene, camera, renderer } = engine;
  const reduced = engine.reduced;
  renderer.localClippingEnabled = true;

  const rig = buildStudio(engine);
  const { key, rim, torch, hemi } = rig;
  const pal = () => rig.pal;

  /* ── marcação de cena (Posição): fita vermelha + cruz ── */
  const tapeMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.75, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const tapePts = [];
  {
    const p0 = [-9.5, 3.4], p1 = [-5.2, 4.6], p2 = [-2.4, 0.2], p3 = [-0.35, 0.62];
    const bz = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
    for (let i = 0; i <= 400; i++) { const t = i / 400; tapePts.push([bz(t, p0[0], p1[0], p2[0], p3[0]), bz(t, p0[1], p1[1], p2[1], p3[1])]); }
  }
  const tapeGeo = ribbon(THREE, tapePts, 0.05);
  const tape = new THREE.Mesh(tapeGeo, tapeMat);
  tape.receiveShadow = true;
  const crossGeoA = ribbon(THREE, [[-0.28, 0.62], [0.28, 0.62]], 0.05, 0.005);
  const crossGeoB = ribbon(THREE, [[0, 0.34], [0, 0.9]], 0.05, 0.005);
  const crossA = new THREE.Mesh(crossGeoA, tapeMat);
  const crossB = new THREE.Mesh(crossGeoB, tapeMat);
  crossA.receiveShadow = crossB.receiveShadow = true;
  scene.add(tape, crossA, crossB);

  /* ── o risco (Ideia): contorno do símbolo desenhado no chão ── */
  const outline = sampleOutline(1800);
  const linePts = [];
  for (let i = 0; i < outline.length / 2; i++) linePts.push([outline[i * 2] * S, -(outline[i * 2 + 1] * S + H / 2)]);
  const lineGeo = ribbon(THREE, linePts, 0.016, 0.006);
  const lineMat = new THREE.MeshStandardMaterial({ color: pal().ink, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const line = new THREE.Mesh(lineGeo, lineMat);
  line.receiveShadow = true;
  const nibMat = new THREE.MeshStandardMaterial({ color: pal().ink, roughness: 0.4 });
  const nib = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), nibMat);
  nib.castShadow = true;
  scene.add(line, nib);

  /* ── o corpo (Ritmo): o símbolo extrudado ── */
  const geo = markGeometry(THREE);
  const sweep = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: pal().body, roughness: 0.46, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.5, sheen: 0.2, sheenRoughness: 0.8,
    clippingPlanes: [sweep], clipShadows: true,
  });
  const body = new THREE.Mesh(geo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  const pivot = new THREE.Group();   // dobradiça na base: o símbolo deitado se levanta em torno dela
  pivot.add(body);
  const markGroup = new THREE.Group();
  markGroup.add(pivot);
  // sombra de contato: assenta o símbolo no chão (a sombra do refletor sozinha deixa o objeto "flutuando")
  const markAO = floorBlob(THREE, { opacity: 0 });
  markGroup.add(markAO);
  scene.add(markGroup);

  /* ── Presença: as telas ── */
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
    const s = { cfg, g, slabMat, face, mat, video: null, started: false, hover: 0, on: 0, aspect: cfg.w / cfg.h, enabled: false, base: { x: 0, z: 0, yaw: 0 } };
    if (cfg.id === 'ui') {
      // micro-interação: o símbolo reduzido num botão
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const x = cv.getContext('2d');
      x.fillStyle = '#101010'; x.fillRect(0, 0, 256, 256);
      const k = 190 / MARK.w;
      x.setTransform(k, 0, 0, k, 33 - MARK.x * k, 128 - (MARK.y + MARK.h / 2) * k);
      x.fillStyle = '#e7e3dc'; x.fill(new Path2D(MARK_D));
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.color.setHex(0xffffff);
    } else if (cfg.file) {
      loader.load(`${CDN}${cfg.file}_cover-v1-720.jpg`, (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        cover(t, t.image.width / t.image.height, s.aspect);
        if (!s.video?.vtex) { mat.map = t; mat.needsUpdate = true; }
      }, undefined, () => { /* sem poster: fica a placa escura */ });
    }
    return s;
  });
  const screenFaces = screens.map((s) => s.face);
  // cada tela: sombra de contato na base e, no escuro, a luz que ela rebate no piso
  screens.forEach((s) => {
    s.ao = floorBlob(THREE, { opacity: 0 });
    s.spill = floorBlob(THREE, { additive: true, color: 0xfff0e2, opacity: 0 });
    s.ao.visible = s.spill.visible = false;
    scene.add(s.ao, s.spill);
  });

  /* ── corte final: cada tela vira um monitor do set, com o próprio enquadramento ──
     as telas vivem na camada 1: a câmera principal e a sombra do refletor as veem, os monitores não
     (sem tela dentro da tela). Cada monitor renderiza o estúdio num alvo HDR; o tone mapping acontece
     na passagem principal, então o que aparece na tela tem a mesma luz do set. */
  camera.layers.enable(1);
  key.shadow.camera.layers.enable(1);
  const ppm = engine.tier >= 2 ? 240 : 150;   // pixels por metro de tela
  screens.forEach((s) => {
    s.g.traverse((o) => o.layers.set(1));
    s.ao.layers.set(1); s.spill.layers.set(1);
    if (!s.cfg.feed) return;
    const k = Math.min(1, 1024 / (Math.max(s.cfg.w, s.cfg.h) * ppm));
    s.rt = new THREE.WebGLRenderTarget(Math.round(s.cfg.w * ppm * k), Math.round(s.cfg.h * ppm * k), {
      type: THREE.HalfFloatType, samples: engine.tier >= 2 ? 4 : 0,
    });
    s.cam = new THREE.PerspectiveCamera(s.cfg.feed.fov, s.aspect, 0.05, 60);
    s.feedMat = new THREE.MeshBasicMaterial({ map: s.rt.texture, toneMapped: true });
    s.feedFace = new THREE.Mesh(s.face.geometry, s.feedMat);
    s.feedFace.position.z = 0.038;
    s.feedFace.layers.set(1);
    s.g.add(s.feedFace);
  });
  // o corte não pode engasgar: os monitores desenham o estúdio sem tone mapping (variações novas de todos
  // os shaders) e a tela do monitor é um material novo. Compila tudo agora, junto com a abertura.
  {
    const f = screens.find((s) => s.rt);
    if (f) {
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(f.rt);   // compile() lê o alvo atual para escolher a variação
      renderer.compileAsync(scene, f.cam).catch(() => {});
      renderer.setRenderTarget(prev);
      renderer.compileAsync(f.feedFace, camera, scene).catch(() => {});
    }
  }
  const mc = new THREE.Vector3();
  let feedN = 0;
  const renderFeeds = (time) => {
    const w = S * markGroup.scale.x;
    mc.set(markGroup.position.x, H * 0.5 * markGroup.scale.x, markGroup.position.z);
    const prev = renderer.getRenderTarget();
    let first = true;
    screens.forEach((s, i) => {
      if (!s.cam || !s.g.visible) return;
      const { o, l } = s.cfg.feed;
      // cada câmera "opera" devagar, com o seu próprio fôlego
      const a = reduced ? 0 : Math.sin(time * 0.17 + i * 1.9) * 0.07;
      const ca = Math.cos(a), sa = Math.sin(a);
      s.cam.position.set(mc.x + (o[0] * ca + o[2] * sa) * w, Math.max(0.1, mc.y + o[1] * w), mc.z + (o[2] * ca - o[0] * sa) * w);
      s.cam.lookAt(mc.x + l[0] * w, mc.y + l[1] * w, mc.z + l[2] * w);
      // a sombra do refletor é calculada uma vez por quadro: os monitores e a passagem principal a reaproveitam
      renderer.shadowMap.autoUpdate = first;
      first = false;
      renderer.setRenderTarget(s.rt);
      renderer.render(scene, s.cam);
    });
    renderer.setRenderTarget(prev);
    if (!first) renderer.shadowMap.autoUpdate = false;
  };

  function startVideo(s) {
    if (s.started || !s.cfg.file || lowData) return;
    s.started = true;
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = `${CDN}${s.cfg.file}_preview.mp4${s.cfg.t ? `#t=${s.cfg.t}` : ''}`;   // começa no quadro da capa
    s.video = v;
    v.addEventListener('loadeddata', () => {
      const t = new THREE.VideoTexture(v);
      t.colorSpace = THREE.SRGBColorSpace;
      cover(t, v.videoWidth / v.videoHeight, s.aspect);
      v.vtex = t;
      s.mat.map = t; s.mat.needsUpdate = true;
    }, { once: true });
    v.addEventListener('error', () => { s.video = null; });
    if (!reduced) v.play().catch(() => { /* autoplay bloqueado: fica o poster */ });
  }
  const screenVideos = (play) => screens.forEach((s) => {
    if (!s.video || reduced) return;
    if (play && s.video.paused) s.video.play().catch(() => {});
    else if (!play && !s.video.paused) s.video.pause();
  });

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

  /* ── layout (desktop × retrato) e câmera ── */
  const lay = { mobile: false, markX: -3.3, markZ: 0.6, markS: 0.6, tvX: 0.9, tvZ: -2.9, dist: 1 };
  let posCurve, lookCurve, keyT = [];
  const buildCamera = () => {
    const m = lay.mobile;
    const { tvX, tvZ } = lay;
    const KEYS = [
      { t: 0.0, p: [0, 1.5, 11], l: [0, 1.0, 0] },
      { t: 0.072, p: [0, 2.3, 9.6], l: [0, 0.5, 0] },
      { t: 0.151, p: [-2.6, 7.4, 6.8], l: [-1.6, 0, 0.6] },
      { t: 0.238, p: [0.4, 7.9, 5.4], l: [0, 0, -0.2] },
      { t: 0.331, p: [1.9, 6.1, 4.6], l: [0, 0, -0.85] },
      { t: 0.418, p: [2.6, 3.4, 5.6], l: [0, 0.15, -0.7] },
      { t: 0.518, p: [1.3, 1.8, 6.8], l: [0, 0.55, -0.3] },
      { t: 0.612, p: [0, 1.2, 7.8], l: [0, H * 0.4, 0] },
      { t: 0.72, p: [0.35, 1.05, 6.9], l: [0, H * 0.4, 0] },
      { t: 0.8, p: [0.4, 1.7, 10.6], l: [0.2, 0.95, -0.8] },
      { t: 0.9, p: m ? [tvX + 0.3, 1.5, 6.4] : [tvX + 0.7, 2.0, 11.4], l: m ? [tvX + 0.2, 1.0, -1.3] : [tvX + 0.6, 1.2, -2.2] },
      // corte final: a grua sobe e recua até o plano geral do estúdio (o set inteiro, a marca e os monitores)
      { t: 0.95, p: m ? [0.15, 2.2, 7.6] : [0.9, 3.3, 13.0], l: m ? [0.1, 0.8, -1.2] : [0.7, 0.85, -2.0] },
      { t: 1.0, p: m ? [0.05, 2.7, 8.3] : [0.6, 3.9, 13.9], l: m ? [0.05, 0.72, -1.2] : [0.5, 0.75, -2.0] },
    ];
    keyT = KEYS.map((k) => k.t);
    posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal');
    lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.l)), false, 'centripetal');
  };
  const curveU = (T) => {
    let i = 0;
    while (i < keyT.length - 2 && T >= keyT[i + 1]) i++;
    return (i + clamp((T - keyT[i]) / (keyT[i + 1] - keyT[i]), 0, 1)) / (keyT.length - 1);
  };

  engine.onResize = (view) => {
    lay.mobile = view.aspect < 0.9;
    const need = S / (0.84 * 2 * Math.tan((camera.fov * Math.PI) / 360) * view.aspect);
    lay.dist = Math.max(1, need / 7.6);
    lay.markX = lay.mobile ? -1.55 : -3.3;
    lay.markZ = lay.mobile ? 1.2 : 0.6;
    lay.markS = lay.mobile ? 0.42 : 0.6;
    const k = lay.mobile ? 'm' : 'd';
    screens.forEach((s) => {
      const p = s.cfg[k];
      s.enabled = !!p;
      if (p) s.base = { x: p[0], z: p[1], yaw: p[2] };
    });
    lay.tvX = screens[0].base.x; lay.tvZ = screens[0].base.z;
    engine.setShift(0, lay.mobile ? -0.13 : 0);   // no retrato os controles ocupam a base: a cena sobe
    buildCamera();
  };

  /* ── estado ── */
  const st = { temp: 'precisa', clock: 0, beatN: 0, from: 0, to: 0, kick: 0, shot: -1, hov: null, videosOn: false, cut: false };
  const cp = new THREE.Vector3(), cl = new THREE.Vector3(), off = new THREE.Vector3(), fp = new THREE.Vector3(), tp3 = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();
  const px = {};

  rig.onTheme = (p) => {
    bodyMat.color.setHex(p.body);
    bodyMat.roughness = rig.light ? 0.38 : 0.46;
    bodyMat.clearcoat = rig.light ? 0.55 : 0.18;
    lineMat.color.setHex(p.ink);
    nibMat.color.setHex(p.ink);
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

  engine.update = ({ time, dt, T, vel, pointer }) => {
    const tp = TEMPS[st.temp];
    const P = pal();
    const shot = shotAt(T);
    if (shot !== st.shot) { st.shot = shot; sound?.tick(); }
    renderer.shadowMap.autoUpdate = true;
    // o corte: todas as telas trocam juntas, num tempo forte
    const cut = T >= FINALE;
    if (cut !== st.cut) { st.cut = cut; beat(); st.kick = 1.6; if (cut) sound?.kick(1); }

    /* ── timing dos acontecimentos (R = T das quatro primeiras cenas) ── */
    const R = clamp(T / 0.72, 0, 1);
    const lightsUp = ease.move(seg(R, 0.015, 0.1));
    const tapeP = ease.move(seg(R, 0.15, 0.17));
    const crossP = ease.enter(seg(R, 0.31, 0.04));
    const drawP = ease.move(seg(R, 0.38, 0.19));
    const growP = ease.move(seg(R, 0.6, 0.09));
    const sweepP = ease.move(seg(R, 0.59, 0.08));
    const standP = ease.move(seg(R, 0.7, 0.12));
    const rhythm = seg(R, 0.81, 0.05);
    const outro = seg(R, 0.66, 0.1);
    const presP = ease.move(seg(T, 0.72, 0.07));      // a marca abre espaço
    const stagePres = seg(T, 0.745, 0.12);            // as telas entram em sequência

    /* ── marcação e risco ── */
    reveal(tapeGeo, tapeP);
    tapeMat.opacity = 1 - standP;
    tape.visible = tapeP > 0.001 && standP < 1;
    reveal(crossGeoA, crossP); reveal(crossGeoB, seg(R, 0.33, 0.035));
    crossA.visible = crossB.visible = tape.visible;
    reveal(lineGeo, drawP);
    lineMat.opacity = 1 - outro;
    line.visible = drawP > 0.001 && outro < 1;
    const ni = Math.min(linePts.length - 1, Math.round(drawP * (linePts.length - 1)));
    nib.position.set(linePts[ni][0], 0.035, linePts[ni][1]);
    nib.visible = drawP > 0.002 && drawP < 0.998;

    /* ── corpo: sobe do chão e se levanta ── */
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

    /* ── metrônomo (tempo real) ── */
    st.clock += dt / tp.period;
    if (st.clock >= 1) { beat(); if (rhythm > 0.5) sound?.kick(st.beatN % 4 === 0 ? 0.9 : 0.5); }
    for (let i = 0; i < pointer.clicks.length; i++) {
      if (st.hov) { window.location.assign(st.hov); break; }
      beat(); sound?.kick(0.8);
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

    /* ── a marca abre espaço para as telas ── */
    markGroup.scale.setScalar(lerp(1, lay.markS, presP));
    markGroup.position.set(lerp(0, lay.markX, presP), 0, lerp(0, lay.markZ, presP));

    /* ── telas ── */
    const wantVideos = T > 0.6 && T < FINALE + 0.02;
    if (wantVideos !== st.videosOn) { st.videosOn = wantVideos; if (wantVideos) screens.forEach(startVideo); screenVideos(wantVideos); }
    const pulse = 0.8 + 0.2 * st.kick;
    v2.set(pointer.sx, pointer.sy);
    ray.setFromCamera(v2, camera);
    const hits = stagePres > 0.6 && !cut ? ray.intersectObjects(screenFaces, false) : [];
    const hovId = hits.length && pointer.on > 0.3 ? hits[0].object.userData.screen : null;
    st.hov = hovId ? SCREENS.find((c) => c.id === hovId).href : null;
    engine.stage.style.cursor = st.hov ? 'pointer' : '';
    screens.forEach((s, i) => {
      const on = s.enabled ? ease.enter(seg(stagePres, i * 0.13, 0.4)) : 0;
      s.on = on;
      s.g.visible = on > 0.002;
      s.ao.visible = s.spill.visible = s.g.visible;
      if (!s.g.visible) return;
      s.hover += ((hovId === s.cfg.id ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 10));
      // sobe do chão com atraso entre as telas; o hover levanta um pouco
      s.g.position.set(s.base.x, s.cfg.h / 2 + 0.035 - (1 - on) * s.cfg.h * 0.55 + s.hover * 0.06, s.base.z);
      s.g.rotation.y = s.base.yaw + (reduced ? 0 : pointer.sx * 0.05) * on;
      s.g.scale.setScalar(0.96 + 0.04 * on);
      const level = (0.82 + 0.18 * s.hover) * pulse * (0.2 + 0.8 * on);
      s.mat.color.setScalar(s.mat.map ? level : 0.2 * level);
      const live = cut && !!s.feedFace;
      if (s.feedFace) { s.feedFace.visible = live; s.feedMat.color.setScalar(1.2 * pulse * (0.2 + 0.8 * on)); }
      s.face.visible = !live;
      const yaw = s.g.rotation.y, sc = s.g.scale.x;
      s.ao.position.set(s.base.x, 0.003, s.base.z);
      s.ao.rotation.z = yaw;
      s.ao.scale.set(s.cfg.w * 1.12 * sc, 0.5, 1);
      s.ao.material.opacity = (rig.light ? 0.3 : 0.55) * on;
      s.spill.position.set(s.base.x + Math.sin(yaw) * 1.05, 0.004, s.base.z + Math.cos(yaw) * 1.05);
      s.spill.rotation.z = yaw;
      s.spill.scale.set(s.cfg.w * 1.6 * sc, 1.9, 1);
      s.spill.material.opacity = rig.light || !(s.mat.map || live) ? 0 : 0.085 * level * on;
      if (s.video && reduced && s.video.duration) {
        // movimento reduzido: o vídeo anda com a rolagem (movimento comandado pelo usuário)
        const target = clamp((T - 0.745) / (FINALE - 0.745), 0, 1) * s.video.duration * 0.95;
        if (Math.abs(s.video.currentTime - target) > 0.05) s.video.currentTime = target;
      }
    });

    /* ── poeira e luz ── */
    const az = -0.95 + pointer.sx * 0.95 * (0.35 + 0.65 * standP);
    const el = 0.8 + pointer.sy * 0.2;
    const Rr = 12;
    const lx = lerp(0, 1.4, presP);
    key.position.set(lx + Math.sin(az) * Math.cos(el) * Rr, Math.sin(el) * Rr, Math.cos(az) * Math.cos(el) * Rr * 0.75);
    key.target.position.set(lx, 0, -0.5);
    key.intensity = lerp(0.1, P.key, lightsUp) * (1 + st.kick * 0.06 * rhythm);
    rim.intensity = P.rim * lightsUp * (0.3 + 0.7 * standP);
    hemi.intensity = lerp(rig.light ? 0.4 : 0.04, P.hemi, lightsUp);
    engine.floorAt(pointer.sx, pointer.sy, fp);
    torch.position.set(fp.x * 0.85, 6.5, fp.z + 2.2);
    torch.target.position.copy(fp);
    torch.intensity = pointer.on * lerp(P.torch, P.torch * 0.26, lightsUp) * (1 - 0.6 * standP);

    if (dust) {
      dust.material.opacity = (rig.light ? 0 : 0.55) * lightsUp;
      const a = dust.geometry.attributes.position, b = dust.userData.base;
      for (let i = 0; i < a.count; i++) {
        a.array[i * 3] = b[i * 3] + Math.sin(time * 0.11 + i) * 0.25;
        a.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(time * 0.07 + i * 1.7) * 0.2;
        a.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(time * 0.09 + i * 0.6) * 0.25;
      }
      a.needsUpdate = true;
    }

    /* ── câmera ── */
    const u = curveU(T);
    posCurve.getPoint(u, cp);
    lookCurve.getPoint(u, cl);
    // no retrato a câmera recua para caber
    const back = lerp(lay.dist, lay.dist * (lay.mobile ? 1.2 : 1), presP);
    off.subVectors(cp, cl).multiplyScalar(back);
    cp.copy(cl).add(off);
    const breathe = reduced ? 0 : 1;
    cp.x += pointer.sx * 0.35 + Math.sin(time * 0.23) * 0.04 * breathe;
    cp.y += pointer.sy * 0.18 + Math.sin(time * 0.31 + 1.2) * 0.03 * breathe;
    camera.position.copy(cp);
    camera.lookAt(cl);
    // a névoa acompanha a distância da câmera: no celular ela recua para enquadrar e não pode sumir no escuro
    { const fd = cp.distanceTo(cl); scene.fog.near = Math.max(9, fd * 0.85); scene.fog.far = Math.max(24, fd * 2.2); }

    /* ── tags HTML das telas ── */
    screens.forEach((s) => {
      const el = tags[s.cfg.id];
      if (!el) return;
      if (!s.enabled || s.on < 0.9 || cut) { el.style.opacity = 0; return; }
      tp3.set(s.base.x - (s.cfg.w / 2) * Math.cos(s.base.yaw), s.cfg.h + 0.12, s.base.z + (s.cfg.w / 2) * Math.sin(s.base.yaw));
      engine.project(tp3, px);
      el.style.opacity = px.visible ? 1 : 0;
      el.style.transform = `translate3d(${px.x.toFixed(1)}px, ${px.y.toFixed(1)}px, 0) translateY(-100%)`;
      el.classList.toggle('is-hover', st.hov === s.cfg.href);
    });

    // monitores: só depois do corte; no nível médio, um quadro sim, outro não
    if (cut && (engine.tier >= 2 || feedN++ % 2 === 0)) renderFeeds(time);

    sound?.update(T, vel);
    onTick?.({ T, shot, time });
  };

  return {
    setTemp(t) { if (TEMPS[t]) st.temp = t; },
    beat() { beat(); },
  };
}
