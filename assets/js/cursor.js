/**
 * Cursor contextual — só em ponteiro fino (mouse/trackpad).
 * - O cursor nativo continua em campos de texto e na alça de redimensionar.
 * - [data-cursor="Texto"] mostra um rótulo; setCursorLabel() permite rótulos dinâmicos (ex.: timecode do skim).
 */
import { onFrame, prefersReducedMotion, finePointer } from './motion.js';

let dot = null;
let label = null;
let dynamicLabel = null;

export function setCursorLabel(text) {
  dynamicLabel = text;
  if (!label) return;
  if (text) {
    label.textContent = text;
    label.classList.add('is-on');
  }
}

export function clearCursorLabel() {
  dynamicLabel = null;
  label?.classList.remove('is-on');
}

export function initCursor() {
  if (!finePointer()) return;

  dot = document.createElement('div');
  dot.className = 'cursor-dot';
  label = document.createElement('div');
  label.className = 'cursor-label';
  dot.setAttribute('aria-hidden', 'true');
  label.setAttribute('aria-hidden', 'true');
  document.body.append(dot, label);
  document.documentElement.classList.add('has-cursor');

  let x = -100, y = -100, cx = -100, cy = -100, lx = -100, ly = -100;
  let visible = false;
  const reduced = prefersReducedMotion();

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    x = e.clientX; y = e.clientY;
    if (!visible) { visible = true; cx = lx = x; cy = ly = y; document.documentElement.classList.add('cursor-visible'); }

    const t = e.target instanceof Element ? e.target : null;
    const native = t?.closest('input, textarea, select, [contenteditable="true"], .stage-handle, video[controls]');
    document.documentElement.classList.toggle('cursor-native', !!native);

    const ctx = t?.closest('[data-cursor]');
    const interactive = t?.closest('a, button, [role="button"], [role="radio"], summary, label');
    dot.classList.toggle('is-link', !!interactive && !ctx);

    if (dynamicLabel) return;
    if (ctx && ctx.dataset.cursor) {
      label.textContent = ctx.dataset.cursor;
      label.classList.add('is-on');
    } else {
      label.classList.remove('is-on');
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    visible = false;
    document.documentElement.classList.remove('cursor-visible');
  });

  window.addEventListener('pointerdown', () => dot.classList.add('is-down'), { passive: true });
  window.addEventListener('pointerup', () => dot.classList.remove('is-down'), { passive: true });

  onFrame(() => {
    if (!visible) return;
    const k = reduced ? 1 : 0.38;
    const kl = reduced ? 1 : 0.18;
    cx += (x - cx) * k; cy += (y - cy) * k;
    lx += (x - lx) * kl; ly += (y - ly) * kl;
    dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    label.style.transform = `translate3d(${lx + 18}px, ${ly + 18}px, 0)`;
  });
}
