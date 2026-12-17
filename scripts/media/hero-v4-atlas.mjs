/**
 * Hero v4 ("Uma linha, todas as telas") — atlas de vídeo.
 * Em vez de 12 <video>, dois vídeos-mosaico com os trechos lado a lado: 1 decodificador e 1 textura por
 * atlas; cada célula do filme amostra o seu ladrilho. Todos os trechos têm 4,0 s e fecham o loop sem
 * emenda (fusão de 0,4 s do fim no começo), então os 12 batem juntos.
 *   A  1920×720  — 6 peças 16:9 (640×360, grade 3×2)
 *   B  1920×640  — 4 verticais 9:16 (360×640) + LED 2,2:1 (480×216) + quadrado (420×420)
 * Saída: A/B em 1920 e 1280 de largura (celular), H.264 sem áudio, faststart + pôster JPG do 1º quadro.
 * Sobe para Site/hero-v4/ na Bunny; nunca sobrescreve (HEAD 200 = pula), --force sobe de novo, --dry só gera.
 *   node scripts/media/hero-v4-atlas.mjs [--force] [--dry]
 * TILES é a fonte da verdade; hero-studio-v4.js lê os mesmos retângulos (ATLAS) e o mesmo caso de cada um.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
export const REMOTE_DIR = 'Site/hero-v4/';
export const LOOP = 4.0;
const XF = 0.4;

/** atlas → { w, h, tiles: [nome, master (url-encoded, sem CDN), início (s), x, y, w, h, foco vertical 0..1] } */
export const ATLASES = {
  a: { w: 1920, h: 720, tiles: [
    ['suzano', 'Suzano/SUZANO_RIR_ABETURA_PREVIA3.mp4', 24.0, 0, 0, 640, 360],
    ['bmw', 'BMW/BMW_MY%20APP.mp4', 28.0, 640, 0, 640, 360],
    ['colcci', 'Colcci/AMC_TEXTIL_V02.mp4', 30.0, 1280, 0, 640, 360],
    ['unibrasil', 'UniBrasil/unibrasil_master_1080p.mp4', 2.0, 0, 360, 640, 360],
    ['beleza', 'Beleza%20na%20Web/01%20Vinheta%20de%20Abertura%20Geral.mp4', 17.0, 640, 360, 640, 360],
    ['firedogs', 'Firedogs/FIREDOGS_ROCK_AT_THE_BAR_1080.mp4', 150.0, 1280, 360, 640, 360],
  ] },
  b: { w: 1920, h: 640, tiles: [
    ['eqi', 'EQI/EQI_Making%20Of_Cirque_du_Soleil.mp4', 45.0, 0, 0, 360, 640],
    ['playa', 'Playa/Motion%20Campaign/CHAMADA_CARNAPLAYA_COMECOU.mp4', 3.0, 360, 0, 360, 640],
    ['rio', 'Rio%20Carnaval/RIO_CARNAVAL_APP_RELEASE.mp4', 19.0, 720, 0, 360, 640],
    ['heo', 'HEO/HEO_REBRANDING_720.mp4', 50.0, 1080, 0, 360, 640],
    ['bcmap', 'BC%20Mapping%20Festival/Motion%20Campaign/BC_MAPPING_LED_01.mp4', 0.3, 1440, 0, 480, 216],
    ['surf', 'Playa/MANIFESTO/SURFISTA_VIVA_INTENSAMENTE.mp4', 1.0, 1470, 218, 420, 420, 0.42],
  ] },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const force = process.argv.includes('--force');
  const dry = process.argv.includes('--dry');
  const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split('\n')
    .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
  const KEY = env.BUNNY_API_KEY;
  const ZONE = env.BUNNY_STORAGE_ZONE || 'pelimotion-portfolio';
  if (!KEY && !dry) throw new Error('BUNNY_API_KEY ausente no .env');
  const out = process.env.HERO_V4_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'plm-hero-v4-'));
  fs.mkdirSync(out, { recursive: true });
  const files = [];

  for (const [id, atlas] of Object.entries(ATLASES)) {
    // 1) cada trecho no tamanho do ladrilho (cobre e corta no foco), loop fechado, intermediário quase sem perda
    const parts = atlas.tiles.map(([name, src, t0, , , w, h, fy = 0.5]) => {
      const f = path.join(out, `tile-${name}.mp4`);
      if (fs.existsSync(f) && !force) return f;
      const L = LOOP + XF;
      const filter = `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,`
        + `crop=${w}:${h}:(iw-${w})/2:(ih-${h})*${fy},fps=30,format=yuv420p,setsar=1,split[x][y];`
        + `[x]trim=${XF}:${L},setpts=PTS-STARTPTS[b];[y]trim=0:${XF},setpts=PTS-STARTPTS[a];`
        + `[b][a]xfade=transition=fade:duration=${XF}:offset=${(LOOP - XF).toFixed(3)}[v]`;
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t0), '-t', String(L + 0.2), '-i', `${CDN}${src}`,
        '-filter_complex', filter, '-map', '[v]', '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', f]);
      return f;
    });
    // 2) o mosaico em 1920; o do celular (1280) é o mesmo mosaico reduzido (ladrilhos nas mesmas proporções)
    const enc = (args, mp4, jpg, crf, q) => {
      execFileSync('ffmpeg', ['-v', 'error', '-y', ...args, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
        '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60', '-movflags', '+faststart', mp4]);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-frames:v', '1', '-q:v', String(q), jpg]);
      const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0);
      console.log(`${path.basename(mp4)}: ${kb(mp4)} KB + pôster ${kb(jpg)} KB`);
      files.push([mp4, 'video/mp4'], [jpg, 'image/jpeg']);
    };
    const big = path.join(out, `atlas-${id}-1920.mp4`);
    const layout = atlas.tiles.map((t) => `${t[3]}_${t[4]}`).join('|');
    const trims = atlas.tiles.map((_, i) => `[${i}:v]trim=0:${LOOP},setpts=PTS-STARTPTS[s${i}]`).join(';');
    enc([...parts.flatMap((p) => ['-i', p]), '-filter_complex',
      `${trims};${atlas.tiles.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${parts.length}:layout=${layout}:fill=black[v]`, '-map', '[v]'],
      big, big.replace('.mp4', '.jpg'), 27, 6);
    const small = path.join(out, `atlas-${id}-1280.mp4`);
    enc(['-i', big, '-vf', 'scale=1280:-2:flags=lanczos'], small, small.replace('.mp4', '.jpg'), 28, 5);
  }
  if (!dry) for (const [file, type] of files) {
    const remote = REMOTE_DIR + path.basename(file);
    if (!force) {
      const head = await fetch(CDN + remote, { method: 'HEAD' });
      if (head.ok) { console.log('  já existe (não sobrescrevo):', remote); continue; }
    }
    const put = await fetch(`https://storage.bunnycdn.com/${ZONE}/${remote}`, { method: 'PUT', headers: { AccessKey: KEY, 'Content-Type': type }, body: fs.readFileSync(file) });
    if (!put.ok) { console.log('  ERRO', put.status, remote); continue; }
    const chk = await fetch(CDN + remote, { method: 'HEAD' });
    console.log('  ', chk.status, chk.headers.get('content-type'), chk.headers.get('access-control-allow-origin') ?? '(sem CORS)', remote);
  }
  console.log('local:', out);
}
