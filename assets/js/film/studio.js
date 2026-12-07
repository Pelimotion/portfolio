/**
 * Filme — peças e rig do estúdio, compartilhados por hero e Processo.
 * Ciclorama (piso que curva em parede), refletor principal com sombra macia, contraluz, lanterna do
 * cursor e dois temas (escuro = estúdio de cinema, claro = cyc branco com objeto laqueado preto).
 */
import { clamp } from '../motion.js';
import { markShape, MARK_DEPTH } from './targets.js';
import { MARK } from '../mark.js';

export const S = 3.2;                       // largura do símbolo no mundo (≈ metros)
export const H = (S * MARK.h) / MARK.w;     // altura do símbolo
export const K = S / MARK.w;                // px do path → mundo
export const RED = 0xe8452a;

export const PALETTE = {
  dark: { bg: 0x0b0b0b, cyc: 0x1d1c1a, body: 0xe7e3dc, ink: 0xe7e3dc, panel: 0x141413, env: 0.35, hemi: 0.12, key: 6.2, rim: 2.2, exposure: 1.0, torch: 4.2 },
  light: { bg: 0xd9d5ce, cyc: 0xcfcac2, body: 0x161514, ink: 0x161514, panel: 0xe9e6e0, env: 0.5, hemi: 0.5, key: 3.6, rim: 0.7, exposure: 1.12, torch: 0 },
};

/** fita plana sobre o chão a partir de uma polilinha [x, z]; revelada por drawRange (trim path) */
export function ribbon(THREE, pts, width, y = 0.004) {
  const n = pts.length;
  const pos = new Float32Array(n * 6);
  const nor = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = -tz * width * 0.5, nz = tx * width * 0.5;
    pos.set([pts[i][0] + nx, y, pts[i][1] + nz, pts[i][0] - nx, y, pts[i][1] - nz], i * 6);
    nor.set([0, 1, 0, 0, 1, 0], i * 6);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData.segments = n - 1;
  return g;
}
export const reveal = (g, f) => g.setDrawRange(0, Math.round(clamp(f, 0, 1) * g.userData.segments) * 6);

/** funde vértices coincidentes e recalcula normais suaves (a extrusão vem facetada) */
export function smoothNormals(THREE, g) {
  const p = g.attributes.position;
  const map = new Map();
  const verts = [];
  const idx = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = `${Math.round(x * 50)},${Math.round(y * 50)},${Math.round(z * 50)}`;
    let j = map.get(k);
    if (j === undefined) { j = verts.length / 3; map.set(k, j); verts.push(x, y, z); }
    idx.push(j);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  g.dispose();
  return out;
}

/** símbolo extrudado: pivô na base, espessura apoiada no chão (unidades do path; escale por K) */
export function markGeometry(THREE, { curveSegments = 16, bevelSegments = 10 } = {}) {
  const depthPx = MARK_DEPTH * MARK.w;
  const bevel = 7;
  const geo = smoothNormals(THREE, new THREE.ExtrudeGeometry(markShape(THREE), {
    depth: depthPx, curveSegments, bevelEnabled: true, bevelThickness: bevel, bevelSize: 5, bevelSegments,
  }));
  geo.translate(0, MARK.h / 2, bevel);
  return geo;
}

/** símbolo plano (storyboard) */
export function markFlatGeometry(THREE) {
  const g = new THREE.ShapeGeometry(markShape(THREE), 14);
  g.translate(0, 0, 0);
  return g;
}

/** ciclorama: piso que curva suavemente em parede (fundo infinito de estúdio) */
export function cycloramaGeometry(THREE, { width = 90, front = 18, back = -5, radius = 6, height = 26 } = {}) {
  const prof = [];
  for (let i = 0; i <= 40; i++) prof.push([0, front + ((back - front) * i) / 40]);
  for (let i = 1; i <= 36; i++) { const a = (i / 36) * Math.PI / 2; prof.push([radius * (1 - Math.cos(a)), back - radius * Math.sin(a)]); }
  for (let i = 1; i <= 10; i++) prof.push([radius + ((height - radius) * i) / 10, back - radius]);
  const pos = [];
  prof.forEach(([y, z]) => pos.push(-width / 2, y, z, width / 2, y, z));
  const idx = [];
  for (let j = 0; j < prof.length - 1; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** monta o estúdio na cena e devolve os controles de luz/tema */
export function buildStudio(engine, { shadowSize } = {}) {
  const { THREE, scene, renderer } = engine;
  const stageMat = new THREE.MeshStandardMaterial({ color: PALETTE.dark.cyc, roughness: 0.78, metalness: 0 });
  const cyc = new THREE.Mesh(cycloramaGeometry(THREE), stageMat);
  cyc.receiveShadow = true;
  scene.add(cyc);

  const hemi = new THREE.HemisphereLight(0xf4efe8, 0x0b0b0b, 0.12);
  scene.add(hemi);

  const key = new THREE.SpotLight(0xfff3e8, 0, 0, 0.4, 1, 0);
  key.castShadow = true;
  const sm = shadowSize || (engine.tier >= 2 ? 2048 : 1024);
  key.shadow.mapSize.set(sm, sm);
  key.shadow.radius = 9;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 30;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xdfe6ff, 0);
  rim.position.set(3, 5, -7);
  scene.add(rim, rim.target);

  const torch = new THREE.SpotLight(0xffeedd, 0, 0, 0.2, 1, 0);
  scene.add(torch, torch.target);

  const rig = {
    stageMat, cyc, hemi, key, rim, torch,
    light: false,
    pal: PALETTE.dark,
    /** aplica a paleta do tema; objetos do filme leem rig.pal para suas cores */
    setTheme(light) {
      rig.light = light;
      rig.pal = light ? PALETTE.light : PALETTE.dark;
      stageMat.color.setHex(rig.pal.cyc);
      hemi.groundColor.setHex(light ? 0xcfcac2 : 0x0b0b0b);
      engine.setBackground(rig.pal.bg);
      engine.scene.environmentIntensity = rig.pal.env;
      engine.renderer.toneMappingExposure = rig.pal.exposure;
      rig.onTheme?.(rig.pal, light);
    },
    onTheme: null,
  };

  // pré-aquecimento de shaders (evita engasgo no primeiro uso)
  key.intensity = rim.intensity = torch.intensity = 1;
  renderer.compile(scene, engine.camera);
  key.intensity = rim.intensity = torch.intensity = 0;

  const read = () => document.documentElement.getAttribute('data-theme') === 'light';
  rig.setTheme(read());
  const mo = new MutationObserver(() => rig.setTheme(read()));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  rig.dispose = () => mo.disconnect();
  return rig;
}
