/**
 * Filme — o gesto tocado: trim path de cor sobre a face do símbolo 3D.
 * Um trecho percorre os traços de caneta do símbolo (mark-centerline.js) em sequência: sai de um traço pela ponta
 * e entra no seguinte, nunca pinta o símbolo inteiro. Pontas redondas como as do próprio símbolo; trechos curtos
 * encolhem em vez de estalar (entra e sai desenhando).
 * Coordenadas do pivô do símbolo (as mesmas do volume: x·S, y·S + H/2, face em z = espessura).
 */
import { MARK_STROKES } from './mark-centerline.js';

export function createMarkTrim(THREE, { S, H, color, clip }) {
  const strokes = [];
  let total = 0;
  for (const a of MARK_STROKES) {
    const n = a.length / 3;
    const p = new Float32Array(n * 2), w = new Float32Array(n), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 2] = a[i * 3] * S; p[i * 2 + 1] = a[i * 3 + 1] * S + H / 2; w[i] = a[i * 3 + 2] * S;
      s[i] = i ? s[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]) : 0;
    }
    strokes.push({ p, w, s, n, A: total, B: total + s[n - 1] });
    total += s[n - 1];
  }

  // fita por traço, com meia largura de folga e uma ponta a mais em cada extremo (onde nasce a tampa redonda)
  const pos = [], aS = [], aL = [], aW = [], aA = [], aB = [], idx = [];
  for (const st of strokes) {
    const { p, w, s, n, A, B } = st;
    const base = pos.length / 3;
    const rows = [];
    for (let i = 0; i < n; i++) rows.push([p[i * 2], p[i * 2 + 1], w[i], A + s[i], i]);
    const tip = (i, j, sign) => {   // ponto estendido pela tangente, a uma meia espessura
      const tx = p[i * 2] - p[j * 2], ty = p[i * 2 + 1] - p[j * 2 + 1], l = Math.hypot(tx, ty) || 1;
      return [p[i * 2] + (tx / l) * w[i] * 1.05, p[i * 2 + 1] + (ty / l) * w[i] * 1.05, w[i], A + s[i] + sign * w[i] * 1.05, i];
    };
    rows.unshift(tip(0, 1, -1));
    rows.push(tip(n - 1, n - 2, 1));
    rows.forEach(([x, y, ww, ss, i], r) => {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      let tx = p[i1 * 2] - p[i0 * 2], ty = p[i1 * 2 + 1] - p[i0 * 2 + 1];
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const half = ww * 1.04;
      for (const side of [1, -1]) {
        pos.push(x - ty * half * side, y + tx * half * side, 0);
        aS.push(ss); aL.push(half * side); aW.push(ww); aA.push(A); aB.push(B);
      }
      if (r) { const k = base + (r - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }   // anti-horário visto de +z (a face do símbolo)
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aL', new THREE.Float32BufferAttribute(aL, 1));
  g.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 1));
  g.setAttribute('aA', new THREE.Float32BufferAttribute(aA, 1));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 1));
  g.setIndex(idx);

  const u = { uHead: { value: 0 }, uTail: { value: 0 }, uTot: { value: total }, uWidth: { value: 0.9 } };
  const mat = new THREE.MeshPhysicalMaterial({
    color, emissive: color, emissiveIntensity: 0.2, roughness: 0.32, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    toneMapped: false,   // a cor da marca sem a dessaturação do tone mapping: o vermelho fica vermelho sobre o branco
    clippingPlanes: clip ? [clip] : [],
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aS; attribute float aL; attribute float aW; attribute float aA; attribute float aB;
        varying float vS; varying float vL; varying float vW; varying float vA; varying float vB;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vS = aS; vL = aL; vW = aW; vA = aA; vB = aB;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uHead; uniform float uTail; uniform float uTot; uniform float uWidth;
        varying float vS; varying float vL; varying float vW; varying float vA; varying float vB;
        // distância à "cápsula" do trecho visível dentro deste traço (o trecho já recortado pelas pontas do traço)
        float trimR(float s, float A, float B) {
          float lo = max(uTail, A), hi = min(uHead, B);
          if (hi <= lo) return 1e4;
          float d = s < lo ? lo - s : (s > hi ? s - hi : 0.0);
          float k = clamp((hi - lo) / (vW * 1.6), 0.0, 1.0);
          return length(vec2(d, vL)) / max(1e-3, sqrt(k));
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float r = min(trimR(vS, vA, vB), trimR(vS - uTot, vA - uTot, vB - uTot));
        float wE = vW * uWidth;
        float aa = max(fwidth(r), 1e-4);
        float cov = 1.0 - smoothstep(wE - aa, wE + aa, r);
        if (cov < 0.01) discard;
        diffuseColor.a *= cov;`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 2;
  mesh.visible = false;

  /** ponto da linha de centro na posição s (0..total, com volta) */
  const pointAt = (s, out) => {
    s = ((s % total) + total) % total;
    const st = strokes.find((k) => s <= k.B) || strokes[strokes.length - 1];
    const l = s - st.A;
    let i = 1;
    while (i < st.n - 1 && st.s[i] < l) i++;
    const f = Math.min(1, Math.max(0, (l - st.s[i - 1]) / Math.max(1e-6, st.s[i] - st.s[i - 1])));
    return out.set(st.p[(i - 1) * 2] + (st.p[i * 2] - st.p[(i - 1) * 2]) * f, st.p[(i - 1) * 2 + 1] + (st.p[i * 2 + 1] - st.p[(i - 1) * 2 + 1]) * f, 0);
  };

  return {
    mesh, mat, total, pointAt,
    /** head e len em metros do pivô (head sem volta; len ≤ head no 1º percurso) */
    set(head, len) {
      const h = ((head % total) + total) % total;
      u.uHead.value = h; u.uTail.value = h - len;
      mesh.visible = len > 1e-4;
    },
  };
}
