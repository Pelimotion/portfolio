/**
 * Pelimotion — Sistema de Movimento v1
 * Fonte única dos tokens de movimento da landing (espelhados em design-tokens.json → "motion").
 *
 *  Unidade base: 120ms
 *  Curvas:   enter (Arranque) · exit (Saída) · move (Travessia) · accent (Acento, 88/88 — só eventos)
 *  Durações: micro = 1u · base = 4u · scene = 8u · stagger = 0.5u
 */

import { forceFullMotion } from './flags.js';

export const UNIT = 120;

export const CURVES = {
  enter: { id: 'enter', pt: 'Arranque', en: 'Launch', p: [0.16, 1, 0.3, 1] },
  exit: { id: 'exit', pt: 'Saída', en: 'Exit', p: [0.7, 0, 0.84, 0] },
  move: { id: 'move', pt: 'Travessia', en: 'Transit', p: [0.65, 0, 0.35, 1] },
  // Influência 88% de entrada e saída (After Effects). Só em eventos: cortes, passagens, entradas de grupo.
  accent: { id: 'accent', pt: 'Acento', en: 'Accent', p: [0.88, 0, 0.12, 1] },
};

export const DURATIONS = {
  micro: { ms: UNIT, pt: 'Micro', en: 'Micro' },
  base: { ms: UNIT * 4, pt: 'Base', en: 'Base' },
  scene: { ms: UNIT * 8, pt: 'Cena', en: 'Scene' },
};

export const STAGGER = UNIT / 2;

export const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
// ?motion=full (revisão) ignora a preferência do sistema, no JS e no CSS.
export const prefersReducedMotion = () => !forceFullMotion && reducedMotionQuery.matches;

/* Política de movimento (D1, 2026-12-17). "Reduzir movimento" tira o que causa enjoo (câmera viajando,
   paralaxe, tremor, zoom automático); vídeos curtos e animações no lugar continuam, e o que o usuário
   comanda (rolagem, cursor) também. Quem quer a tela quieta usa "Pausar movimento" (WCAG 2.2.2), que
   vale para a página toda e fica guardado. */
const PAUSE_KEY = 'plm-motion-paused';
let pausedState = false;
try { pausedState = localStorage.getItem(PAUSE_KEY) === '1'; } catch { /* sem storage */ }
if (pausedState) document.documentElement.classList.add('motion-paused');
export const motionPaused = () => pausedState;
export function setMotionPaused(on) {
  pausedState = !!on;
  try { if (pausedState) localStorage.setItem(PAUSE_KEY, '1'); else localStorage.removeItem(PAUSE_KEY); } catch { /* sem storage */ }
  document.documentElement.classList.toggle('motion-paused', pausedState);
  document.dispatchEvent(new CustomEvent('plm:motion', { detail: { paused: pausedState } }));
  return pausedState;
}

if (forceFullMotion) {
  document.documentElement.classList.add('motion-full');
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (let i = rules.length - 1; i >= 0; i--) {
      const r = rules[i];
      if (r instanceof CSSMediaRule && /prefers-reduced-motion:\s*reduce/.test(r.conditionText || r.media.mediaText)) sheet.deleteRule(i);
    }
  }
}

export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const lang = () => (document.documentElement.lang || 'pt').startsWith('en') ? 'en' : 'pt';

/* ── Cubic-bezier solver (same math as CSS timing functions) ── */
export function bezier(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solveX = (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) return t;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    while (lo < hi) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-5) return t;
      if (x > v) lo = t; else hi = t;
      t = (hi - lo) / 2 + lo;
      if (hi - lo < 1e-6) break;
    }
    return t;
  };
  return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sampleY(solveX(x)));
}

export const ease = {
  enter: bezier(...CURVES.enter.p),
  exit: bezier(...CURVES.exit.p),
  move: bezier(...CURVES.move.p),
  accent: bezier(...CURVES.accent.p),
};

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** progress of t inside [start, start+dur], clamped 0..1 */
export const seg = (t, start, dur) => clamp((t - start) / dur, 0, 1);

