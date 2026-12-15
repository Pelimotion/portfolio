/**
 * Fase 1 — candidatas a capa. Lê o vídeo master na CDN (HTTP range: só baixa perto de cada ponto),
 * ignora os primeiros e últimos 6% (cartelas), extrai 1 quadro a cada `step` s e pontua com
 * scripts/media/score-frames.py (nitidez, exposição, cor, repetição). Gera prancha top 12 por projeto
 * em /tmp/plm-covers/<slug>/ (fora do Git). Sem dependência npm: usa ffmpeg e python3 do sistema.
 *   node scripts/media/frame-candidates.mjs [slug ...]
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
export const PROJECTS = {
  suzano: { file: 'Suzano/SUZANO_LETRAS_QUE_TRANSFORMAM_ALTA2', aspect: '16:9' },
  bmw: { file: 'BMW/BMW_MY%20APP', aspect: '16:9' },
  colcci: { file: 'Colcci/AMC_TEXTIL_V02', aspect: '16:9' },
  eqi: { file: 'EQI/EQI_Making%20Of_Cirque_du_Soleil', aspect: '9:16' },
  funky: { file: 'Funky%20Room/FUNKY%20ROOM%203%20-%20OVERVIEW', aspect: '9:16' },
  isla: { file: 'lsla/MANIFESTO/ISLA%20-%20AFTERMOVIE%20FINAL', aspect: '9:16' },
  playa: { file: 'Playa/MANIFESTO/PLAYA_CONCEITO_BOIAS%20AO%20MAR', aspect: '9:16' },
};

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = '/tmp/plm-covers';
const run = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, { maxBuffer: 1 << 26, timeout: 120000 }, (e, o, se) => (e ? rej(new Error(se || e.message)) : res(o))));

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

async function candidates(slug) {
  const p = PROJECTS[slug];
  const url = `${CDN}${p.file}.mp4`;
  const dur = parseFloat(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', url]));
  const a = dur * 0.06, b = dur * 0.94;
  const step = Math.max(0.5, (b - a) / 80);
  const times = [];
  for (let t = a; t <= b; t += step) times.push(+t.toFixed(3));
  const dir = path.join(OUT, slug);
  fs.mkdirSync(path.join(dir, 'f'), { recursive: true });
  const scale = p.aspect === '16:9' ? 'scale=640:-2' : 'scale=-2:640';
  await pool(times, 8, async (t) => {
    const f = path.join(dir, 'f', `t${t.toFixed(3).padStart(8, '0')}.jpg`);
    if (fs.existsSync(f)) return;
    // -ss antes do -i: busca pelo índice (rápido); -accurate_seek garante o quadro exato
    await run('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', url, '-frames:v', '1', '-vf', scale, '-q:v', '3', '-y', f]).catch(() => {});
  });
  await run('python3', ['-P', path.join(HERE, 'score-frames.py'), dir, p.aspect, slug]);
  console.log(`${slug}: ${times.length} quadros (passo ${step.toFixed(2)} s) → ${dir}/sheet.jpg`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PROJECTS);
  for (const s of list) await candidates(s);
}
