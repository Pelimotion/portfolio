/**
 * Fase 1 — sobe as capas exportadas para a Bunny com nome versionado (nunca sobrescreve).
 *   node scripts/media/upload-covers.mjs <pasta-export> <versão, ex.: v1>
 * Lê BUNNY_API_KEY do .env (nunca imprime). Para cada projeto sobe <arquivo>_cover-<v>{,-720}.{jpg,webp}
 * e confere HEAD 200 + Content-Type na Pull Zone.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS, CDN } from './frame-candidates.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split('\n')
  .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const KEY = env.BUNNY_API_KEY;
const ZONE = env.BUNNY_STORAGE_ZONE || 'pelimotion-portfolio';
if (!KEY) throw new Error('BUNNY_API_KEY ausente no .env');

const [dir, ver] = process.argv.slice(2);
if (!dir || !/^v\d+$/.test(ver || '')) throw new Error('uso: upload-covers.mjs <pasta> v1');
const SLUG_TO_KEY = { suzano: 'suzano', bmw: 'bmw', colcci: 'colcci', eqi: 'eqi', funky: 'funky', isla: 'isla', playa: 'playa' };
const TYPES = { jpg: 'image/jpeg', webp: 'image/webp' };

for (const [slug, key] of Object.entries(SLUG_TO_KEY)) {
  const base = PROJECTS[key].file;   // já url-encoded
  for (const size of ['', '-720']) for (const ext of ['jpg', 'webp']) {
    const local = path.join(dir, `${slug}${size}.${ext}`);
    if (!fs.existsSync(local)) { console.log('falta', local); continue; }
    const remote = `${base}_cover-${ver}${size}.${ext}`;
    const head = await fetch(CDN + remote, { method: 'HEAD' });
    if (head.ok) { console.log('já existe (não sobrescrevo):', decodeURIComponent(remote)); continue; }
    const put = await fetch(`https://storage.bunnycdn.com/${ZONE}/${remote}`, {
      method: 'PUT', headers: { AccessKey: KEY, 'Content-Type': TYPES[ext] }, body: fs.readFileSync(local),
    });
    if (!put.ok) { console.log('ERRO', put.status, decodeURIComponent(remote)); continue; }
    const chk = await fetch(CDN + remote, { method: 'HEAD' });
    console.log(chk.status, chk.headers.get('content-type'), decodeURIComponent(remote));
  }
}
