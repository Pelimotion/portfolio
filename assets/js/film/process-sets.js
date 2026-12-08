/**
 * Filme do Processo — "A sala de montagem".
 * O mesmo estúdio do hero, em plano-sequência: a câmera faz um travelling por quatro sets e a
 * rolagem é a agulha. Cada etapa do processo é um set real, com luz que acompanha a câmera.
 *
 *   SET 1  Pesquisa e testes   referências caem no chão; três testes de curva (A linear · B travessia · C elástica)
 *                              correm em pistas; a escolhida ganha a marca vermelha
 *   SET 2  Pré-produção        storyboard de 6 quadros (a marca evolui quadro a quadro) + 4 trilhas
 *                              (roteiro, direção de arte, cronograma, tecnologia) lidas por uma cabeça vermelha
 *   SET 3  Time sob medida     a marca (direção criativa) no centro; o time em órbita. "Grande, no local" abre o anel,
 *                              chama mais gente, um painel de LED e dois refletores
 *   SET 4  Produção e entrega  as entregas em fila, do sistema à experiência no local; acendem conforme o cenário
 */
import { ease, seg, clamp, lerp } from '../motion.js';
import { MARK, MARK_D } from '../mark.js';
import { K, RED, markGeometry, markFlatGeometry, ribbon, reveal, buildStudio } from './studio.js';

export const SET_GAP = 16;
const TAU = Math.PI * 2;
const mulberry = (a) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const ROLES = {
  hub: { pt: 'Direção criativa', en: 'Creative direction' },
  lean: [
    { pt: 'Motion design', en: 'Motion design' }, { pt: '3D / CGI', en: '3D / CGI' },
    { pt: 'Edição', en: 'Editing' }, { pt: 'Som', en: 'Sound' },
  ],
  large: [
    { pt: 'Produção', en: 'Production' }, { pt: 'Captação', en: 'Camera crew' }, { pt: 'Fotografia', en: 'Cinematography' },
    { pt: 'Cenografia', en: 'Set design' }, { pt: 'Técnica LED', en: 'LED tech' }, { pt: 'Operação ao vivo', en: 'Live ops' },
    { pt: 'Pós-produção', en: 'Post-production' },
  ],
};
export const DELIV = [
  { id: 'system', pt: 'Motion system', en: 'Motion system', w: 0.7, h: 0.7 },
  { id: 'kit', pt: 'Media kit', en: 'Media kit', w: 0.62, h: 0.9 },
  { id: 'campaign', pt: 'Campanha', en: 'Campaign', w: 1.0, h: 0.6 },
  { id: 'film', pt: 'Filme e CGI', en: 'Film & CGI', w: 1.1, h: 0.62 },
  { id: 'shoot', pt: 'Captação', en: 'Shoot', w: 0.8, h: 0.56 },
  { id: 'event', pt: 'Eventos', en: 'Events', w: 0.9, h: 0.72 },
  { id: 'led', pt: 'Telões e LED', en: 'Screens & LED', w: 1.3, h: 0.56 },
  { id: 'live', pt: 'Live display', en: 'Live display', w: 1.0, h: 0.56 },
  { id: 'room', pt: 'Salas imersivas', en: 'Immersive rooms', w: 1.2, h: 0.82 },
];
export const BY_WHO = { marca: ['system', 'kit', 'campaign', 'film'], house: ['system', 'kit', 'campaign'], agencia: ['campaign', 'film', 'kit'], produtora: ['film', 'campaign'] };
export const ON_SITE = ['shoot', 'event', 'led', 'live', 'room'];
const TESTS = [
  { k: 'A', pt: 'A · linear', en: 'A · linear', curve: (t) => t },
  { k: 'B', pt: 'B · travessia', en: 'B · transit', curve: (t) => ease.move(t) },
  { k: 'C', pt: 'C · elástica', en: 'C · elastic', curve: (t) => 1 - Math.cos(t * Math.PI * 4.5) * Math.exp(-t * 5) * (1 - t) },
];
const TRACKS = [
  { pt: 'Roteiro', en: 'Script', a: 0, b: 0.42 }, { pt: 'Direção de arte', en: 'Art direction', a: 0.18, b: 0.7 },
  { pt: 'Cronograma', en: 'Schedule', a: 0.05, b: 0.95 }, { pt: 'Tecnologia', en: 'Technology', a: 0.4, b: 0.88 },
];
const FRAMES = [
  { s: 0.26, x: -0.42, z: 0.16, r: -0.5 }, { s: 0.36, x: -0.3, z: 0.1, r: -0.3 }, { s: 0.48, x: -0.14, z: 0.06, r: -0.14 },
  { s: 0.6, x: 0.02, z: 0.02, r: 0 }, { s: 0.68, x: 0.08, z: 0, r: 0 }, { s: 0.68, x: 0.08, z: 0, r: 0 },
];

