/**
 * Base de QA visual (fora do build). Playwright NÃO é dependência do projeto:
 * fica instalado em PLM_QA_TOOLS (padrão /Volumes/PLM_SSD_01/Cache/plm-qa).
 *   cd $PLM_QA_TOOLS && npm i playwright @axe-core/playwright html-validate && npx playwright install
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TOOLS = process.env.PLM_QA_TOOLS || '/Volumes/PLM_SSD_01/Cache/plm-qa';
const req = createRequire(path.join(TOOLS, 'package.json'));
export const pw = req('playwright');
export const loadAxe = () => req('@axe-core/playwright').default;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml',
};

/** servidor estático mínimo (dist/ por padrão) com gzip desligado; devolve { url, close } */
export function serve(dir = process.env.PLM_QA_DIST || path.join(ROOT, 'dist'), port = 0) {
  const server = http.createServer((rq, rs) => {
    let p = decodeURIComponent(new URL(rq.url, 'http://x').pathname);
    let f = path.join(dir, p);
    if (!f.startsWith(dir)) { rs.writeHead(403); return rs.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { rs.writeHead(404); return rs.end('404'); }
    rs.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(rs);
  });
  return new Promise((res) => server.listen(port, '127.0.0.1', () => res({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

export const GPU_ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader=false'];

export async function launch(name = 'chromium', opts = {}) {
  const b = pw[name];
  return b.launch({ headless: true, ...(name === 'chromium' ? { args: GPU_ARGS } : {}), ...opts });
}

/** contexto com tema, movimento e viewport */
export async function context(browser, { w = 1440, h = 900, theme = 'dark', reduced = false, mobile = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile && browser.browserType().name() !== 'firefox', hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference', colorScheme: theme,
  });
  await ctx.addInitScript((t) => { try { localStorage.setItem('plm-theme', t); } catch {} }, theme);
  return ctx;
}

/** rola o hero até a agulha T (0..1) e espera a inércia assentar */
export async function heroTo(page, T, settle = 900) {
  await page.evaluate((T) => {
    const pin = document.getElementById('hero-pin');
    const top = pin.getBoundingClientRect().top + scrollY;
    const range = pin.offsetHeight - document.documentElement.clientHeight;
    scrollTo(0, top + range * T);
  }, T);
  await page.waitForTimeout(settle);
}

export const outDir = (sub) => { const d = path.join('/tmp', 'plm-qa', sub); fs.mkdirSync(d, { recursive: true }); return d; };