/* ── Single rAF scheduler — every animated module subscribes here ── */
const subscribers = new Set();
let rafId = 0;
let last = 0;

function frame(now) {
  const dt = last ? Math.min(now - last, 64) : 16;
  last = now;
  subscribers.forEach((fn) => {
    try { fn(now, dt); } catch (err) { console.error('[motion] subscriber error', err); subscribers.delete(fn); }
  });
  rafId = subscribers.size ? requestAnimationFrame(frame) : 0;
}

export function onFrame(fn) {
  subscribers.add(fn);
  if (!rafId && !document.hidden) { last = 0; rafId = requestAnimationFrame(frame); }
  return () => subscribers.delete(fn);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(rafId);
    rafId = 0;
    return;
  }
  if (subscribers.size && !rafId) { last = 0; rafId = requestAnimationFrame(frame); }
});

/* ── Reveal: elements enter in "cuts" (mask wipe) on the system tokens ── */
export function initReveals(root = document) {
  const items = [...root.querySelectorAll('[data-reveal], [data-draw]')];
  if (!items.length) return;

  // stagger siblings inside the same [data-reveal-group]
  root.querySelectorAll('[data-reveal-group]').forEach((group) => {
    group.querySelectorAll('[data-reveal]').forEach((el, i) => el.style.setProperty('--i', i));
  });

  if (prefersReducedMotion()) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }

  // IntersectionObserver can't be used here: the hidden state is a clip-path that
  // collapses the observed area to zero. getBoundingClientRect ignores clip-path,
  // so we check positions only when scroll/viewport changes (cheap, batched reads).
  let pending = items.slice();
  let lastY = NaN;
  let lastH = NaN;
  const check = () => {
    const vh = window.innerHeight;
    const line = vh * 0.92;
    pending = pending.filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return true; // display:none (e.g. mobile-only) — keep waiting
      if (r.top < line) { el.classList.add('is-in'); return false; } // also reveals content skipped by anchor jumps
      return true;
    });
    if (!pending.length) off();
  };
  const off = onFrame(() => {
    if (window.scrollY === lastY && window.innerHeight === lastH) return;
    lastY = window.scrollY;
    lastH = window.innerHeight;
    check();
  });
}

/* ── Counters: numbers count up on the "enter" curve when visible ── */
export function initCounters(root = document) {
  const els = [...root.querySelectorAll('[data-count]')];
  if (!els.length) return;
  const run = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const pad = el.dataset.pad ? parseInt(el.dataset.pad, 10) : 0;
    if (!Number.isFinite(target)) return;
    if (prefersReducedMotion()) { el.textContent = String(target).padStart(pad, '0'); return; }
    const dur = DURATIONS.scene.ms * 1.5;
    let start = 0;
    const off = onFrame((now) => {
      if (!start) start = now;
      const p = ease.enter(seg(now - start, 0, dur));
      el.textContent = String(Math.round(target * p)).padStart(pad, '0');
      if (p >= 1) off();
    });
  };
  if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

/* ── "Ver o sistema": overlay that exposes the motion tokens behind the page ── */
function curvePath([x1, y1, x2, y2]) {
  return `M0,100 C${x1 * 100},${100 - y1 * 100} ${x2 * 100},${100 - y2 * 100} 100,0`;
}

