/**
 * Capturas de referência: hero em T = 0 … 1 (passo 0,05), Serviços e Processo,
 * em 1440×900 e 390×844, claro/escuro, normal/reduzido. Salva em /tmp/plm-qa/<rótulo>/
 * e gera contact.html (prancha) para comparar antes/depois.
 *   node scripts/qa/capture.mjs <rótulo> [query extra, ex.: "hero=v2&motion=full"] [--quick]
 * Requer `npm run build` antes (serve dist/).
 */
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, context, heroTo, outDir } from './lib.mjs';

const label = process.argv[2] || 'ref';
const extra = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : '';
const quick = process.argv.includes('--quick');
const dir = outDir(label);
const { url, close } = await serve();
const browser = await launch('chromium');

const VIEWS = quick ? [{ w: 1440, h: 900 }] : [{ w: 1440, h: 900 }, { w: 390, h: 844, mobile: true }];
const THEMES = quick ? ['dark'] : ['dark', 'light'];
const MOTION = quick ? [false] : [false, true];
const Ts = Array.from({ length: 21 }, (_, i) => +(i * 0.05).toFixed(2));
const shots = [];

for (const v of VIEWS) for (const theme of THEMES) for (const reduced of MOTION) {
  const tag = `${v.w}-${theme}${reduced ? '-red' : ''}`;
  const ctx = await context(browser, { ...v, theme, reduced });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`${url}/?${extra}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('film-ready') || document.documentElement.classList.contains('no-film'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  for (const T of Ts) {
    await heroTo(page, T);
    const f = `${tag}-hero-${String(Math.round(T * 100)).padStart(3, '0')}.jpg`;
    await page.screenshot({ path: path.join(dir, f), type: 'jpeg', quality: 70 });
    shots.push({ group: `${tag} hero`, f, cap: `T ${T.toFixed(2)}` });
  }
  for (const id of ['trabalhos', 'servicos', 'processo']) {
    const steps = id === 'trabalhos' ? 1 : 5;
    for (let i = 0; i < steps; i++) {
      await page.evaluate(([id, i, n]) => {
        const el = document.getElementById(id);
        const top = el.getBoundingClientRect().top + scrollY;
        const span = Math.max(0, el.offsetHeight - innerHeight);
        scrollTo(0, top + (n > 1 ? (span * i) / (n - 1) : 0));
      }, [id, i, steps]);
      await page.waitForTimeout(900);
      const f = `${tag}-${id}-${i}.jpg`;
      await page.screenshot({ path: path.join(dir, f), type: 'jpeg', quality: 70 });
      shots.push({ group: `${tag} ${id}`, f, cap: `${id} ${i + 1}/${steps}` });
    }
  }
  shots.push({ group: `${tag} erros`, err: errs.length ? errs.join('\n') : 'sem erros' });
  await ctx.close();
}
await browser.close();
close();

const groups = {};
for (const s of shots) (groups[s.group] ||= []).push(s);
const html = `<!doctype html><meta charset="utf-8"><title>QA ${label}</title><style>body{background:#111;color:#ddd;font:12px system-ui;margin:20px}h2{font-size:13px;margin:24px 0 8px}figure{display:inline-block;margin:0 6px 8px 0;vertical-align:top}img{width:240px;display:block}pre{color:#f88}</style>
<h1>QA — ${label} ${extra ? `(?${extra})` : ''}</h1>${Object.entries(groups).map(([g, a]) => `<h2>${g}</h2>${a.map((s) => s.f ? `<figure><img src="${s.f}" loading="lazy"><figcaption>${s.cap}</figcaption></figure>` : `<pre>${s.err.replace(/</g, '&lt;')}</pre>`).join('')}`).join('')}`;
fs.writeFileSync(path.join(dir, 'contact.html'), html);
console.log(`${shots.length} itens → ${dir}/contact.html`);
