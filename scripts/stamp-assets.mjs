/**
 * Versiona os módulos JS da home por hash de conteúdo.
 * /assets/ é servido com cache imutável de 1 ano (vercel.json); sem versão, quem já visitou ficaria
 * preso ao JS antigo. Este script gera um <script type="importmap"> que mapeia cada módulo para
 * `arquivo.js?v=<hash>` (vale também para imports relativos e dinâmicos), os <link rel="modulepreload">
 * do grafo estático de site.js (corta a cascata de downloads) e carimba os <script src> clássicos.
 *
 * Uso: node scripts/stamp-assets.mjs   (também roda no início de `npm run build`)
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = path.join(ROOT, 'index.html');
const DIRS = ['assets/js', 'assets/vendor'];
const ENTRY = '/assets/js/site.js';
const CLASSIC = ['/theme.js', '/assets/js/i18n.js'];

const hashOf = (file) => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  return d.isDirectory() ? walk(p) : d.name.endsWith('.js') ? [p] : [];
});

export function stampAssets() {
  const files = DIRS.flatMap((d) => walk(path.join(ROOT, d)));
  const url = (f) => '/' + path.relative(ROOT, f).split(path.sep).join('/');
  const ver = new Map(files.map((f) => [url(f), `${url(f)}?v=${hashOf(f)}`]));

  // grafo estático (import ... from '...') a partir da entrada → modulepreload
  const graph = [];
  const seen = new Set();
  const visit = (u) => {
    if (seen.has(u) || !ver.has(u)) return;
    seen.add(u);
    const src = fs.readFileSync(path.join(ROOT, u), 'utf8');
    for (const m of src.matchAll(/^\s*import\s[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
      visit(new URL(m[1], `https://x${u}`).pathname);
    }
    if (u !== ENTRY) graph.push(u);
  };
  visit(ENTRY);

  const map = { imports: Object.fromEntries([...ver].filter(([u]) => u !== ENTRY)) };
  const block = [
    '<!-- assets:start (gerado por scripts/stamp-assets.mjs — não editar à mão) -->',
    `<script type="importmap">${JSON.stringify(map)}</script>`,
    ...graph.map((u) => `<link rel="modulepreload" href="${ver.get(u)}">`),
    '<!-- assets:end -->',
  ].join('\n');

  let html = fs.readFileSync(HTML, 'utf8');
  const re = /<!-- assets:start[\s\S]*?<!-- assets:end -->/;
  if (!re.test(html)) throw new Error('index.html sem os marcadores <!-- assets:start --> / <!-- assets:end -->');
  html = html.replace(re, block);
  html = html.replace(/(<script type="module" src=")\/assets\/js\/site\.js(?:\?v=[\w]+)?(")/, `$1${ver.get(ENTRY)}$2`);
  for (const c of CLASSIC) {
    const file = path.join(ROOT, c);
    if (!fs.existsSync(file)) continue;
    const esc = c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    html = html.replace(new RegExp(`(<script src=")${esc}(?:\\?v=\\w+)?(")`), `$1${c}?v=${hashOf(file)}$2`);
  }
  fs.writeFileSync(HTML, html);
  return { modules: ver.size, preloads: graph.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('assets versionados:', stampAssets());
}
