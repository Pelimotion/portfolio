/**
 * Landing — orquestração: nav, menu mobile, tema, idioma, relógio do Rio,
 * prévia dos clientes e progresso de leitura.
 */
import { initReveals, initCounters, initSystemToggle, onFrame, prefersReducedMotion, finePointer, lang, ease, clamp } from './motion.js';
import { initCursor } from './cursor.js';
import { initHero } from './hero-film.js';
import { initProcess } from './process.js';
import { initServices } from './services.js';
import { initWork } from './work.js';
import { initSplits, initProximity, rollText } from './kinetic.js';

/* ── nav: compact state, active section, progress ── */
function initNav() {
  const nav = document.getElementById('site-nav');
  const progress = document.getElementById('nav-progress');
  if (!nav) return;

  let lastY = -1;
  onFrame(() => {
    const y = window.scrollY;
    if (y === lastY) return;
    lastY = y;
    nav.classList.toggle('is-compact', y > 24);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    }
  });

  const links = [...nav.querySelectorAll('[data-section]')];
  const sections = links.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
  if (!sections.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => {
        const on = a.dataset.section === entry.target.id;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ── mobile menu: real button, focus handling, Esc ── */
function initMenu() {
  const btn = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  if (!btn || !menu) return;
  const set = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
    if (open) menu.querySelector('a')?.focus();
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) set(false); });
}

/* ── theme + language buttons (no inline handlers) ── */
function initToggles() {
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    const sync = () => b.setAttribute('aria-pressed', String(document.documentElement.getAttribute('data-theme') === 'light'));
    sync();
    b.addEventListener('click', () => {
      const run = () => { window.toggleTheme?.(); sync(); };
      if (document.startViewTransition && !prefersReducedMotion()) document.startViewTransition(run); else run();
    });
  });
  document.getElementById('lang-btn')?.addEventListener('click', () => window.PLM_LANG?.toggle());
}

/* ── live studio clock (America/Sao_Paulo, Rio = same offset) ── */
function initClock() {
  const clock = document.getElementById('rio-clock');
  const status = document.getElementById('studio-status');
  if (!clock) return;
  const timeFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const partsFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', hour12: false });
  let lastStatus = '';
  const tick = () => {
    const now = new Date();
    rollText(clock, timeFmt.format(now));
    if (!status) return;
    const parts = Object.fromEntries(partsFmt.formatToParts(now).map((p) => [p.type, p.value]));
    const hour = parseInt(parts.hour, 10) % 24;
    const weekend = parts.weekday === 'Sat' || parts.weekday === 'Sun';
    const open = !weekend && hour >= 9 && hour < 19;
    const L = lang();
    const text = open
      ? (L === 'en' ? 'Studio open now' : 'Estúdio aberto agora')
      : (L === 'en' ? 'Off hours — we reply next business day' : 'Fora do expediente — respondemos no próximo dia útil');
    const key = `${open}|${L}`;
    if (key !== lastStatus) {
      lastStatus = key;
      status.textContent = text;
      status.closest('.studio-status')?.classList.toggle('is-open', open);
    }
  };
  // o relógio mora no contato: só começa a contar quando a seção se aproxima
  let timer = 0;
  const run = (on) => { if (on && !timer) { tick(); timer = setInterval(tick, 1000); } else if (!on && timer) { clearInterval(timer); timer = 0; } };
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => run(e.isIntersecting), { rootMargin: '400px 0px' }).observe(clock);
  else run(true);
  document.addEventListener('plm:lang', () => { lastStatus = ''; if (timer) tick(); });
}

/* ── client roster: poster preview follows the pointer on names with a case ── */
function initRoster() {
  const roster = document.getElementById('roster');
  const peek = document.getElementById('roster-peek');
  if (!roster || !peek || !finePointer()) return;
  const img = peek.querySelector('img');
  let x = 0, y = 0, px = 0, py = 0, on = false;
  const reduced = prefersReducedMotion();
  roster.querySelectorAll('a[data-peek]').forEach((a) => {
    a.addEventListener('pointerenter', () => {
      img.src = a.dataset.peek;
      img.alt = '';
      on = true;
      peek.classList.add('is-on');
    });
    a.addEventListener('pointerleave', () => { on = false; peek.classList.remove('is-on'); });
  });
  roster.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; if (!px) { px = x; py = y; } }, { passive: true });
  onFrame(() => {
    if (!on) return;
    const k = reduced ? 1 : 0.16;
    px += (x - px) * k; py += (y - py) * k;
    peek.style.transform = `translate3d(${px + 24}px, ${py - 90}px, 0)`;
  });
}

/* ── process: the rail advances with scroll and lights each step as it passes ── */
/* ── small: current year ── */
function initYear() {
  document.querySelectorAll('[data-year]').forEach((n) => { n.textContent = String(new Date().getFullYear()); });
}

const safe = (fn) => {
  try { fn(); } catch (err) { console.error('[pelimotion] init failed:', fn.name || 'step', err); }
};

/** o filme (Three.js, ~800 KB) começa depois do load, em ociosidade: o texto do hero pinta e responde antes.
 *  Com load lento (imagens da CDN, extensões do navegador) não espera mais que 2,4 s: a abertura desenhada
 *  segura a tela enquanto isso, mas não deve virar espera. */
function afterLoadIdle(fn) {
  let done = false;
  const go = () => { if (done) return; done = true; (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(() => fn(), { timeout: 1200 }); };
  if (document.readyState === 'complete') go();
  else { window.addEventListener('load', go, { once: true }); setTimeout(go, 2400); }
}

function boot() {
  [initSplits, initCursor, initNav, initMenu, initToggles, initSystemToggle, initWork, initRoster, initClock, initYear, initProcess, initServices,
    () => afterLoadIdle(initHero), () => initCounters(), () => initReveals(), initProximity].forEach(safe);
  document.documentElement.classList.add('js-ready');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
