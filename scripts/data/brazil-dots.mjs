#!/usr/bin/env node
/**
 * Gera assets/js/film/brazil-dots.js — o Brasil em pontos (grade regular), para o mapa do Processo.
 * Fonte: Natural Earth 1:50m admin 0 countries (domínio público). Sem dependências: ponto-no-polígono puro.
 *
 *   curl -L -o /tmp/ne50.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
 *   node scripts/data/brazil-dots.mjs /tmp/ne50.geojson [passo_em_graus=0.75]
 *
 * Saída: coordenadas projetadas (equiretangular com correção de cos(lat) no centro), normalizadas para que a
 * maior dimensão seja 1, centradas em (0,0); x → leste, y → sul (como no piso: +z para a câmera). Int16 × 1/10000.
 * Também exporta RIO (posição do estúdio) no mesmo espaço.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [src, stepArg] = process.argv.slice(2);
if (!src) { console.error('uso: node scripts/data/brazil-dots.mjs <ne_50m_admin_0_countries.geojson> [passo]'); process.exit(1); }
const STEP = Number(stepArg) || 0.75;

const gj = JSON.parse(fs.readFileSync(src, 'utf8'));
const br = gj.features.find((f) => f.properties.ISO_A3 === 'BRA' || f.properties.ADM0_A3 === 'BRA');
if (!br) { console.error('Brasil não encontrado no arquivo'); process.exit(1); }
const polys = br.geometry.type === 'Polygon' ? [br.geometry.coordinates] : br.geometry.coordinates;

function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inBrazil = (lon, lat) => polys.some((rings) => inRing(lon, lat, rings[0]) && !rings.slice(1).some((h) => inRing(lon, lat, h)));

let minLon = 180, maxLon = -180, minLat = 90, maxLat = -90;
for (const rings of polys) for (const [lon, lat] of rings[0]) {
  minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon); minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
}
const lat0 = (minLat + maxLat) / 2;
const kx = Math.cos((lat0 * Math.PI) / 180);
const proj = (lon, lat) => [lon * kx, -lat];

// grade regular no espaço projetado (pontos com a mesma distância na tela)
const pts = [];
const [x0, y0] = proj(minLon, maxLat), [x1, y1] = proj(maxLon, minLat);
for (let y = y0; y <= y1; y += STEP) for (let x = x0; x <= x1; x += STEP) {
  const lon = x / kx, lat = -y;
  if (inBrazil(lon, lat)) pts.push([x, y]);
}
const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, span = Math.max(x1 - x0, y1 - y0);
const norm = ([x, y]) => [(x - cx) / span, (y - cy) / span];
const q = (v) => Math.round(v * 10000);
const flat = pts.map(norm).flatMap(([x, y]) => [q(x), q(y)]);
const rio = norm(proj(-43.1729, -22.9068)).map((v) => +(v.toFixed(4)));

const out = `/** Brasil em pontos — gerado por scripts/data/brazil-dots.mjs a partir do Natural Earth 1:50m (domínio público). Não editar à mão. */
/** ${pts.length} pontos, passo ${STEP}°, x → leste, y → sul, maior dimensão = 1, centro (0,0); valores × 1/10000 */
export const BRAZIL_DOTS = new Int16Array([${flat.join(',')}]);
export const BRAZIL_STEP = ${(STEP / span).toFixed(5)};
/** Rio de Janeiro (o estúdio) no mesmo espaço */
export const RIO = [${rio.join(', ')}];
`;
const dst = path.join(ROOT, 'assets/js/film/brazil-dots.js');
fs.writeFileSync(dst, out);
console.log(`${pts.length} pontos → ${path.relative(ROOT, dst)} (${(out.length / 1024).toFixed(1)} KB)`);
