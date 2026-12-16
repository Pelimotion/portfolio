/**
 * Processo v2 — "Do briefing à estreia" (só com ?proc=v2). Um palco único; o mesmo objeto se transforma de etapa em etapa:
 *
 *   01 Diagnóstico e testes  referências caem no piso → viram 3 gestos (traços do pattern) em teste → um fica vermelho
 *        ponte: o traço vermelho se estica e vira o eixo de uma linha do tempo
 *   02 Pré-produção          6 quadros do storyboard caem em ordem sobre o eixo; 4 trilhas se preenchem; selo de aprovação
 *        ponte: a câmera sobe ao zenital; a linha do tempo encolhe até um ponto — a direção, no Rio
 *   03 Time sob medida       o Brasil em pontos; o time acende e se liga ao Rio; "Grande, no local" chama mais gente e
 *                            todos convergem para o local (posições ilustrativas — cidades a confirmar, D5)
 *        ponte: os pontos acesos sobem como luz e viram as telas de entrega
 *   04 Produção e entrega    as entregas do cenário sobem em cascata; a última é a estreia (play)
 *
 * Mesma interface de process-sets.js (createProcessFilm, setWho, setScale) e mesmos dados (ROLES, DELIV, BY_WHO, ON_SITE).
 */
import { ease, seg, clamp, lerp } from '../motion.js';
import { MARK } from '../mark.js';
import { RED, markFlatGeometry, ribbon, reveal, buildStudio } from './studio.js';
import { ROLES, DELIV, BY_WHO, ON_SITE } from './process-sets.js';
import { patternStrokes } from './pattern-floor.js';
import { BRAZIL_DOTS, BRAZIL_STEP, RIO } from './brazil-dots.js';

export { ROLES, DELIV, BY_WHO, ON_SITE };

const TAU = Math.PI * 2;
const mulberry = (a) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MAP_W = 6.4;                         // largura do Brasil no piso (m)
const NP = 90;                             // pontos do traço que vira eixo
const AXIS = { x0: -3.2, x1: 3.2, z: 0.95 };

/** reescreve as posições de uma fita (mesmo número de pontos) — usado para morfar traço → eixo e para os arcos do time */
function setRibbon(geo, pts, width, y) {
  const pos = geo.attributes.position.array;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = pts[b * 2] - pts[a * 2], tz = pts[b * 2 + 1] - pts[a * 2 + 1];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = -tz * width * 0.5, nz = tx * width * 0.5;
    const x = pts[i * 2], z = pts[i * 2 + 1];
    pos[i * 6] = x + nx; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z + nz;
    pos[i * 6 + 3] = x - nx; pos[i * 6 + 4] = y; pos[i * 6 + 5] = z - nz;
  }
  geo.attributes.position.needsUpdate = true;
}
/** reamostra uma polilinha [x,z,...] em n pontos por comprimento */
function resample(src, n) {
  const m = src.length / 2, L = [0];
  for (let i = 1; i < m; i++) L.push(L[i - 1] + Math.hypot(src[i * 2] - src[i * 2 - 2], src[i * 2 + 1] - src[i * 2 - 1]));
  const out = new Float32Array(n * 2), tot = L[m - 1] || 1;
  for (let k = 0, j = 0; k < n; k++) {
    const d = (k / (n - 1)) * tot;
    while (j < m - 2 && L[j + 1] < d) j++;
    const f = (d - L[j]) / Math.max(1e-6, L[j + 1] - L[j]);
    out[k * 2] = lerp(src[j * 2], src[j * 2 + 2], f); out[k * 2 + 1] = lerp(src[j * 2 + 1], src[j * 2 + 3], f);
  }
  return { pts: out, len: tot };
}

