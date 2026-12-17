/**
 * axe-core no filme do hero: 8 cenários × pontos do filme (T). Falha se houver qualquer violação.
 *   node scripts/qa/axe.mjs ["hero=v4"] [T,T,…]
 * Requer `npm run build` antes (serve dist/) e PLM_QA_TOOLS com playwright + @axe-core/playwright.
 */
import { serve, launch, context, heroTo, loadAxe } from './lib.mjs';

const query = process.argv[2] ?? 'hero=v4';
const Ts = (process.argv[3] || '0,0.3,0.6,0.88').split(',').map(Number);
const SCENARIOS = [
  { name: 'dark' }, { name: 'light', theme: 'light' }, { name: 'reduced', reduced: true },
  { name: 'reduced-light', reduced: true, theme: 'light' },
  { name: '390-dark', w: 390, h: 844, mobile: true }, { name: '390-light', w: 390, h: 844, mobile: true, theme: 'light' },
  { name: '390-reduced', w: 390, h: 844, mobile: true, reduced: true }, { name: 'q-off', q: 'q=off' },
];
const AxeBuilder = loadAxe();
const { url, close } = await serve();
const browser = await launch('chromium');
const report = {};
let total = 0;
for (const s of SCENARIOS) {
  const ctx = await context(browser, { w: s.w || 1440, h: s.h || 900, theme: s.theme || 'dark', reduced: !!s.reduced, mobile: !!s.mobile });
  const page = await ctx.newPage();
  await page.goto(`${url}/?${[query, s.q, 'snap=0'].filter(Boolean).join('&')}`, { waitUntil: 'load' });
  await page.waitForFunction(() => /film-ready|no-film/.test(document.documentElement.className), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1200);
  report[s.name] = {};
  for (const T of Ts) {
    await heroTo(page, T, 1200);
    const r = await new AxeBuilder({ page }).analyze();
    report[s.name][T] = r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
    total += r.violations.length;
  }
  await ctx.close();
}
await browser.close();
close();
console.log(JSON.stringify({ query, total, report }, null, 2));
process.exit(total ? 1 : 0);
