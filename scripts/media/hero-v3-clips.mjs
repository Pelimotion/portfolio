/**
 * Hero v3 ("Sobre a imagem") — trechos curtos do acervo para o filme.
 * Recorta direto dos masters na CDN (ffmpeg lê só o trecho), fecha o loop sem emenda (fusão de 0,4 s do fim
 * no começo), gera 720p H.264 sem áudio + pôster JPG e sobe para Site/hero-v3/ na Bunny.
 * Nunca sobrescreve (HEAD 200 = pula); --force sobe de novo. Lê BUNNY_API_KEY do .env (nunca imprime).
 *   node scripts/media/hero-v3-clips.mjs [--force] [--dry]
 * A lista CLIPS é a fonte; hero-studio-v3.js usa os mesmos nomes.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
export const REMOTE_DIR = 'Site/hero-v3/';
/** nome → [master na CDN (sem .mp4, url-encoded), início (s), duração (s), largura de saída, crf] */
export const CLIPS = {
  surf: ['Playa/MANIFESTO/SURFISTA_VIVA_INTENSAMENTE', 0, 2.95, 720, 25],
  amc: ['Colcci/AMC_TEXTIL_V02', 37.0, 3.2, 1280, 25],
  rira: ['Suzano/SUZANO_RIR_ABETURA_PREVIA3', 7.0, 2.6, 1280, 25],
  darts: ['Firedogs/FIREDOGS_ROCK_AT_THE_BAR_1080', 106.0, 2.6, 1280, 25],
  canyon: ['Wolfgarten/WOLFEGARTEN_PREVIEW4', 13.0, 2.2, 1280, 25],
  forest: ['Suzano/SUZANO%20CENTRO%20INOVACAO_V5', 23.9, 2.2, 1280, 26],
  rirb: ['Suzano/SUZANO_RIR_ABETURA_PREVIA3', 44.0, 3.6, 1280, 28],
  fire: ['Firedogs/FIREDOGS_ROCK_AT_THE_BAR_1080', 183.2, 3.0, 1280, 25],
};
const XF = 0.4;   // fusão do loop (s)

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const force = process.argv.includes('--force');
  const dry = process.argv.includes('--dry');
  const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split('\n')
    .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
  const KEY = env.BUNNY_API_KEY;
  const ZONE = env.BUNNY_STORAGE_ZONE || 'pelimotion-portfolio';
  if (!KEY && !dry) throw new Error('BUNNY_API_KEY ausente no .env');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-hero-v3-'));

  for (const [name, [src, t0, dur, w, crf]] of Object.entries(CLIPS)) {
    const mp4 = path.join(out, `${name}.mp4`), jpg = path.join(out, `${name}.jpg`);
    const L = dur;
    // b = [XF, L] com o fim fundido em a = [0, XF]: o último quadro desemboca no primeiro
    const filter = `[0:v]scale=${w}:-2:flags=lanczos,fps=30,format=yuv420p,split[x][y];`
      + `[x]trim=${XF}:${L},setpts=PTS-STARTPTS[b];[y]trim=0:${XF},setpts=PTS-STARTPTS[a];`
      + `[b][a]xfade=transition=fade:duration=${XF}:offset=${(L - 2 * XF).toFixed(3)}[v]`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t0), '-t', String(L + 0.1), '-i', `${CDN}${src}.mp4`,
      '-filter_complex', filter, '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
      '-g', '30', '-movflags', '+faststart', mp4]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String((L - XF) / 2), '-i', mp4, '-frames:v', '1',
      '-vf', `scale=${Math.min(960, w)}:-2`, '-q:v', '4', jpg]);
    const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0);
    console.log(`${name}: ${kb(mp4)} KB + pôster ${kb(jpg)} KB`);
    if (dry) continue;
    for (const [file, type] of [[mp4, 'video/mp4'], [jpg, 'image/jpeg']]) {
      const remote = REMOTE_DIR + path.basename(file);
      if (!force) {
        const head = await fetch(CDN + remote, { method: 'HEAD' });
        if (head.ok) { console.log('  já existe (não sobrescrevo):', remote); continue; }
      }
      const put = await fetch(`https://storage.bunnycdn.com/${ZONE}/${remote}`, {
        method: 'PUT', headers: { AccessKey: KEY, 'Content-Type': type }, body: fs.readFileSync(file),
      });
      if (!put.ok) { console.log('  ERRO', put.status, remote); continue; }
      const chk = await fetch(CDN + remote, { method: 'HEAD' });
      console.log('  ', chk.status, chk.headers.get('content-type'), chk.headers.get('access-control-allow-origin') ?? '(sem CORS)', remote);
    }
  }
  console.log('local:', out);
}