export function createProcessFilm(engine, { labelRoot, getLang, getU, onTick, onTeam }) {
  const { THREE, scene, camera } = engine;
  const reduced = engine.reduced;
  const rig = buildStudio(engine, { shadowSize: engine.tier >= 2 ? 2048 : 1024 });
  const { key, rim, hemi } = rig;
  const markFlat = markFlatGeometry(THREE);

  const mats = {
    plate: new THREE.MeshStandardMaterial({ color: 0x24231f, roughness: 0.8 }),
    card: new THREE.MeshStandardMaterial({ color: 0xcfcac2, roughness: 0.85 }),
    ink: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 }),
    inkB: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 }),
    line: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.7, transparent: true, opacity: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }),
    fill: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3 }),
    red: new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.15, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: false }),   // a cor das decisões, sem dessaturar
    flat: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }),
    dot: new THREE.MeshBasicMaterial({ color: 0x6b6762 }),
    screen: new THREE.MeshBasicMaterial({ color: 0xd9d5ce, toneMapped: false }),
    glyph: new THREE.MeshBasicMaterial({ color: 0x161514, toneMapped: false, side: THREE.DoubleSide }),
  };
  rig.onTheme = (p, light) => {
    mats.plate.color.setHex(light ? 0xe9e6e0 : 0x24231f);
    mats.card.color.setHex(light ? 0x3a3835 : 0xcfcac2);
    [mats.ink, mats.inkB, mats.line, mats.fill, mats.flat].forEach((m) => m.color.setHex(p.ink));
    mats.dot.color.setHex(light ? 0xa29d94 : 0x5c5853);
    mats.screen.color.setHex(light ? 0x2a2926 : 0xd9d5ce);
    mats.glyph.color.setHex(light ? 0xe9e6e0 : 0x161514);
  };
  rig.setTheme(rig.light);

  /* ── rótulos HTML projetados ── */
  const labels = [];
  const mkLabel = (pt, en, align = 'center') => {
    const el = document.createElement('span');
    el.className = 'pf-label';
    el.dataset.align = align;
    labelRoot.append(el);
    const l = { el, pt, en, anchor: new THREE.Vector3(), show: 0, red: false };
    el.textContent = getLang() === 'en' ? en : pt;
    labels.push(l);
    return l;
  };
  const setLabelsLang = () => labels.forEach((l) => { l.el.textContent = getLang() === 'en' ? l.en : l.pt; });
  document.addEventListener('plm:lang', setLabelsLang);

  const st = { who: 'marca', scale: 'remoto', kick: 0, teamK: 0, count: 0, showCount: false };
  const deliverOn = () => { const s = new Set(BY_WHO[st.who]); if (st.scale === 'local') ON_SITE.forEach((i) => s.add(i)); return s; };

  /* ═══════ 01 — referências e 3 gestos ═══════ */
  const NC = 18;
  const cards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.012, 0.64), mats.card, NC);
  cards.castShadow = cards.receiveShadow = true;
  scene.add(cards);
  const rc = mulberry(11);
  const card = Array.from({ length: NC }, () => { const a = rc() * TAU, r = 0.6 + Math.sqrt(rc()) * 2.6; return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.62, yaw: rc() * TAU, d: rc() }; });
  // três gestos do pattern da marca (traços de comprimento parecido, normalizados para ~2,1 m)
  const all = patternStrokes({ size: 1 }).strokes;
  const pick = all.map((s, i) => ({ i, L: s.L })).filter((s) => s.L > 0.18 && s.L < 0.32).slice(0, 3).map((s) => all[s.i]);
  const gestures = pick.map((s, k) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < s.pts.length; i += 2) { minX = Math.min(minX, s.pts[i]); maxX = Math.max(maxX, s.pts[i]); minZ = Math.min(minZ, s.pts[i + 1]); maxZ = Math.max(maxZ, s.pts[i + 1]); }
    const sc = 1.6 / Math.max(maxX - minX, maxZ - minZ);
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const src = new Float32Array(s.pts.length);
    for (let i = 0; i < s.pts.length; i += 2) { src[i] = (s.pts[i] - cx) * sc + (k - 1) * 2.3; src[i + 1] = (s.pts[i + 1] - cz) * sc + 0.1; }
    const { pts } = resample(src, NP);
    const geo = ribbon(THREE, Array.from({ length: NP }, (_, i) => [pts[i * 2], pts[i * 2 + 1]]), 0.09, 0.008);
    const mesh = new THREE.Mesh(geo, k === 1 ? mats.inkB : mats.ink);
    mesh.receiveShadow = true;
    scene.add(mesh);
    const lab = mkLabel(`Teste ${'ABC'[k]}`, `Test ${'ABC'[k]}`, 'center');
    lab.anchor.set((k - 1) * 2.3, 0.05, -0.95);
    return { pts, geo, mesh, lab };
  });
  const chosen = gestures[1];
  // a escolha é desenhada: um traço vermelho percorre o gesto escolhido (trim path), nunca troca de cor de uma vez
  const redGeo = ribbon(THREE, Array.from({ length: NP }, (_, i) => [chosen.pts[i * 2], chosen.pts[i * 2 + 1]]), 0.09, 0.009);
  const redStroke = new THREE.Mesh(redGeo, mats.red);
  redStroke.renderOrder = 3;
  scene.add(redStroke);
  const axisPts = new Float32Array(NP * 2);
  for (let i = 0; i < NP; i++) { axisPts[i * 2] = lerp(AXIS.x0, AXIS.x1, i / (NP - 1)); axisPts[i * 2 + 1] = AXIS.z; }
  const morph = new Float32Array(NP * 2);
  const labChosen = mkLabel('Direção escolhida', 'Chosen direction', 'center');
  labChosen.anchor.set(0, 0.05, 1.25); labChosen.red = true;

  /* ═══════ 02 — storyboard, trilhas e selo ═══════ */
  const board = new THREE.Group();
  scene.add(board);
  const frames = Array.from({ length: 6 }, (_, k) => {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.02, 0.58), mats.plate);
    plate.castShadow = plate.receiveShadow = true;
    const m = new THREE.Mesh(markFlat, mats.flat);
    const s = (0.25 + (0.45 * (k + 1)) / 6) / MARK.w;   // o símbolo cresce quadro a quadro
    m.rotation.x = -Math.PI / 2;
    m.scale.set(s, s, 1);
    m.position.set(0, 0.022, 0);
    g.add(plate, m);
    g.position.set(AXIS.x0 + 0.55 + k * 1.02, 0, 0.1);
    g.userData.x = g.position.x;
    board.add(g);
    return g;
  });
  const TRACKS = [
    { pt: 'Roteiro', en: 'Script', a: 0, b: 0.42 }, { pt: 'Direção de arte', en: 'Art direction', a: 0.18, b: 0.7 },
    { pt: 'Cronograma', en: 'Schedule', a: 0.05, b: 0.95 }, { pt: 'Tecnologia', en: 'Technology', a: 0.4, b: 0.88 },
  ];
  const tracks = TRACKS.map((t, k) => {
    const z = -0.75 - k * 0.36;
    const x0 = lerp(AXIS.x0, AXIS.x1, t.a), x1 = lerp(AXIS.x0, AXIS.x1, t.b);
    const bg = new THREE.Mesh(ribbon(THREE, [[AXIS.x0, z], [AXIS.x1, z]], 0.018, 0.004), mats.line);
    const pts = Array.from({ length: 24 }, (_, i) => [lerp(x0, x1, i / 23), z]);
    const fg = ribbon(THREE, pts, 0.07, 0.006);
    const fill = new THREE.Mesh(fg, mats.fill);
    board.add(bg, fill);
    const lab = mkLabel(t.pt, t.en, 'right');
    lab.anchor.set(AXIS.x0 - 0.12, 0.02, z);
    return { fg, lab };
  });
  const seal = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 48), mats.red);
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(AXIS.x1 + 0.35, 0.04, AXIS.z);
  board.add(seal);
  const labSeal = mkLabel('Aprovado antes de produzir', 'Approved before production', 'left');
  labSeal.red = true;

  /* ═══════ 03 — o Brasil em pontos e o time ═══════ */
  const ND = BRAZIL_DOTS.length / 2;
  const dotR = BRAZIL_STEP * MAP_W * 0.3;
  const dotGeo = new THREE.CircleGeometry(dotR, 10); dotGeo.rotateX(-Math.PI / 2);
  const dots = new THREE.InstancedMesh(dotGeo, mats.dot, ND);
  dots.frustumCulled = false;
  scene.add(dots);
  const rio = new THREE.Vector3(RIO[0] * MAP_W, 0.012, RIO[1] * MAP_W);
  const dotPos = new Float32Array(ND * 2), dotD = new Float32Array(ND);
  let dMax = 0;
  for (let i = 0; i < ND; i++) {
    const x = (BRAZIL_DOTS[i * 2] / 10000) * MAP_W, z = (BRAZIL_DOTS[i * 2 + 1] / 10000) * MAP_W;
    dotPos[i * 2] = x; dotPos[i * 2 + 1] = z;
    dotD[i] = Math.hypot(x - rio.x, z - rio.z); dMax = Math.max(dMax, dotD[i]);
  }
  const hub = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32).rotateX(-Math.PI / 2), mats.red);
  hub.position.copy(rio).setY(0.016);
  scene.add(hub);
  const hubRing = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.18, 48).rotateX(-Math.PI / 2), mats.red);
  hubRing.position.copy(hub.position);
  scene.add(hubRing);
  const labHub = mkLabel(`${ROLES.hub.pt} · Rio`, `${ROLES.hub.en} · Rio`, 'left');
  labHub.red = true;
  // posições ilustrativas (pontos do mapa, longe do Rio) — a confirmar com cidades reais (D5)
  const rr = mulberry(23);
  const roles = [...ROLES.lean.map((r) => ({ ...r, big: false })), ...ROLES.large.map((r) => ({ ...r, big: true }))];
  const nodeGeo = new THREE.CircleGeometry(0.075, 24).rotateX(-Math.PI / 2);
  const team = roles.map((r, k) => {
    let x = 0, z = 0;
    for (let tries = 0; tries < 200; tries++) {
      const i = Math.floor(rr() * ND);
      x = dotPos[i * 2]; z = dotPos[i * 2 + 1];
      if (Math.hypot(x - rio.x, z - rio.z) > 1.2) break;
    }
    const ang = (k / roles.length) * TAU + 0.4;
    const near = [rio.x + Math.cos(ang) * 0.55, rio.z + Math.sin(ang) * 0.4];
    const mesh = new THREE.Mesh(nodeGeo, mats.fill);
    mesh.position.set(x, 0.014, z);
    scene.add(mesh);
    const arcGeo = ribbon(THREE, Array.from({ length: 24 }, () => [0, 0]), 0.018, 0.01);
    const arc = new THREE.Mesh(arcGeo, mats.line);
    scene.add(arc);
    const lab = mkLabel(r.pt, r.en, 'left');
    return { ...r, far: [x, z], near, mesh, arc, arcGeo, lab, on: 0, p: [x, z] };
  });
  const arcPts = new Float32Array(48);

  /* ═══════ 04 — entregas em cascata e estreia ═══════ */
  const screens = DELIV.map((d) => {
    const g = new THREE.Group();
    const w = d.w * 0.95, h = d.h * 0.95;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.05), mats.plate);
    slab.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.screen);
    face.position.z = 0.027;
    const glyph = new THREE.Mesh(markFlat, mats.glyph);       // cada entrega carrega a mesma assinatura
    const k = (Math.min(w, h * 2.1) * 0.5) / MARK.w;
    glyph.scale.set(k, k, 1);
    glyph.position.z = 0.03;
    g.add(slab, face, glyph);
    g.visible = false;
    scene.add(g);
    return { d, g, w, h, on: 0, lab: mkLabel(d.pt, d.en, 'center') };
  });
  const premiere = new THREE.Group();
  {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.0, 0.05), mats.plate);
    slab.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), new THREE.MeshBasicMaterial({ color: 0x0b0b0b }));
    face.position.z = 0.027;
    const tri = new THREE.Shape(); tri.moveTo(-0.11, -0.14); tri.lineTo(0.17, 0); tri.lineTo(-0.11, 0.14); tri.closePath();
    const play = new THREE.Mesh(new THREE.ShapeGeometry(tri), mats.red);
    play.position.z = 0.03;
    premiere.add(slab, face, play);
    premiere.visible = false;
    scene.add(premiere);
  }
  const labPremiere = mkLabel('Estreia', 'Premiere', 'center');
  labPremiere.red = true;

  /* ── câmera: uma pose por etapa; passagens com Acento ── */
  const lay = { mobile: false };
  const POSE = [
    { p: [0, 6.8, 6.2], l: [0, 0, 0.1], w: 7.6 },
    { p: [0.5, 3.6, 7.0], l: [0, 0.1, -0.1], w: 7.8 },
    { p: [-1.5, 12, -0.88], l: [-1.5, 0, -0.9], w: MAP_W * 1.4 },     // mapa à direita do texto e abaixo do configurador
    { p: [0, 1.9, 8.4], l: [0, 0.95, -0.4], w: 7.4 },
  ];
  const poses = [];
  engine.onResize = (view) => {
    lay.mobile = view.w < 700;
    engine.setShift(0, 0);
    const t = Math.tan((camera.fov * Math.PI) / 360);
    poses.length = 0;
    POSE.forEach((f, k) => {
      // celular: o mapa fica centrado (a legenda está abaixo do palco, não ao lado)
      const mob = lay.mobile && k === 2;
      const p = new THREE.Vector3(...(mob ? [0, 12, 0.02] : f.p)), l = new THREE.Vector3(...(mob ? [0, 0, 0] : f.l));
      const d = p.distanceTo(l);
      const w = lay.mobile ? (k === 2 ? MAP_W * 1.04 : k === 3 ? 5.4 : f.w) : f.w;
      const mult = Math.max(1, w / 2 / (d * t * view.aspect * 0.92));
      poses.push({ p: l.clone().add(p.sub(l).multiplyScalar(mult)), l });
    });
  };

  const dummy = new THREE.Object3D();
  const cp = new THREE.Vector3(), cl = new THREE.Vector3();
  const pxo = {};
  let uS = 0;
  let lastTeam = -1;

  engine.update = ({ time, dt, pointer }) => {
    const P = rig.pal;
    st.kick *= Math.exp(-dt * 6);
    for (let i = 0; i < pointer.clicks.length; i++) st.kick = 1;
    const uT = clamp(getU ? getU() : 0, -0.8, 3);
    uS += (uT - uS) * (reduced ? Math.min(1, dt * 6) : 1 - Math.exp(-dt * 4.2));
    if (Math.abs(uT - uS) < 1e-4) uS = uT;
    const u = uS;
    // escala: transição suave quando o usuário troca o configurador
    st.teamK += ((st.scale === 'local' ? 1 : 0) - st.teamK) * (reduced ? 1 : 1 - Math.exp(-dt * 3.5));

    /* câmera */
    const i = clamp(Math.floor(u), 0, 3), f = clamp(u - i, 0, 1);
    const mv = i < 3 ? ease.accent(seg(f, 0.5, 0.45)) : 0;
    const a = poses[i], b = poses[Math.min(3, i + 1)];
    cp.lerpVectors(a.p, b.p, mv); cl.lerpVectors(a.l, b.l, mv);
    cp.y += Math.sin(mv * Math.PI) * 0.4;
    const zen = i === 2 ? 1 - mv : i === 1 ? mv : 0;           // perto do zenital o cursor só desliza um pouco
    cp.x += pointer.sx * lerp(0.45, 0.15, zen) + (reduced ? 0 : Math.sin(time * 0.21) * 0.04);
    cp.y += pointer.sy * lerp(0.25, 0.05, zen);
    camera.position.copy(cp);
    camera.lookAt(cl);
    { const fd = cp.distanceTo(cl); scene.fog.near = Math.max(9, fd * 0.85); scene.fog.far = Math.max(24, fd * 2.2); }
    // claro-escuro (mesma regra do hero): um foco por set, que acompanha o plano; o piso cai para o escuro em volta.
    // Chave quente; o que clareava o piso de lado era o reflexo do ambiente, que também baixa.
    const az = -0.8 + pointer.sx * 0.7, el = 0.95 + pointer.sy * 0.18;
    key.position.set(cl.x + Math.sin(az) * Math.cos(el) * 12, Math.sin(el) * 12, cl.z + Math.cos(az) * Math.cos(el) * 9);
    key.target.position.set(cl.x, 0, cl.z);
    const ang = [0.34, 0.36, 0.5, 0.4];
    key.angle = lerp(ang[i], ang[Math.min(3, i + 1)], mv);
    key.penumbra = 0.7;
    key.intensity = P.key * 1.05;
    key.color.setHex(rig.light ? 0xfff3e8 : 0xffe6cc);
    rim.intensity = P.rim * 0.6; rim.position.set(3, 5, -7);
    hemi.intensity = rig.light ? 0.5 : 0.07;
    rig.stageMat.color.setHex(P.cyc).multiplyScalar(rig.light ? 0.94 : 0.5);
    rig.stageMat.envMapIntensity = rig.light ? 1 : 0.35;

    /* 01 */
    const p0 = clamp((u + 0.8) / 1.3, 0, 1);                   // etapa 1 vai de u -0,8 a 0,5
    const bridge01 = ease.accent(seg(u, 0.45, 0.5));          // traço → eixo
    const fall = (k) => ease.enter(seg(p0, 0.02 + card[k].d * 0.25, 0.18));
    const sink = ease.move(seg(p0, 0.6, 0.25));
    cards.visible = p0 > 0 && sink < 1;
    if (cards.visible) {
      for (let k = 0; k < NC; k++) {
        const c = card[k], fk = fall(k), s = 1 - sink;
        dummy.position.set(c.x, lerp(3.2, 0.006, fk) - sink * 0.01, c.z);
        dummy.rotation.set(0, c.yaw + (1 - fk) * 1.2, 0);
        dummy.scale.setScalar(Math.max(0.001, s * Math.min(1, fk * 4)));
        dummy.updateMatrix(); cards.setMatrixAt(k, dummy.matrix);
      }
      cards.instanceMatrix.needsUpdate = true;
    }
    const draw = ease.move(seg(p0, 0.3, 0.32));
    const pickK = ease.accent(seg(p0, 0.72, 0.16));
    const boardIn = clamp((u - 0.7) / 1.2, 0, 1);             // etapa 2
    const toRio = ease.accent(seg(u, 1.45, 0.5));             // linha do tempo encolhe até o Rio
    gestures.forEach((g, k) => {
      const fade = k === 1 ? 1 : (1 - pickK * 0.75) * (1 - bridge01);
      g.mesh.visible = draw > 0 && fade > 0.01 && toRio < 0.98;
      reveal(g.geo, k === 1 && bridge01 > 0 ? 1 : draw);
      if (k !== 1) mats.ink.opacity = clamp(fade, 0, 1);
      g.lab.show = draw * (1 - pickK * 0.6) * (1 - bridge01);
    });
    mats.inkB.opacity = 1 - toRio;
    mats.red.opacity = 1 - toRio;
    redStroke.visible = pickK > 0.001 && toRio < 0.98;
    if (redStroke.visible) reveal(redGeo, bridge01 > 0 ? 1 : pickK);
    if (bridge01 > 0) {
      for (let k = 0; k < NP; k++) {
        const q = ease.accent(seg(bridge01, (k / NP) * 0.3, 0.7));
        morph[k * 2] = lerp(chosen.pts[k * 2], axisPts[k * 2], q);
        morph[k * 2 + 1] = lerp(chosen.pts[k * 2 + 1], axisPts[k * 2 + 1], q);
      }
      // encolher até o Rio (ponte 2 → 3)
      if (toRio > 0) for (let k = 0; k < NP; k++) { morph[k * 2] = lerp(morph[k * 2], rio.x, toRio); morph[k * 2 + 1] = lerp(morph[k * 2 + 1], rio.z, toRio); }
      setRibbon(chosen.geo, morph, lerp(0.09, 0.05, bridge01), 0.008);
      setRibbon(redGeo, morph, lerp(0.09, 0.05, bridge01) * 1.02, 0.009);
    } else if (chosen.geo.userData.dirty !== false) {
      setRibbon(chosen.geo, chosen.pts, 0.09, 0.008); setRibbon(redGeo, chosen.pts, 0.092, 0.009); chosen.geo.userData.dirty = false;
    }
    if (bridge01 > 0) chosen.geo.userData.dirty = true;
    labChosen.show = pickK * (1 - bridge01);

    /* 02 */
    board.visible = boardIn > 0 && toRio < 0.995;
    if (board.visible) {
      board.position.set(rio.x * toRio, 0, rio.z * toRio);
      board.scale.setScalar(Math.max(0.001, 1 - toRio));
      frames.forEach((g, k) => {
        const fk = ease.enter(seg(boardIn, 0.05 + k * 0.07, 0.14));
        g.visible = fk > 0;
        g.position.y = lerp(1.6, 0.012, fk);
        g.rotation.z = (1 - fk) * 0.25;
      });
      tracks.forEach((t, k) => {
        const fk = ease.move(seg(boardIn, 0.3 + k * 0.06, 0.32));
        reveal(t.fg, fk);
        t.lab.show = seg(boardIn, 0.28, 0.1) * (1 - toRio);
      });
      const sk = ease.accent(seg(boardIn, 0.72, 0.12));
      seal.visible = sk > 0;
      seal.scale.setScalar(Math.max(0.001, sk * (1 + st.kick * 0.15)));
      labSeal.anchor.set(seal.position.x * (1 - toRio) + rio.x * toRio + 0.4, 0.05, seal.position.z);
      labSeal.show = sk * (1 - toRio);
    } else { tracks.forEach((t) => { t.lab.show = 0; }); labSeal.show = 0; }

    /* 03 */
    const mapIn = clamp((u - 1.55) / 1.1, 0, 1);
    const rise = ease.accent(seg(u, 2.5, 0.45));              // pontos acesos sobem e viram telas
    dots.visible = mapIn > 0 && rise < 0.999;
    if (dots.visible) {
      const wave = mapIn * 2.2;
      for (let k = 0; k < ND; k++) {
        const s = ease.enter(clamp((wave - dotD[k] / dMax) * 4, 0, 1)) * (1 - rise);
        dummy.position.set(dotPos[k * 2], 0.008, dotPos[k * 2 + 1]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.updateMatrix(); dots.setMatrixAt(k, dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    }
    const hubK = ease.accent(seg(mapIn, 0.05, 0.2)) * (1 - rise);
    hub.visible = hubRing.visible = hubK > 0;
    hub.scale.setScalar(Math.max(0.001, hubK));
    hubRing.scale.setScalar(Math.max(0.001, hubK * (1 + (reduced ? 0 : 0.12 * Math.sin(time * 3)) + st.kick * 0.3)));
    labHub.anchor.copy(rio).setX(rio.x + 0.22);
    labHub.show = hubK;
    let teamN = 1;
    team.forEach((n, k) => {
      const want = n.big ? st.teamK : 1;
      const order = n.big ? 4 + (k - 4) * 0.5 : k;
      const t = ease.accent(seg(mapIn, 0.3 + order * 0.045, 0.16)) * want;
      n.on = t;
      if (t > 0.5) teamN++;
      // remoto: cada um onde está; no local: todos convergem para perto da direção
      const conv = ease.accent(st.teamK);
      const x = lerp(n.far[0], n.near[0], conv), z = lerp(n.far[1], n.near[1], conv);
      const up = rise * 1.6;
      n.mesh.visible = t > 0.01 && rise < 0.999;
      n.mesh.position.set(x, 0.014 + up, z);
      n.mesh.scale.setScalar(Math.max(0.001, t * (1 - rise * 0.6)));
      n.arc.visible = n.mesh.visible && t > 0.05;
      if (n.arc.visible) {
        const mx = (x + rio.x) / 2, mz = (z + rio.z) / 2;
        const dx = rio.x - x, dz = rio.z - z;
        const bend = 0.18;
        for (let j = 0; j < 24; j++) {
          const s = j / 23, w = 4 * s * (1 - s);
          arcPts[j * 2] = lerp(x, rio.x, s) + -dz * bend * w + (mx - mx);
          arcPts[j * 2 + 1] = lerp(z, rio.z, s) + dx * bend * w + (mz - mz);
        }
        setRibbon(n.arcGeo, arcPts, 0.016, 0.01);
        reveal(n.arcGeo, t * (1 - rise));
      }
      n.lab.anchor.set(x + 0.12, 0.02 + up, z);
      n.lab.show = t * (1 - rise) * seg(mapIn, 0.35, 0.1) * (1 - seg(conv, 0.2, 0.3));   // juntos no local, os nomes ficam na legenda
    });
    const count = Math.round(lerp(1, teamN, seg(mapIn, 0.25, 0.5)));
    const showCount = mapIn > 0.15 && rise < 0.6;
    if (count !== st.count || teamN !== lastTeam || showCount !== st.showCount) { st.count = count; lastTeam = teamN; st.showCount = showCount; onTeam?.({ count, total: teamN, show: showCount }); }

    /* 04 */
    const delIn = clamp((u - 2.55) / 0.4, 0, 1);
    const on = deliverOn();
    const list = screens.filter((s) => on.has(s.d.id));
    const n = list.length;
    const offX = lay.mobile ? 0 : 1.0;                       // desktop: a legenda ocupa a esquerda do palco
    // celular: duas fileiras (a de trás mais alta); desktop: uma fileira em arco
    const rows = lay.mobile && n > 4 ? [list.slice(0, Math.ceil(n / 2)), list.slice(Math.ceil(n / 2))] : [list];
    screens.forEach((s) => { if (!on.has(s.d.id)) { s.on += (0 - s.on) * Math.min(1, dt * 8); s.g.visible = s.on > 0.01 && delIn > 0; } });
    let k = 0;
    rows.forEach((row, ri) => {
      let tw = 0; row.forEach((s) => { tw += s.w + 0.22; });
      const fit = Math.min(1, (lay.mobile ? 4.4 : 7.6) / Math.max(1, tw));
      tw *= fit;
      let x = -tw / 2 + offX;
      const zRow = ri ? -1.9 : -0.6, yRow = ri ? 1.05 : 0;
      row.forEach((s) => {
        const tk = ease.accent(seg(delIn, (k / Math.max(1, n)) * 0.5, 0.35));
        s.on += (tk - s.on) * (reduced ? 1 : Math.min(1, dt * 10));
        const cx = x + (s.w * fit) / 2; x += (s.w + 0.22) * fit;
        s.g.scale.setScalar(fit);
        const arc = (cx - offX) / Math.max(1, tw / 2);
        s.g.visible = s.on > 0.01;
        s.g.position.set(cx, yRow + lerp(-s.h - yRow, (s.h * fit) / 2 + 0.25, s.on) + (reduced ? 0 : Math.sin(time * 1.4 + k) * 0.01), zRow - arc * arc * 0.9);
        s.g.rotation.y = -arc * 0.32;
        s.lab.anchor.set(s.g.position.x, s.g.position.y + (s.h * fit) / 2 + 0.12, s.g.position.z);
        s.lab.show = s.on * seg(delIn, 0.2, 0.2);
        k++;
      });
    });
    screens.forEach((s) => { if (!on.has(s.d.id)) s.lab.show = 0; });
    const prem = ease.accent(seg(delIn, 0.72, 0.22));
    premiere.visible = prem > 0.01;
    const premY = lay.mobile && n > 4 ? 2.85 : 1.95;
    premiere.position.set(offX, lerp(-0.6, premY, prem), lay.mobile ? -2.6 : -1.6);
    premiere.scale.setScalar(Math.max(0.001, prem * (1 + st.kick * 0.04)));
    labPremiere.anchor.set(offX, premiere.position.y + 0.62, premiere.position.z);
    labPremiere.show = prem;

    /* rótulos */
    labels.forEach((l) => {
      let show = l.show;
      if (show > 0.01) { engine.project(l.anchor, pxo); if (!pxo.visible) show = 0; }
      l.el.style.opacity = show.toFixed(3);
      l.el.classList.toggle('is-red', l.red);
      if (show > 0.01) l.el.style.transform = `translate3d(${pxo.x.toFixed(1)}px, ${pxo.y.toFixed(1)}px, 0)`;
    });

    const step = clamp(Math.round(u), 0, 3);
    onTick?.({ u, step, time });
  };

  return {
    setWho(v) { st.who = v; st.kick = 1; },
    setScale(v) { st.scale = v; st.kick = 1; },
    dispose() { document.removeEventListener('plm:lang', setLabelsLang); rig.dispose?.(); },
    onLang: setLabelsLang,
  };
}
