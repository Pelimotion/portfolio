#!/usr/bin/env node
/**
 * QA "nunca parado" (roadmap hero v4, F0): em cada ponto T do filme, quanto da tela se mexe sozinha
 * (sem nenhum input) e quanto muda quando o cursor cruza a tela.
 *   PLM_QA_TOOLS=/Volumes/PLM_SSD_01/Cache/plm-qa node scripts/qa/alive.mjs "hero=v4" [config…]
 *   configs: dark (padrão) · light · m390 · reduced · reduced-m390   ·   ALIVE_STEP=0.02 (passo de T)
 * Método: rola até T, espera 1,5 s, captura A; espera 1 s sem input, captura B; o cursor cruza a tela
 * (1 s), captura C. "Parado" = % de pixels com diferença > 30 (0–255, qualquer canal) entre A e B, na
 * imagem reduzida a 360×225; "cursor" = o mesmo entre B e C. Requer `npm run build` (serve dist/).
 * Saída: tabela por T + mínimo, mediana e T parados (< 12% normal, < 5% reduzido) em JSON.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { serve, launch, context, heroTo, outDir } from './lib.mjs';

const query = process.argv[2] ?? 'hero=v4';
const configs = process.argv.slice(3).length ? process.argv.slice(3) : ['dark'];
const STEP = +(process.env.ALIVE_STEP || 0.02);
const T_MAX = +(process.env.ALIVE_TMAX || 0.98);
const CFG = {
  dark: { w: 1440, h: 900 },
  light: { w: 1440, h: 900, theme: 'light' },
  m390: { w: 390, h: 844, mobile: true },
  reduced: { w: 1440, h: 900, reduced: true },
  'reduced-m390': { w: 390, h: 844, mobile: true, reduced: true },
};

const DIFF_PY = `
import sys, json
import numpy as np
from PIL import Image
def load(f): return np.asarray(Image.open(f).convert('RGB').resize((360, 225), Image.BILINEAR), dtype=np.int16)
out = []
for line in sys.stdin.read().split('\\n'):
    if not line.strip(): continue
    a, b, c = line.split('|')
    A, B = load(a), load(b)
    idle = float((np.abs(A - B).max(axis=2) > 30).mean())
    cur = float((np.abs(B - load(c)).max(axis=2) > 30).mean()) if c else None
    out.append([round(idle * 100, 1), None if cur is None else round(cur * 100, 1)])
print(json.dumps(out))
`;

const srv = await serve();
const report = {};
for (const name of configs) {
  const cfg = CFG[name];
  if (!cfg) { console.error('config desconhecida', name); continue; }
  const b = await launch('chromium');
  const ctx = await context(b, cfg);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await page.goto(`${srv.url}/?${query}&snap=0`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('film-ready'), null, { timeout: 25000 }).catch(() => errs.push('film-ready não chegou'));
  await page.waitForTimeout(2500);
  const dir = outDir(`alive/${query.replace(/[^a-z0-9]+/gi, '_')}-${name}`);
  fs.readdirSync(dir).forEach((f) => fs.unlinkSync(path.join(dir, f)));
  const W = cfg.w, H = cfg.h;
  const rows = [];
  const lines = [];
  for (let T = 0; T <= T_MAX + 1e-6; T += STEP) {
    const t = +T.toFixed(3);
    if (!cfg.mobile) await page.mouse.move(W * 0.5, H * 0.45);
    await heroTo(page, t, 1500);
    const f = (k) => path.join(dir, `${t.toFixed(3)}-${k}.png`);
    await page.screenshot({ path: f('a') });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: f('b') });
    let c = '';
    if (!cfg.mobile) {
      for (let i = 0; i <= 20; i++) { await page.mouse.move(W * (0.08 + 0.84 * (i / 20)), H * (0.3 + 0.4 * Math.sin(i / 3))); await page.waitForTimeout(45); }
      await page.waitForTimeout(100);
      c = f('c');
      await page.screenshot({ path: c });
    }
    lines.push(`${f('a')}|${f('b')}|${c}`);
    rows.push(t);
  }
  const res = JSON.parse(execFileSync('python3', ['-P', '-c', DIFF_PY], { input: lines.join('\n'), maxBuffer: 1 << 24 }).toString());
  const idle = res.map((r) => r[0]);
  const sorted = [...idle].sort((x, y) => x - y);
  const lim = cfg.reduced ? 5 : 12;
  report[name] = {
    min: sorted[0], median: sorted[Math.floor(sorted.length / 2)],
    cursorMedian: cfg.mobile ? null : [...res.map((r) => r[1])].sort((x, y) => x - y)[Math.floor(res.length / 2)],
    still: rows.filter((_, i) => idle[i] < lim),
    table: rows.map((t, i) => `${t.toFixed(2)} ${String(idle[i]).padStart(5)}%${res[i][1] == null ? '' : ` · cursor ${String(res[i][1]).padStart(5)}%`}`),
    errors: errs, frames: dir,
  };
  await b.close();
}
console.log(JSON.stringify(report, null, 2));
srv.close?.();
process.exit(0);
