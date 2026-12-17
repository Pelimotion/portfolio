/**
 * Filme — o pattern da marca impresso em relevo no piso, desenhado direto do campo de distância (SDF) do
 * original (assets/patterns/pattern01-sdf.webp, gerado por scripts/media/pattern-sdf.py). Forma fiel:
 * uniões fundidas, espessura real, curvas limpas. Um plano, um draw call.
 *
 * O mesmo campo faz as três ações da abertura, sem geometria nova:
 *   afinar     cada traço encolhe para a própria linha de centro (clareiras atrás dos textos; "tinta que seca")
 *   dissolver  fora de um raio que se fecha, os traços afinam até sumir
 *   fundir     dentro do raio, o campo do pattern vira o campo do símbolo PLM (interpolação de SDF):
 *              os traços vizinhos escorrem e se juntam num só gesto, com a mesma espessura
 * O relevo (meia-cana) e as normais saem da distância até a borda.
 */
import { PATTERN_SDF } from './pattern-meta.js';
import { MARK_D, MARK } from '../mark.js';

const SDF_URL = '/assets/patterns/pattern01-sdf.webp';
const MAX_RECTS = 16;

/** EDT 1D (Felzenszwalb & Huttenlocher) — distância² ao ponto "dentro" mais próximo */
function edt1d(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s;
    do { const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0);
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; }
}
function edt(grid, w, h) {
  const INF = 1e20, n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), z = new Float64Array(n + 1);
  const v = new Int32Array(n);
  const out = new Float64Array(w * h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x] ? 0 : INF;
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) out[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = out[y * w + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]);
  }
  return out;
}

/** SDF do símbolo (rasterizado do path), em px da textura, ponto flutuante.
 *  Rasteriza em 2× com anti-serrilhado, desloca a distância pela cobertura (borda subpixel) e reduz 2×2:
 *  com 8 bits e borda binária o relevo saía com degraus ("rugas"). */
export function markSdf({ width = 720, pad = 48, dilate = 0 } = {}) {
  const SS = 2;
  const k = width / (MARK.w + pad * 2);
  const w = width, h = Math.round((MARK.h + pad * 2) * k);
  const W = w * SS, Hh = h * SS, kk = k * SS;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.setTransform(kk, 0, 0, kk, (pad - MARK.x) * kk, (pad - MARK.y) * kk);
  x.fillStyle = '#fff';
  x.fill(new Path2D(MARK_D));
  const px = x.getImageData(0, 0, W, Hh).data;
  const inside = new Uint8Array(W * Hh), outside = new Uint8Array(W * Hh);
  for (let i = 0; i < W * Hh; i++) { const a = px[i * 4 + 3] > 127; inside[i] = a ? 1 : 0; outside[i] = a ? 0 : 1; }
  const dOut = edt(inside, W, Hh);
  const dIn = edt(outside, W, Hh);
  const big = new Float32Array(W * Hh);
  for (let i = 0; i < W * Hh; i++) {
    const a = px[i * 4 + 3] / 255;
    // distância com sinal + correção subpixel pela cobertura do anti-serrilhado
    big[i] = (inside[i] ? -dIn[i] : dOut[i]) + (inside[i] ? 0.5 : -0.5) - (a - 0.5) * 0.9;
  }
  const data = new Uint16Array(w * h);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const i = (y * SS) * W + xx * SS;
    const v = (big[i] + big[i + 1] + big[i + W] + big[i + W + 1]) / (4 * SS) - dilate * k;   // px da textura final
    data[y * w + xx] = toHalf(v);
  }
  return { data, w, h, pxPerUnit: k, rect: { x: MARK.x - pad, y: MARK.y - pad, w: MARK.w + pad * 2, h: MARK.h + pad * 2 } };
}
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function toHalf(v) {
  f32[0] = v; const x = u32[0];
  const sign = (x >> 16) & 0x8000, e = ((x >> 23) & 0xff) - 112, m = x & 0x7fffff;
  if (e <= 0) return sign;
  if (e >= 31) return sign | 0x7bff;
  return sign | (e << 10) | (m >> 13);
}

/**
 * Piso do pattern.
 *   size        largura do pattern (m); centro (cx, cz)
 *   symbol      { x0, z0, x1, z1 } — retângulo do símbolo no piso (m) e sdf (markSdf)
 */
