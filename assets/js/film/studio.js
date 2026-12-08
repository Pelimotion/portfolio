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
  const a = g.attributes.position.array;
  const n = a.length / 3;
  const map = new Map();
  const verts = [];
  const idx = new Uint32Array(n);
  // chave numérica (coords quantizadas em 1/50 px, deslocadas para 17 bits cada) — bem mais rápido que string
  for (let i = 0; i < n; i++) {
    const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
    const k = ((Math.round(x * 50) + 65536) * 131072 + (Math.round(y * 50) + 65536)) * 131072 + (Math.round(z * 50) + 65536);
    let j = map.get(k);
    if (j === undefined) { j = verts.length / 3; map.set(k, j); verts.push(x, y, z); }
    idx[i] = j;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeVertexNormals();
  g.dispose();
  return out;
}

/** símbolo extrudado: pivô na base, espessura apoiada no chão (unidades do path; escale por K) */
const geoCache = new Map();
export function markGeometry(THREE, { curveSegments = 16, bevelSegments = 10 } = {}) {
  // hero e Processo usam o mesmo volume: monta uma vez só (extrusão + normais custam ~100 ms num celular médio)
  const ck = `${curveSegments}/${bevelSegments}`;
  if (geoCache.has(ck)) return geoCache.get(ck);
  const depthPx = MARK_DEPTH * MARK.w;
  const bevel = 7;
  const geo = smoothNormals(THREE, new THREE.ExtrudeGeometry(markShape(THREE), {
    depth: depthPx, curveSegments, bevelEnabled: true, bevelThickness: bevel, bevelSize: 5, bevelSegments,
  }));
  geo.translate(0, MARK.h / 2, bevel);
  geoCache.set(ck, geo);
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
  const uv = [];
  let run = 0;
  prof.forEach(([y, z], j) => {
    if (j) run += Math.hypot(y - prof[j - 1][0], z - prof[j - 1][1]);
    pos.push(-width / 2, y, z, width / 2, y, z);
    uv.push(0, run, width, run);            // UV em metros: as texturas definem a própria escala
  });
  const idx = [];
  for (let j = 0; j < prof.length - 1; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ── superfícies ── */
const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** piso de estúdio: grão fino (bump, repetível) + manchas largas de rugosidade (piso pintado, gasto) */
function floorMaps(THREE, maxAniso) {
  const r = rand(11);
  // grão: ruído branco suavizado, 256² — repetível por construção
  const g = document.createElement('canvas'); g.width = g.height = 256;
  const gx = g.getContext('2d');
  const img = gx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const v = 118 + r() * 20; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  gx.putImageData(img, 0, 0);
  const grain = new THREE.CanvasTexture(g);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(1 / 0.9, 1 / 0.9);        // ~0,9 m por ladrilho de ruído
  grain.anisotropy = maxAniso;
  // manchas: manchas suaves sobrepostas, 512² — repetível (desenha cada mancha nos 9 vizinhos)
  const m = document.createElement('canvas'); m.width = m.height = 512;
  const mx = m.getContext('2d');
  mx.fillStyle = '#9a9a9a'; mx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    const x = r() * 512, y = r() * 512, rad = 18 + r() * 90, a = 0.04 + r() * 0.07;
    const light = r() > 0.5;
    for (let ox = -512; ox <= 512; ox += 512) for (let oy = -512; oy <= 512; oy += 512) {
      const gr = mx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(128,128,128,0)');
      mx.fillStyle = gr; mx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  const mottle = new THREE.CanvasTexture(m);
  mottle.wrapS = mottle.wrapT = THREE.RepeatWrapping;
  mottle.repeat.set(1 / 7, 1 / 7);           // manchas de ~1–3 m
  mottle.anisotropy = maxAniso;
  return { grain, mottle };
}

/** textura de sombra de contato / luz rebatida: disco elíptico com queda suave */
let blobTex = null;
export function softBlob(THREE) {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}
/** plano no chão (y≈0) com a textura suave: sombra de contato (preta) ou luz rebatida (aditiva) */
export function floorBlob(THREE, { additive = false, color = 0x000000, opacity = 0.5 } = {}) {
  const mat = new THREE.MeshBasicMaterial({
    map: softBlob(THREE), color, transparent: true, opacity, depthWrite: false, toneMapped: !additive,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -6,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.003;
  m.renderOrder = 2;
  return m;
}

/** monta o estúdio na cena e devolve os controles de luz/tema */
export function buildStudio(engine, { shadowSize } = {}) {
  const { THREE, scene, renderer } = engine;
  const maps = floorMaps(THREE, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const stageMat = new THREE.MeshStandardMaterial({
    color: PALETTE.dark.cyc, roughness: 1, metalness: 0,
    roughnessMap: maps.mottle, bumpMap: maps.grain, bumpScale: 0.35,
  });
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

  // shaders: compilados em paralelo por engine.start() (compileAsync), depois de montada a cena inteira

  const read = () => document.documentElement.getAttribute('data-theme') === 'light';
  rig.setTheme(read());
  const mo = new MutationObserver(() => rig.setTheme(read()));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  rig.dispose = () => mo.disconnect();
  return rig;
}
