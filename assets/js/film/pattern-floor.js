/**
 * Filme — o pattern da marca impresso no piso do estúdio.
 * Todos os traços numa geometria só (1 draw call). Cada traço tem uma janela visível [a, b] em metros ao
 * longo do próprio caminho, lida no shader de uma DataTexture (1 texel por traço): animar = atualizar
 * ~170 texels por quadro, sem refazer geometria. Fora da janela o fragmento é descartado, e a borda da
 * janela vira tampa redonda (o traço recua pelo próprio caminho, como o pattern original, de pontas boleadas).
 *   nível alto  meia-cana em relevo (5 vértices na seção), normais suaves: parece impresso em relevo no piso
 *   nível médio fita plana (2 vértices), metade dos traços
 */
import { PATTERN } from './pattern-data.js';

/** mapeia o pattern (x ∈ [0, w], y ∈ [0, h], lado maior = 1) para o piso: largura `size` m, centro (cx, cz) */
export function patternStrokes({ size = 13, cx = 0, cz = 0, keep = 1 } = {}) {
  const out = [];
  PATTERN.strokes.forEach((s, i) => {
    if (keep < 1 && (i * 0.618034) % 1 > keep) return;     // amostra estável (mesmos traços a cada carga)
    const n = s.length / 2;
    const pts = new Float32Array(n * 2);
    const len = new Float32Array(n);
    let L = 0, sx = 0, sz = 0;
    for (let k = 0; k < n; k++) {
      const x = cx + (s[k * 2] - PATTERN.w / 2) * size;
      const z = cz + (s[k * 2 + 1] - PATTERN.h / 2) * size;
      pts[k * 2] = x; pts[k * 2 + 1] = z;
      if (k) L += Math.hypot(x - pts[k * 2 - 2], z - pts[k * 2 - 1]);
      len[k] = L; sx += x; sz += z;
    }
    out.push({ id: out.length, src: i, pts, len, L, c: [sx / n, sz / n] });
  });
  return { strokes: out, width: PATTERN.width * size, size, depth: PATTERN.h * size, cx, cz };
}

/** ponto a uma distância d (m) ao longo do traço */
export function pointAt(st, d, out = [0, 0]) {
  const { pts, len, L } = st;
  const n = len.length;
  if (d <= 0) { out[0] = pts[0]; out[1] = pts[1]; return out; }
  if (d >= L) { out[0] = pts[n * 2 - 2]; out[1] = pts[n * 2 - 1]; return out; }
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] < d) lo = m; else hi = m; }
  const f = (d - len[lo]) / Math.max(1e-6, len[hi] - len[lo]);
  out[0] = pts[lo * 2] + (pts[hi * 2] - pts[lo * 2]) * f;
  out[1] = pts[lo * 2 + 1] + (pts[hi * 2 + 1] - pts[lo * 2 + 1]) * f;
  return out;
}

export function createPatternFloor(engine, { size = 13, cx = 0, cz = 0, color = 0xe7e3dc, red = 0xe8452a, y = 0.0 } = {}) {
  const { THREE } = engine;
  const hi = engine.tier >= 2;
  const data = patternStrokes({ size, cx, cz, keep: hi ? 1 : 0.55 });
  const { strokes, width } = data;
  const r = width / 2;
  const relief = hi ? r * 0.16 : 0;                        // altura da meia-cana (m)
  const across = hi ? [-1, -0.7, -0.35, 0, 0.35, 0.7, 1] : [-1, 1];

  const pos = [], nor = [], aS = [], aL = [], aX = [], idx = [];
  let base = 0;
  strokes.forEach((st) => {
    const { pts, len, L } = st;
    const n = len.length;
    // polilinha com extensão de meia espessura nas pontas (onde a tampa redonda é desenhada)
    const P = [], D = [];
    const tan = (k) => {
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
      const tx = pts[b * 2] - pts[a * 2], tz = pts[b * 2 + 1] - pts[a * 2 + 1];
      const l = Math.hypot(tx, tz) || 1;
      return [tx / l, tz / l];
    };
    const t0 = tan(0), t1 = tan(n - 1);
    P.push([pts[0] - t0[0] * r, pts[1] - t0[1] * r]); D.push(-r);
    for (let k = 0; k < n; k++) { P.push([pts[k * 2], pts[k * 2 + 1]]); D.push(len[k]); }
    P.push([pts[n * 2 - 2] + t1[0] * r, pts[n * 2 - 1] + t1[1] * r]); D.push(L + r);
    const m = P.length;
    for (let k = 0; k < m; k++) {
      const a = P[Math.max(0, k - 1)], b = P[Math.min(m - 1, k + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const nx = -tz, nz = tx;                               // lateral
      for (const s of across) {
        const c = Math.min(0.985, Math.abs(s));
        const hgt = relief * Math.sqrt(1 - c * c);
        const slope = relief ? (relief * c) / (r * Math.sqrt(1 - c * c)) * Math.sign(s) : 0;
        const vx = nx * slope, vz = nz * slope, vy = 1;
        const vl = Math.hypot(vx, vy, vz);
        pos.push(P[k][0] + nx * s * r, y + 0.006 + hgt, P[k][1] + nz * s * r);
        nor.push(vx / vl, vy / vl, vz / vl);
        aS.push(st.id); aL.push(D[k]); aX.push(s);
      }
    }
    const A = across.length;
    for (let k = 0; k < m - 1; k++) for (let j = 0; j < A - 1; j++) {
      const p = base + k * A + j, q = p + A;
      idx.push(p, p + 1, q, p + 1, q + 1, q);   // face para cima (+y)
    }
    base += m * A;
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aL', new THREE.Float32BufferAttribute(aL, 1));
  g.setAttribute('aX', new THREE.Float32BufferAttribute(aX, 1));
  g.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();

  // janela por traço: (a, b, vermelho, -)
  const N = strokes.length;
  const win = new Float32Array(N * 4);
  strokes.forEach((st, i) => { win[i * 4] = 0; win[i * 4 + 1] = st.L; });
  const tex = new THREE.DataTexture(win, N, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;

  const uniforms = { uWin: { value: tex }, uCount: { value: N }, uR: { value: r }, uRed: { value: new THREE.Color(red) } };
  const mat = new THREE.MeshStandardMaterial({ color, roughness: hi ? 0.5 : 0.62, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, transparent: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aS; attribute float aL; attribute float aX;\nvarying float vS; varying float vL; varying float vX;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vL = aL; vX = aX;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uWin; uniform float uCount; uniform float uR; uniform vec3 uRed;\nvarying float vS; varying float vL; varying float vX;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 wv = texture2D(uWin, vec2((floor(vS + 0.5) + 0.5) / uCount, 0.5));
        if (wv.y < wv.x) discard;
        float over = max(wv.x - vL, vL - wv.y);
        float ax = vX * uR;
        if (over > 0.0 && over * over + ax * ax > uR * uR) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, uRed, wv.z);`);
  };
  mat.customProgramCacheKey = () => 'plm-pattern-floor';
  mat.userData.uniforms = uniforms;

  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = hi;
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;

  return {
    mesh, mat, data, strokes, width, r,
    /** janela do traço i (metros ao longo do traço); a > b esconde; red ∈ [0, 1] */
    set(i, a, b, redK = 0) { const o = i * 4; win[o] = a; win[o + 1] = b; win[o + 2] = redK; },
    commit() { tex.needsUpdate = true; },
    dispose() { g.dispose(); mat.dispose(); tex.dispose(); },
  };
}