export async function createPatternField(engine, { size = 13, cx = 0, cz = 0, color = 0xe7e3dc, red = 0xe8452a, symbol, relief = 0.42 } = {}) {
  const { THREE } = engine;
  const tex = await new Promise((res, rej) => new THREE.TextureLoader().load(SDF_URL, res, undefined, rej));
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, engine.renderer.capabilities.getMaxAnisotropy());

  const depth = size * PATTERN_SDF.aspect;
  const pxW = size / PATTERN_SDF.w;                         // m por px da textura do pattern
  const half = PATTERN_SDF.half * 1.08 * pxW;               // meia espessura do tubo (m)

  const st = new THREE.DataTexture(symbol.sdf.data, symbol.sdf.w, symbol.sdf.h, THREE.RedFormat, THREE.HalfFloatType);
  st.minFilter = THREE.LinearFilter; st.magFilter = THREE.LinearFilter; st.flipY = false; st.needsUpdate = true;
  const symPx = (symbol.x1 - symbol.x0) / symbol.sdf.w;     // m por px da textura do símbolo

  // plano que cobre o pattern e o símbolo
  const x0 = Math.min(cx - size / 2, symbol.x0), x1 = Math.max(cx + size / 2, symbol.x1);
  const z0 = Math.min(cz - depth / 2, symbol.z0), z1 = Math.max(cz + depth / 2, symbol.z1);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.006, (z0 + z1) / 2);

  const rects = Array.from({ length: MAX_RECTS }, () => new THREE.Vector4(0, 0, 0, 0));
  const u = {
    uPat: { value: tex }, uPatR: { value: new THREE.Vector4(cx - size / 2, cz - depth / 2, size, depth) }, uPatK: { value: (PATTERN_SDF.range / 127) * pxW * 255 },
    uSym: { value: st }, uSymR: { value: new THREE.Vector4(symbol.x0, symbol.z0, symbol.x1 - symbol.x0, symbol.z1 - symbol.z0) }, uSymK: { value: symPx },
    uHalf: { value: half }, uHalfS: { value: symbol.half }, uRelief: { value: relief },
    uRects: { value: rects }, uRectK: { value: new Float32Array(MAX_RECTS) }, uRectN: { value: 0 }, uMargin: { value: 0.32 },
    uC: { value: new THREE.Vector2(0, 0) }, uDiss: { value: 99 }, uDissBand: { value: 1.6 },
    uMorph: { value: 0 }, uMorphR: { value: 3.2 }, uSymOnly: { value: 0 }, uRed: { value: 0 }, uRedC: { value: new THREE.Color(red) }, uFade: { value: 1 },
    // abertura: fora da frente de tinta (raio uInkR a partir de uC) o traço é só a linha de centro (erosão uInkE, m)
    uInkR: { value: 99 }, uInkE: { value: 0 },
    // abertura: o desenho do SVG (.hf-lines) rasterizado no mesmo retângulo do pattern; uLineK = força (0 = sem)
    uLines: { value: null }, uLineK: { value: 0 },
  };

  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWp;
        uniform sampler2D uPat; uniform vec4 uPatR; uniform float uPatK;
        uniform sampler2D uSym; uniform vec4 uSymR; uniform float uSymK;
        uniform float uHalf; uniform float uHalfS; uniform float uRelief;
        uniform vec4 uRects[${MAX_RECTS}]; uniform float uRectK[${MAX_RECTS}]; uniform int uRectN; uniform float uMargin;
        uniform vec2 uC; uniform float uDiss; uniform float uDissBand;
        uniform float uMorph; uniform float uMorphR; uniform float uSymOnly; uniform float uRed; uniform vec3 uRedC; uniform float uFade;
        uniform float uInkR; uniform float uInkE; uniform sampler2D uLines; uniform float uLineK;
        float gK = 1.0;
        float sdBox(vec2 p, vec4 r) { vec2 c = (r.xy + r.zw) * 0.5, e = (r.zw - r.xy) * 0.5; vec2 q = abs(p - c) - e; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
        float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
        // devolve (distância com sinal até a borda, meia espessura local, fator de símbolo)
        vec3 field(vec2 w) {
          vec2 uvP = (w - uPatR.xy) / uPatR.zw;
          float dP = (texture2D(uPat, uvP).r - 0.50196) * uPatK;
          if (uvP.x < 0.0 || uvP.y < 0.0 || uvP.x > 1.0 || uvP.y > 1.0) dP = 1.0;
          float k = 1.0;
          for (int i = 0; i < ${MAX_RECTS}; i++) {
            if (i >= uRectN) break;
            k *= 1.0 - uRectK[i] * (1.0 - smoothstep(0.0, uMargin, sdBox(w, uRects[i])));
          }
          // dissolver: fora do raio, a espessura cai a zero (borda irregular, como tinta secando)
          float r = length(w - uC) + (vnoise(w * 1.7) - 0.5) * uDissBand * 0.5;
          k *= 1.0 - smoothstep(uDiss - uDissBand, uDiss, r);
          gK = k;
          float hP = uHalf * k;
          float dPt = dP + uHalf * 1.45 * (1.0 - k);
          // tinta: a frente sai do lugar do símbolo com borda irregular (papel absorvendo); fora dela, traço fino
          float ri = length(w - uC) + (vnoise(w * 1.3 + 3.0) - 0.5) * 0.9;
          dPt += uInkE * smoothstep(uInkR - 1.3, uInkR, ri);
          vec2 uvS = (w - uSymR.xy) / uSymR.zw;
          float dS = min(texture2D(uSym, uvS).r * uSymK, 0.15);
          if (uvS.x < 0.0 || uvS.y < 0.0 || uvS.x > 1.0 || uvS.y > 1.0) dS = 0.15;
          // fundir: começa perto do símbolo e se espalha (os traços vizinhos escorrem para ele)
          float front = uMorph * uMorphR;
          float rr = length((w - uC) * vec2(0.62, 1.0)) + (vnoise(w * 2.3 + 7.0) - 0.5) * 0.35;
          float km = 1.0 - smoothstep(front - 0.32, front, rr);
          km = max(km, uSymOnly);
          return vec3(mix(dPt, dS, km), mix(hP, uHalfS, km), km);
        }
        float heightAt(vec2 w) {
          vec3 f = field(w);
          float t = clamp(1.0 + f.x / max(f.y, 1e-4), 0.0, 1.0);
          return f.y * uRelief * sqrt(max(0.0, 1.0 - t * t)) * step(f.x, 0.0);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 F = field(vWp.xz);
        float aa = max(fwidth(F.x), 1e-4);
        float cov = (1.0 - smoothstep(-aa, aa, F.x)) * step(1e-4, F.y);
        // abertura: o traço fino do desenho (mesmos paths do SVG), some nas clareiras como o traço do campo
        if (uLineK > 0.0) {
          vec2 uvL = (vWp.xz - uPatR.xy) / uPatR.zw;
          float ln = texture2D(uLines, uvL).r * uLineK * smoothstep(0.78, 0.97, gK) * (1.0 - F.z);
          cov = max(cov, ln);
        }
        if (cov <= 0.001) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, uRedC, uRed * smoothstep(0.4, 0.9, F.z));
        diffuseColor.a *= cov * uFade;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float e = 0.016;
          float hx = heightAt(vWp.xz + vec2(e, 0.0)) - heightAt(vWp.xz - vec2(e, 0.0));
          float hz = heightAt(vWp.xz + vec2(0.0, e)) - heightAt(vWp.xz - vec2(0.0, e));
          vec3 nW = normalize(vec3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e)));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
        }`);
  };
  mat.customProgramCacheKey = () => 'plm-pattern-field';
  mat.userData.u = u;

  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;

  return {
    mesh, mat, u, half, size, depth,
    /** erosão que apaga o traço inteiro (abertura: à frente da tinta só existe o desenho fino) */
    thin: PATTERN_SDF.half * 2.4 * pxW,
    /** clareiras: lista de { x0, z0, x1, z1, k } (m; k = força 0..1) */
    setRects(list) {
      const n = Math.min(MAX_RECTS, list.length);
      for (let i = 0; i < n; i++) { const r = list[i]; rects[i].set(r.x0, r.z0, r.x1, r.z1); u.uRectK.value[i] = r.k; }
      u.uRectN.value = n;
    },
    /** retângulo do símbolo no piso (m) e meia espessura do traço dele */
    setSymbol({ x0, z0, x1, z1, half: hs }) {
      u.uSymR.value.set(x0, z0, x1 - x0, z1 - z0);
      u.uSymK.value = (x1 - x0) / symbol.sdf.w;
      u.uHalfS.value = hs;
    },
    dispose() { g.dispose(); mat.dispose(); tex.dispose(); st.dispose(); },
  };
}
