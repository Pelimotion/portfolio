#!/usr/bin/env node
/**
 * QA da Fase 8 (fora do build): zona morta do hero, rolagem p95, peso da 1ª tela e erros de console por navegador.
 *   PLM_QA_TOOLS=/Volumes/PLM_SSD_01/Cache/plm-qa node scripts/qa/check.mjs ["hero=v2&svc=v2&proc=v2"]
 * Requer `npm run build` antes (serve dist/).
 */
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, context, outDir } from './lib.mjs';

const query = process.argv[2] ?? 'hero=v2&svc=v2&proc=v2';
const srv = await serve();
const url = (q = '') => `${srv.url}/?${[query, q].filter(Boolean).join('&')}`;
const report = {};
const ONLY = (process.env.QA_ONLY || 'dead,scroll,weight,errors').split(',');
const only = (k) => ONLY.includes(k);

/* 1 — zona morta: rola o hero em passos de 40 px (movimento reduzido: só a rolagem move o filme) */
if (only('dead')) {
  const b = await launch('chromium');
  const ctx = await context(b, { w: 1440, h: 900, reduced: true });
  const page = await ctx.newPage();
  await page.goto(url(), { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('film-ready'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const range = await page.evaluate(() => { const p = document.getElementById('hero-pin'); return { top: p.getBoundingClientRect().top + scrollY, h: p.offsetHeight - innerHeight }; });
  // quadros salvos em /tmp/plm-qa/dead (a comparação de pixels é feita por scripts/qa/dead-zone.py)
  const dir = outDir('dead');
  fs.readdirSync(dir).forEach((f) => fs.unlinkSync(path.join(dir, f)));
  let i = 0;
  for (let y = range.top; y <= range.top + range.h; y += 40) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(160);
    await page.screenshot({ path: path.join(dir, `${String(i++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 60 });
  }
  report.deadZone = { frames: i, dir };
  await b.close();
}

/* 2 — rolagem contínua: tempo entre quadros (rAF) pelo hero, serviços e processo */
if (only('scroll')) {
  const b = await launch('chromium');
  const ctx = await context(b, { w: 1440, h: 900 });
  const page = await ctx.newPage();
  await page.goto(url('motion=full'), { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => {
    const total = document.getElementById('processo').getBoundingClientRect().bottom + scrollY - innerHeight;
    const dts = []; let last = performance.now(); let y = 0;
    await new Promise((res) => {
      const tick = (t) => { dts.push(t - last); last = t; y += 22; scrollTo(0, y); if (y < total) requestAnimationFrame(tick); else res(); };
      requestAnimationFrame(tick);
    });
    dts.shift(); dts.sort((a, b) => a - b);
    const q = (p) => dts[Math.min(dts.length - 1, Math.floor(dts.length * p))];
    return { frames: dts.length, p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +dts[dts.length - 1].toFixed(1) };
  });
  report.scroll = { ...r, pass: r.p95 <= 18 };
  await b.close();
}

/* 3 — peso da 1ª tela (até o load, sem rolar) */
if (only('weight')) for (const q of ['', 'motion=full']) {
  const b = await launch('chromium');
  const ctx = await context(b, { w: 1440, h: 900 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  await page.goto(url(q), { waitUntil: 'load' });
  report[`firstScreenKB${q ? '_' + q : ''}`] = Math.round(bytes / 1024);
  await b.close();
}

/* 4 — erros de console e de página por navegador (rola o documento inteiro) */
if (only('errors')) report.errors = {};
if (only('errors')) for (const name of ['chromium', 'webkit', 'firefox']) {
  const b = await launch(name);
  for (const mobile of [false, true]) {
    const ctx = await context(b, mobile ? { w: 390, h: 844, mobile: true } : { w: 1440, h: 900 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
    await page.goto(url('motion=full'), { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 700) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(120); }
    await page.waitForTimeout(800);
    report.errors[`${name}${mobile ? '-390' : '-1440'}`] = errs;
    await ctx.close();
  }
  await b.close();
}

console.log(JSON.stringify(report, null, 2));
srv.close?.();
process.exit(0);