function buildPanel() {
  const L = lang();
  const panel = document.createElement('aside');
  panel.className = 'sys-panel';
  panel.id = 'sys-panel';
  panel.setAttribute('aria-label', L === 'en' ? 'Motion system' : 'Sistema de movimento');
  const curveRows = Object.values(CURVES).map((c) => `
    <div class="sys-curve">
      <svg viewBox="-6 -6 112 112" aria-hidden="true"><rect x="0" y="0" width="100" height="100" class="sys-grid"/><path d="${curvePath(c.p)}" class="sys-line"/></svg>
      <div class="sys-curve-meta">
        <strong>${c[L]}</strong>
        <code>cubic-bezier(${c.p.join(', ')})</code>
        <span class="sys-track"><i style="animation-timing-function:cubic-bezier(${c.p.join(',')})"></i></span>
      </div>
    </div>`).join('');
  const durRows = Object.values(DURATIONS).map((d) => `
    <div class="sys-dur"><span>${d[L]}</span><span class="sys-dur-bar" style="--w:${d.ms / DURATIONS.scene.ms}"></span><code>${d.ms}ms</code></div>`).join('');
  panel.innerHTML = `
    <header class="sys-head">
      <span>${L === 'en' ? 'Pelimotion motion system — v1' : 'Sistema de movimento Pelimotion — v1'}</span>
      <button type="button" class="sys-close" data-system-toggle aria-label="${L === 'en' ? 'Close' : 'Fechar'}">×</button>
    </header>
    <p class="sys-intro">${L === 'en'
      ? 'Every animation on this page follows 4 curves and 3 durations built on a 120ms unit. This is what we deliver to brands: rules, not one-off effects.'
      : 'Toda animação desta página segue 4 curvas e 3 durações sobre uma unidade de 120ms. É isso que entregamos para marcas: regras, não efeitos soltos.'}</p>
    <div class="sys-section">${curveRows}</div>
    <div class="sys-section">${durRows}</div>
    <p class="sys-foot">${L === 'en' ? 'Unit' : 'Unidade'} 120ms · stagger 60ms · <span id="sys-count">0</span> ${L === 'en' ? 'tagged elements' : 'elementos marcados'}</p>`;
  return panel;
}

let sysOn = false;
let sysLayer = null;
let sysPanel = null;
let sysOff = null;

function labelFor(el) {
  const L = lang();
  const [curveId = 'enter', durId = 'base'] = (el.dataset.motion || '').split(' ');
  const c = CURVES[curveId] || CURVES.enter;
  const d = DURATIONS[durId] || DURATIONS.base;
  return `${c[L]} · ${d.ms}ms`;
}

function renderSystemLayer() {
  if (!sysLayer) return;
  const els = [...document.querySelectorAll('[data-motion]')];
  const vh = window.innerHeight;
  let html = '';
  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh || r.width === 0) return;
    html += `<div class="sys-box" style="transform:translate(${r.left}px,${r.top}px);width:${r.width}px;height:${r.height}px"><span>${labelFor(el)}</span></div>`;
  });
  sysLayer.innerHTML = html;
  const count = document.getElementById('sys-count');
  if (count) count.textContent = String(els.length);
}

export function toggleSystem(force) {
  sysOn = typeof force === 'boolean' ? force : !sysOn;
  document.documentElement.classList.toggle('sys-on', sysOn);
  document.querySelectorAll('[data-system-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(sysOn)));
  if (sysOn) {
    sysPanel = buildPanel();
    sysLayer = document.createElement('div');
    sysLayer.className = 'sys-layer';
    sysLayer.setAttribute('aria-hidden', 'true');
    document.body.append(sysLayer, sysPanel);
    sysPanel.querySelector('.sys-close').addEventListener('click', () => toggleSystem(false));
    let lastY = -1;
    let lastW = -1;
    let tick = 0;
    sysOff = onFrame(() => {
      // re-measure only when scroll/size changed or every ~0.5s (for moving elements)
      tick++;
      if (window.scrollY !== lastY || window.innerWidth !== lastW || tick % 30 === 0) {
        lastY = window.scrollY; lastW = window.innerWidth;
        renderSystemLayer();
      }
    });
    renderSystemLayer();
    return;
  }
  if (sysOff) sysOff();
  sysLayer?.remove();
  sysPanel?.remove();
  sysLayer = sysPanel = sysOff = null;
}

export function initSystemToggle() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-system-toggle]');
    if (!btn || btn.classList.contains('sys-close')) return;
    e.preventDefault();
    toggleSystem();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sysOn) toggleSystem(false);
  });
  document.addEventListener('plm:lang', () => { if (sysOn) { toggleSystem(false); toggleSystem(true); } });
}