export function createProcessFilm(engine, { labelRoot, getLang, getU, onTick }) {
  const { THREE, scene, camera } = engine;
  const reduced = engine.reduced;
  const rig = buildStudio(engine, { shadowSize: engine.tier >= 2 ? 2048 : 1024 });
  rig.cyc.position.x = SET_GAP * 1.5;
  rig.cyc.scale.x = 1.3;
  const { key, rim, hemi } = rig;
  const X = [0, 1, 2, 3].map((i) => i * SET_GAP);
  const markGeo = markGeometry(THREE);
  const markFlat = markFlatGeometry(THREE);

  /* ── materiais por tema ── */
  const mats = {
    obj: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.46 }),
    dim: new THREE.MeshStandardMaterial({ color: 0x6b6762, roughness: 0.7 }),
    plate: new THREE.MeshStandardMaterial({ color: 0x24231f, roughness: 0.8 }),
    line: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.7, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }),
    red: new THREE.MeshStandardMaterial({ color: RED, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3 }),
    flat: new THREE.MeshStandardMaterial({ color: 0xe7e3dc, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }),
  };
  rig.onTheme = (p, light) => {
    mats.obj.color.setHex(p.body); mats.obj.roughness = light ? 0.38 : 0.46;
    mats.dim.color.setHex(light ? 0x9a958c : 0x6b6762);
    mats.plate.color.setHex(light ? 0xe9e6e0 : 0x24231f);
    mats.line.color.setHex(p.ink);
    mats.flat.color.setHex(p.ink);
    onThemeSets?.(light);
  };
  let onThemeSets = null;

  /* ── rótulos HTML ── */
  const labels = [];
  const mkLabel = (pt, en, align = 'center') => {
    const el = document.createElement('span');
    el.className = 'pf-label';
    el.dataset.align = align;
    labelRoot.append(el);
    const l = { el, pt, en, anchor: new THREE.Vector3(), show: 0, dim: false, px: {} };
    el.textContent = getLang() === 'en' ? en : pt;
    labels.push(l);
    return l;
  };
  const setLabelsLang = () => labels.forEach((l) => { l.el.textContent = getLang() === 'en' ? l.en : l.pt; });
  document.addEventListener('plm:lang', setLabelsLang);

  const lay = { mobile: false, fit: [1, 1, 1, 1] };
  const st = { who: 'marca', scale: 'remoto', team: 0, kick: 0, time: 0, on: {} };
  DELIV.forEach((d) => { st.on[d.id] = 0; });
  const deliverOn = () => { const s = new Set(BY_WHO[st.who]); if (st.scale === 'local') ON_SITE.forEach((i) => s.add(i)); return s; };

  const dummy = new THREE.Object3D();
  const setGroups = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(); g.position.x = X[i]; scene.add(g); return g; });

  /* ═══════════ SET 1 — Pesquisa e testes ═══════════ */
  const s1 = (() => {
    const g = setGroups[0];
    const N = 26;
    const cardMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const cards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.012, 0.7), cardMat, N);
    cards.castShadow = cards.receiveShadow = true;
    const r = mulberry(7);
    const card = Array.from({ length: N }, (_, i) => {
      const a = r() * TAU, rad = Math.sqrt(r());
      return { ax: Math.cos(a) * rad, az: Math.sin(a) * rad, yaw: r() * TAU, tone: i % 5, stack: Math.floor(r() * 3) };
    });
    const tones = (light) => (light ? [0x161514, 0x3a3835, 0x77736c, 0xb9b4ab, 0xd5d0c7] : [0xe7e3dc, 0xcfcac2, 0xa6a199, 0x7a766f, 0x504d48]);
    const paint = (light) => card.forEach((c, i) => cards.setColorAt(i, new THREE.Color(tones(light)[c.tone])));
    g.add(cards);

    const laneZ = [-1.35, 0, 1.35];
    const lanes = laneZ.map((z) => {
      const geo = ribbon(THREE, [[-3, z], [3, z]], 0.02, 0.005);
      geo.userData.z = z;
      const m = new THREE.Mesh(geo, mats.line); g.add(m);
      return { geo, m };
    });
    const redGeo = ribbon(THREE, [[-3, 0], [3, 0]], 0.05, 0.007);
    const redLane = new THREE.Mesh(redGeo, mats.red); g.add(redLane);
    const marks = TESTS.map(() => { const m = new THREE.Mesh(markGeo, mats.obj); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; });
    const labs = TESTS.map((t) => mkLabel(t.pt, t.en, 'left'));
    const done = mkLabel('Curva escolhida', 'Chosen curve', 'right');

    return {
      theme(light) { paint(light); cards.instanceColor.needsUpdate = true; },
      update(lp, time, vis) {
        const m = lay.mobile;
        const L = m ? 2.0 : 3.0, rx = m ? 2.2 : 3.3, rz = m ? 2.6 : 2.3, zs = m ? 0.8 : 1;
        const gather = ease.move(seg(lp, 0.4, 0.3));
        for (let i = 0; i < N; i++) {
          const c = card[i];
          const ap = ease.enter(seg(lp, (i / N) * 0.32, 0.14));
          const wallX = ((i + 0.5) / N - 0.5) * 2 * rx * 0.95;
          dummy.position.set(lerp(c.ax * rx, wallX, gather), lerp(2.4, 0.007 + c.stack * 0.013, ap) + gather * 0.02, lerp(c.az * rz - 0.3, -rz - 0.2, gather));
          dummy.rotation.set(0, lerp(c.yaw + (1 - ap) * 1.2, 0, gather), 0);
          dummy.scale.setScalar(Math.max(0.0001, (m ? 0.8 : 1) * lerp(1, 0.55, gather) * Math.min(1, ap * 3)));
          dummy.updateMatrix();
          cards.setMatrixAt(i, dummy.matrix);
        }
        cards.instanceMatrix.needsUpdate = true;
        const pick = ease.move(seg(lp, 0.74, 0.18));
        const lanesIn = ease.move(seg(lp, 0.3, 0.2));
        const loop = reduced ? seg(lp, 0.36, 0.38) : ((time % 3.6) / 3.6);
        TESTS.forEach((t, i) => {
          const z = laneZ[i] * zs;
          lanes[i].m.position.set(0, 0, z - laneZ[i]);
          lanes[i].m.scale.x = L / 3;
          reveal(lanes[i].geo, lanesIn);
          const tt = reduced ? loop : seg(loop, 0, 0.6);
          const fade = reduced ? 1 : Math.min(ease.enter(seg(loop, 0, 0.08)), 1 - ease.exit(seg(loop, 0.86, 0.12)));
          const chosen = i === 1;
          const sc = K * 0.26 * lerp(1, chosen ? 1.3 : 0.62, pick) * ease.enter(seg(lp, 0.34, 0.12)) * (0.05 + 0.95 * fade) * (1 + st.kick * 0.1);
          marks[i].scale.set(sc, sc, sc);
          marks[i].position.set(lerp(-L, L, t.curve(tt)) , 0, z);
          marks[i].visible = sc > 0.001;
          labs[i].anchor.set(g.position.x - L, 0.05, z - 0.3);
          labs[i].show = lanesIn * vis; labs[i].dim = pick > 0.5 && !chosen;
        });
        redLane.position.set(0, 0, laneZ[1] * zs); redLane.scale.x = L / 3;
        reveal(redGeo, pick);
        done.anchor.set(g.position.x + L, 0.05, laneZ[1] * zs - 0.34);
        done.show = pick * vis;
      },
      frame: { desk: { p: [0.5, 6.4, 6.4], l: [0, 0, 0.1] }, mob: { p: [0.2, 7.2, 5.6], l: [0, 0, 0.1] }, w: { d: [7.4, 4.6], m: [5.2, 5.0] } },
    };
  })();

  /* ═══════════ SET 2 — Pré-produção ═══════════ */
  const s2 = (() => {
    const g = setGroups[1];
    const frames = FRAMES.map((f) => {
      const grp = new THREE.Group();
      const border = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.012, 0.94), mats.dim); border.receiveShadow = true;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.86), mats.plate); plate.position.y = 0.012; plate.receiveShadow = true; plate.castShadow = true;
      const mk = new THREE.Mesh(markFlat, mats.flat); mk.rotation.x = -Math.PI / 2; mk.position.y = 0.025;
      grp.add(border, plate, mk);
      g.add(grp);
      return { grp, mk };
    });
    const redBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 0.05), mats.red);
    g.add(redBar);
    const trackGeo = (len) => ribbon(THREE, [[-len / 2, 0], [len / 2, 0]], 0.012, 0.005);
    const tracks = TRACKS.map((t) => {
      const lineGeo = trackGeo(1);
      const line = new THREE.Mesh(lineGeo, mats.line);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.035, 0.13), mats.obj); bar.castShadow = true; bar.receiveShadow = true;
      g.add(line, bar);
      const lab = mkLabel(t.pt, t.en, 'left');
      return { t, line, lineGeo, bar, lab };
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.06, 1), mats.red);
    g.add(head);

    return {
      update(lp, time, vis) {
        const m = lay.mobile;
        const cols = m ? [-0.95, 0.95] : [-2.05, 0, 2.05];
        const rowsZ = m ? [-2.7, -1.4, -0.1] : [-1.65, -0.35];
        const fs = m ? 0.62 : 1;
        FRAMES.forEach((f, i) => {
          const fr = frames[i];
          const col = i % cols.length, row = Math.floor(i / cols.length);
          const ap = ease.enter(seg(lp, i * 0.075, 0.22));
          fr.grp.visible = ap > 0.002;
          fr.grp.position.set(cols[col] * (m ? 1 : 1), lerp(-0.12, 0, ap), rowsZ[row]);
          fr.grp.scale.setScalar(fs * (m ? 1.18 : 1) * (0.9 + 0.1 * ap));
          const k = 0.9 / MARK.w * f.s * 1.05;
          fr.mk.scale.set(k * 1.3, k * 1.3, 1);
          fr.mk.position.set(f.x * 0.5, 0.025, f.z * 0.5);
          fr.mk.rotation.z = f.r;
        });
        const last = frames[5].grp;
        redBar.visible = last.visible;
        redBar.position.set(last.position.x, 0.03, last.position.z + 0.52 * fs * (m ? 1.18 : 1));
        redBar.scale.set(ease.move(seg(lp, 0.5, 0.2)) * 1.3 * fs * (m ? 1.18 : 1), 1, 1);
        const len = m ? 3.8 : 6.2, z0 = m ? 1.3 : 1.05, dz = m ? 0.38 : 0.42;
        const hp = seg(lp, 0.5, 0.45);
        tracks.forEach((tr, i) => {
          const z = z0 + dz * i;
          const p = ease.move(seg(lp, 0.4 + i * 0.05, 0.28));
          tr.line.position.set(0, 0, z); tr.line.scale.x = len;
          reveal(tr.lineGeo, ease.move(seg(lp, 0.38 + i * 0.04, 0.2)));
          const a = -len / 2 + tr.t.a * len, b = -len / 2 + lerp(tr.t.a, tr.t.b, p) * len;
          tr.bar.visible = p > 0.002;
          tr.bar.scale.x = Math.max(0.001, b - a);
          tr.bar.position.set((a + b) / 2, 0.02, z);
          tr.lab.anchor.set(g.position.x - len / 2, 0.05, z - 0.19);
          tr.lab.show = ease.move(seg(lp, 0.38 + i * 0.04, 0.2)) * vis * (m ? 0 : 1);
        });
        head.visible = hp > 0.002;
        head.scale.z = dz * 3 + 0.35;
        head.position.set(-len / 2 + hp * len, 0.04, z0 + dz * 1.5);
      },
      frame: { desk: { p: [0, 7.8, 5.6], l: [0, 0, 0.5] }, mob: { p: [0, 9.2, 5.4], l: [0, 0, -0.1] }, w: { d: [7.0, 5.0], m: [4.4, 6.2] } },
    };
  })();

  /* ═══════════ SET 3 — Time sob medida ═══════════ */
  const s3 = (() => {
    const g = setGroups[2];
    const hub = new THREE.Mesh(markGeo, mats.obj); hub.castShadow = true; hub.receiveShadow = true; g.add(hub);
    const ringPts = []; for (let i = 0; i <= 160; i++) ringPts.push([Math.cos((i / 160) * TAU), Math.sin((i / 160) * TAU)]);
    const ringGeo = ribbon(THREE, ringPts, 0.012, 0.005);
    const ring = new THREE.Mesh(ringGeo, mats.line); g.add(ring);
    const hubLab = mkLabel(ROLES.hub.pt, ROLES.hub.en, 'center');
    const total = 1 + ROLES.lean.length + ROLES.large.length;
    const pegGeo = new THREE.CapsuleGeometry(0.14, 0.5, 4, 12);
    const pegs = Array.from({ length: total - 1 }, (_, i) => {
      const role = i < ROLES.lean.length ? ROLES.lean[i] : ROLES.large[i - ROLES.lean.length];
      const mesh = new THREE.Mesh(pegGeo, mats.dim); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
      return { mesh, lab: mkLabel(role.pt, role.en, 'center'), ang: 0, vis: 0 };
    });
    // LED e refletores (entram no cenário "grande, no local")
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x777777, toneMapped: false });
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
    const paintLed = (light) => {
      const x = cv.getContext('2d'); x.fillStyle = light ? '#e9e6e0' : '#101010'; x.fillRect(0, 0, 512, 192);
      const k = 120 / MARK.w; x.setTransform(k, 0, 0, k, 256 - (MARK.x + MARK.w / 2) * k, 96 - (MARK.y + MARK.h / 2) * k);
      x.fillStyle = light ? '#161514' : '#e7e3dc'; x.fill(new Path2D(MARK_D)); x.setTransform(1, 0, 0, 1, 0, 0);
      if (ledTex) ledTex.needsUpdate = true;
    };
    const ledTex = new THREE.CanvasTexture(cv); ledTex.colorSpace = THREE.SRGBColorSpace;
    ledMat.map = ledTex;
    const led = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.08), new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.55, metalness: 0.2 }));
    slab.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 0.94), ledMat); face.position.z = 0.045;
    led.add(slab, face); g.add(led);
    const stands = [-1, 1].map((sx) => {
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 10), mats.dim); pole.position.y = 1.2; pole.castShadow = true;
      const headL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.22), mats.dim); headL.position.y = 2.4; headL.castShadow = true; headL.rotation.x = 0.4;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.5), mats.dim); foot.position.y = 0.01;
      grp.add(pole, headL, foot); grp.userData.sx = sx; g.add(grp); return grp;
    });
    onThemeSets = (light) => { paintLed(light); s1.theme(light); };
    paintLed(false);

    return {
      update(lp, time, vis, dt) {
        const m = lay.mobile;
        st.team += ((st.scale === 'local' ? 1 : 0) - st.team) * (1 - Math.exp(-dt * 3.2));
        const team = reduced ? (st.scale === 'local' ? 1 : 0) : st.team;
        const appear = ease.enter(seg(lp, 0.05, 0.25));
        hub.position.set(0, 0, 0);
        const hs = K * (m ? 0.55 : 0.72) * appear * (1 + st.kick * 0.04);
        hub.scale.set(hs, hs, hs); hub.visible = appear > 0.002;
        hub.rotation.y = Math.sin(time * 0.3) * 0.12 * (reduced ? 0 : 1);
        const rL = m ? 1.95 : 2.4, rF = m ? 2.55 : 3.6;
        const r = lerp(rL, rF, team);
        ring.scale.set(r, 1, r);
        reveal(ringGeo, ease.move(seg(lp, 0.12, 0.3)));
        hubLab.anchor.set(g.position.x, MARK.h * hs + 0.3, 0);
        hubLab.show = appear * vis;
        const lean = ROLES.lean.length;
        const nTeam = lean + team * ROLES.large.length;
        pegs.forEach((p, i) => {
          const isLean = i < lean;
          const grow = isLean ? ease.enter(seg(lp, 0.22 + i * 0.07, 0.2)) : clamp((team - (i - lean) / ROLES.large.length * 0.6 - 0.05) * 2.5, 0, 1);
          const nAll = Math.max(1, Math.round(lerp(lean, lean + ROLES.large.length, team)));
          const slot = isLean ? i : i;
          const ang = (slot / Math.max(1, lerp(lean, lean + ROLES.large.length, team))) * TAU + (reduced ? 0.4 : time * 0.05) + 0.4;
          p.ang += (ang - p.ang) * (reduced ? 1 : 0.2);
          p.mesh.position.set(Math.cos(p.ang) * r, 0.39 * grow, Math.sin(p.ang) * r * 0.92);
          p.mesh.scale.setScalar(Math.max(0.0001, grow));
          p.mesh.visible = grow > 0.002;
          p.lab.anchor.set(g.position.x + p.mesh.position.x, 0.98, p.mesh.position.z);
          p.lab.show = (m ? 0 : grow) * vis;
          void nAll; void nTeam;
        });
        // LED + refletores
        const lw = m ? 3.6 : 6.0, lh = lw * 0.36;
        led.scale.set(lw, lh * ease.move(team), 1);
        led.position.set(0, (lh * ease.move(team)) / 2 + 0.04, -(m ? 3.4 : 4.4));
        led.visible = team > 0.01;
        ledMat.color.setScalar(0.65 + 0.35 * (reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 1.4)));
        stands.forEach((s) => {
          s.position.set(s.userData.sx * (lw / 2 + 0.6), -2.6 * (1 - ease.move(team)), -(m ? 3.4 : 4.4) + 0.5);
          s.visible = team > 0.01;
        });
      },
      frame: { desk: { p: [0.8, 4.4, 6.4], l: [0, 0.6, -0.2] }, mob: { p: [0, 5.6, 7.4], l: [0, 0.3, -0.8] }, w: { d: [7.4, 5.2], m: [5.6, 5.0] } },
    };
  })();

  /* ═══════════ SET 4 — Produção e entrega ═══════════ */
  const s4 = (() => {
    const g = setGroups[3];
    const items = DELIV.map((d) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x24231f, roughness: 0.6 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, 0.05), mat); mesh.castShadow = true; mesh.receiveShadow = true;
      const gm = new THREE.MeshStandardMaterial({ color: 0x161514, roughness: 0.6, transparent: true, opacity: 0 });
      const glyph = new THREE.Mesh(markFlat, gm); glyph.position.z = 0.027;
      const k = (d.w * 0.62) / MARK.w; glyph.scale.set(k, k, 1); glyph.position.y = -MARK.y * 0 ;
      mesh.add(glyph); g.add(mesh);
      return { d, mesh, mat, gm, lab: mkLabel(d.pt, d.en, 'center') };
    });
    const axisGeo = ribbon(THREE, [[-3.2, 0], [3.2, 0]], 0.012, 0.005);
    const axis = new THREE.Mesh(axisGeo, mats.line); g.add(axis);
    const labA = mkLabel('do sistema…', '…from the system', 'left');
    const labB = mkLabel('…à experiência no local', '…to the on-site experience', 'right');
    const colors = { on: new THREE.Color(), off: new THREE.Color(), tmp: new THREE.Color() };
    const palette = (light) => { colors.on.setHex(light ? 0x161514 : 0xe7e3dc); colors.off.setHex(light ? 0xe9e6e0 : 0x2c2b28); };
    palette(false);
    const prevTheme = onThemeSets;
    onThemeSets = (light) => { prevTheme?.(light); palette(light); items.forEach((it) => it.gm.color.setHex(light ? 0xe9e6e0 : 0x161514)); };

    return {
      update(lp, time, vis, dt) {
        const m = lay.mobile;
        const on = deliverOn();
        // posições: fila (desktop) ou três filas (retrato)
        const gap = 0.22, rowGap = m ? 1.8 : 2.6;
        const rows = m ? 3 : 2;
        const perRow = Math.ceil(items.length / rows);
        const sc = m ? 0.78 : 1;
        items.forEach((it, i) => {
          const row = Math.floor(i / perRow), col = i % perRow;
          const rowItems = items.slice(row * perRow, row * perRow + perRow);
          const rowW = rowItems.reduce((a, b) => a + b.d.w * sc, 0) + gap * sc * (rowItems.length - 1);
          let x = -rowW / 2; for (let j = row * perRow; j < i; j++) x += items[j].d.w * sc + gap * sc;
          x += (it.d.w * sc) / 2;
          const target = on.has(it.d.id) ? 1 : 0;
          st.on[it.d.id] += (target - st.on[it.d.id]) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
          const o = st.on[it.d.id];
          const ap = ease.enter(seg(lp, i * 0.055, 0.25));
          it.mesh.visible = ap > 0.002;
          it.mesh.scale.setScalar(sc * (0.92 + 0.08 * ap));
          it.mesh.position.set(x, it.d.h * sc / 2 + 0.03 + o * 0.16 - (1 - ap) * it.d.h, -row * rowGap + o * 0.35);
          colors.tmp.copy(colors.off).lerp(colors.on, o);
          it.mat.color.copy(colors.tmp);
          it.gm.opacity = o * ap;
          it.lab.anchor.set(g.position.x + x, 0.02, -row * rowGap + 0.58 + o * 0.35);
          it.lab.show = ap * vis * (m ? 0 : 1); it.lab.dim = o < 0.5;
        });
        axis.scale.x = m ? 0.6 : 1; axis.position.set(0, 0, 1.15);
        reveal(axisGeo, ease.move(seg(lp, 0.1, 0.5)));
        const ax = m ? 1.9 : 3.0;
        labA.anchor.set(g.position.x - ax, 0.02, 1.5); labB.anchor.set(g.position.x + ax, 0.02, 1.5);
        labA.show = labB.show = ease.move(seg(lp, 0.4, 0.3)) * vis * (m ? 0 : 1);
        void time;
      },
      frame: { desk: { p: [0, 5.4, 6.8], l: [0, 0.3, -1.1] }, mob: { p: [0, 6.4, 6.8], l: [0, 0.2, -1.6] }, w: { d: [6.6, 6.2], m: [4.8, 5.6] } },
    };
  })();

  const sets = [s1, s2, s3, s4];
  rig.onTheme(rig.pal, rig.light);

  /* ── câmera ── */
  const poses = [];
  engine.onResize = (view) => {
    lay.mobile = view.w < 700;
    engine.setShift(0, 0);
    const t = Math.tan((camera.fov * Math.PI) / 360);
    poses.length = 0;
    sets.forEach((s, i) => {
      const f = lay.mobile ? s.frame.mob : s.frame.desk;
      const p = new THREE.Vector3(...f.p), l = new THREE.Vector3(...f.l);
      const d = p.distanceTo(l);
      const aspectEff = view.aspect;
      const [fw, fh] = lay.mobile ? s.frame.w.m : s.frame.w.d;
      const mult = Math.max(1, fw / 2 / (d * t * aspectEff * 0.9), fh / 2 / (d * t * 0.9));
      poses.push({ p: l.clone().add(p.clone().sub(l).multiplyScalar(mult)), l });
    });
  };

  const cp = new THREE.Vector3(), cl = new THREE.Vector3(), fp = new THREE.Vector3();
  const pxo = {};
  let cur = 0;

  let uS = 0;
  engine.update = ({ time, dt, T, pointer }) => {
    const P = rig.pal;
    st.time = time;
    st.kick *= Math.exp(-dt * 6);
    for (let i = 0; i < pointer.clicks.length; i++) st.kick = 1;
    const uT = clamp(getU ? getU() : T * 3, -0.8, 3);
    uS += (uT - uS) * (reduced ? Math.min(1, dt * 6) : 1 - Math.exp(-dt * 4.2));
    if (Math.abs(uT - uS) < 1e-4) uS = uT;
    const u = uS;
    const i = clamp(Math.floor(u), 0, 3);
    const f = clamp(u - i, 0, 1);
    const mv = i < 3 ? ease.move(seg(f, 0.3, 0.4)) : 0;
    const a = poses[i], b = poses[Math.min(3, i + 1)];
    cp.lerpVectors(a.p, b.p, mv).setX(lerp(X[i] + a.p.x, X[Math.min(3, i + 1)] + b.p.x, mv));
    cl.lerpVectors(a.l, b.l, mv).setX(lerp(X[i] + a.l.x, X[Math.min(3, i + 1)] + b.l.x, mv));
    // ao viajar, um leve "swing" lateral dá paralaxe entre os sets
    cp.y += Math.sin(mv * Math.PI) * 0.35;
    cp.x += pointer.sx * 0.45 + (reduced ? 0 : Math.sin(time * 0.21) * 0.04);
    cp.y += pointer.sy * 0.25;
    camera.position.copy(cp);
    camera.lookAt(cl);
    // a névoa acompanha a distância da câmera: no celular ela recua para enquadrar e não pode sumir no escuro
    { const fd = cp.distanceTo(cl); scene.fog.near = Math.max(9, fd * 0.85); scene.fog.far = Math.max(24, fd * 2.2); }

    const camX = cl.x;
    // luz acompanha a câmera; o cursor gira o refletor
    const az = -0.8 + pointer.sx * 0.7;
    const el = 0.95 + pointer.sy * 0.18;
    key.position.set(camX + Math.sin(az) * Math.cos(el) * 12, Math.sin(el) * 12, Math.cos(az) * Math.cos(el) * 9);
    key.target.position.set(camX, 0, 0);
    key.intensity = P.key * 0.95;
    rim.intensity = P.rim * 0.6; rim.position.set(camX + 3, 5, -7); rim.target.position.set(camX, 0, 0);
    hemi.intensity = rig.light ? 0.5 : 0.1;

    sets.forEach((s, k) => {
      const near = Math.abs(camX - X[k]) < SET_GAP * 0.72;
      setGroups[k].visible = near;
      if (!near) { labels.forEach(() => 0); return; }
      const lp = clamp((u - (k - 0.7)) / 1.1, 0, 1);
      const vis = clamp(1 - Math.abs(camX - X[k]) / (SET_GAP * 0.45), 0, 1);
      s.update(lp, time, vis, dt);
    });
    // rótulos dos sets fora de alcance somem
    labels.forEach((l) => {
      const owner = Math.round(l.anchor.x / SET_GAP);
      const inRange = Math.abs(camX - X[clamp(owner, 0, 3)]) < SET_GAP * 0.72;
      let show = inRange ? l.show : 0;
      if (show > 0.01) { engine.project(l.anchor, pxo); if (!pxo.visible) show = 0; }
      l.el.style.opacity = (show * (l.dim ? 0.38 : 1)).toFixed(3);
      if (show > 0.01) l.el.style.transform = `translate3d(${pxo.x.toFixed(1)}px, ${pxo.y.toFixed(1)}px, 0)`;
      l.show = 0;
    });
    // set 1 usa cards fora do domínio da pegada; reduz custo quando a câmera sai
    const stepActive = clamp(Math.round(u), 0, 3);
    if (stepActive !== cur) cur = stepActive;
    onTick?.({ T, u, step: stepActive, f, time });
  };

  return {
    setWho(v) { st.who = v; st.kick = 1; },
    setScale(v) { st.scale = v; st.kick = 1; },
    dispose() { document.removeEventListener('plm:lang', setLabelsLang); rig.dispose?.(); },
    onLang: setLabelsLang,
  };
}
