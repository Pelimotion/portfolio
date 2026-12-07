/**
 * Cinética da página — micro-movimentos que seguem o Sistema de Movimento v1.
 *  - splitWords: palavras entram em máscara (e reentram ao trocar o idioma)
 *  - initProximity: letras dos títulos reagem à proximidade do cursor (mola)
 *  - rollText: números/textos rolam como odômetro (relógio, formato, resolução)
 */
import { clamp, onFrame, prefersReducedMotion, finePointer } from './motion.js';

/* ───────────────────────── split ───────────────────────── */
function splitNode(root, chars, counter) {
  [...root.childNodes].forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
        const w = document.createElement('span');
        w.className = 'w';
        const wi = document.createElement('span');
        wi.className = 'wi';
        wi.style.setProperty('--wi', String(counter.w++));
        if (chars) {
          [...part].forEach((c) => {
            const ch = document.createElement('span');
            ch.className = 'ch';
            ch.textContent = c;
            wi.append(ch);
          });
        } else {
          wi.textContent = part;
        }
        w.append(wi);
        frag.append(w);
      });
      n.replaceWith(frag);
      return;
    }
    if (n.nodeType === Node.ELEMENT_NODE) splitNode(n, chars, counter);
  });
}

/** Wraps every word (and optionally every letter) so it can enter through a mask. */
export function splitWords(el) {
  if (!el) return;
  const chars = el.dataset.split === 'chars';
  if (chars) {
    // screen readers get the plain sentence; the visual copy is hidden from them
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    const vis = document.createElement('span');
    vis.className = 'split-vis';
    vis.setAttribute('aria-hidden', 'true');
    vis.append(...el.childNodes);
    const sr = document.createElement('span');
    sr.className = 'vh';
    sr.textContent = text;
    el.append(sr, vis);
    splitNode(vis, true, { w: 0 });
  } else {
    splitNode(el, false, { w: 0 });
  }
  el.classList.add('is-split');
}

export function initSplits() {
  const els = [...document.querySelectorAll('[data-split]')];
  els.forEach(splitWords);
  // i18n swaps innerHTML → split again and replay the entrance for what is on screen
  document.addEventListener('plm:lang', () => {
    els.forEach((el) => {
      if (el.querySelector('.split-vis, .w')) return; // untouched by i18n
      const wasIn = el.classList.contains('is-in');
      el.classList.remove('is-split');
      if (wasIn && !prefersReducedMotion()) el.classList.remove('is-in');
      splitWords(el);
      if (wasIn) {
        void el.offsetWidth;
        el.classList.add('is-in');
      }
    });
    document.dispatchEvent(new CustomEvent('plm:resplit'));
  });
}

/* ──────────────────── proximity (letters) ──────────────────── */
const pointer = { x: -9999, y: -9999, active: false };
let pointerBound = false;
function bindPointer() {
  if (pointerBound) return;
  pointerBound = true;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.active = false; });
}

/** Letters of [data-split="chars"] titles lean away from the cursor on a spring. */
export function initProximity() {
  if (prefersReducedMotion() || !finePointer()) return;
  const titles = [...document.querySelectorAll('[data-proximity]')];
  if (!titles.length) return;
  bindPointer();

  titles.forEach((title) => {
    let chars = [];
    let visible = false;
    let dirty = true;
    const collect = () => {
      chars = [...title.querySelectorAll('.ch')].map((el) => ({ el, cx: 0, cy: 0, y: 0, vy: 0, r: 0, vr: 0 }));
      dirty = true;
    };
    const measure = () => {
      const sy = window.scrollY, sx = window.scrollX;
      chars.forEach((c) => {
        const r = c.el.getBoundingClientRect();
        c.cx = r.left + r.width / 2 + sx;
        c.cy = r.top + r.height / 2 + sy - c.y; // remove our own offset
      });
      dirty = false;
    };
    collect();
    document.addEventListener('plm:resplit', collect);
    window.addEventListener('resize', () => { dirty = true; }, { passive: true });
    title.addEventListener('transitionend', () => { dirty = true; });

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) dirty = true; }, { rootMargin: '120px' }).observe(title);

    onFrame(() => {
      if (!visible || !chars.length) return;
      if (dirty) measure();
      const fs = parseFloat(getComputedStyle(title).fontSize) || 80;
      const R = fs * 1.6;
      const amp = fs * 0.14;
      const px = pointer.x + window.scrollX, py = pointer.y + window.scrollY;
      let moving = false;
      chars.forEach((c) => {
        let ty = 0, tr = 0;
        if (pointer.active) {
          const dx = c.cx - px, dy = c.cy - py;
          const d = Math.hypot(dx, dy);
          if (d < R) {
            const f = 1 - d / R;
            const k = f * f * (3 - 2 * f); // smoothstep falloff
            ty = -amp * k;
            tr = clamp(dx / R, -1, 1) * 9 * k;
          }
        }
        // spring (stiffness/damping tuned to settle inside ~4 units = 480ms)
        c.vy = (c.vy + (ty - c.y) * 0.16) * 0.72;
        c.vr = (c.vr + (tr - c.r) * 0.16) * 0.72;
        c.y += c.vy; c.r += c.vr;
        if (Math.abs(c.vy) > 0.01 || Math.abs(c.y) > 0.01 || Math.abs(c.r) > 0.01) {
          moving = true;
          c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0) rotate(${c.r.toFixed(2)}deg)`;
        } else if (c.el.style.transform) {
          c.el.style.transform = '';
        }
      });
      title.classList.toggle('is-near', moving);
    });
  });
}

/* ───────────────────────── odometer ───────────────────────── */
const rolls = new WeakMap();

/** Sets text so each changed character rolls in from below (old one exits upward). */
export function rollText(el, value) {
  if (!el) return;
  const text = String(value);
  if (prefersReducedMotion()) { el.textContent = text; return; }
  let st = rolls.get(el);
  if (!st) {
    el.textContent = '';
    el.classList.add('roll');
    const sr = document.createElement('span');
    sr.className = 'vh';
    const vis = document.createElement('span');
    vis.className = 'roll-vis';
    vis.setAttribute('aria-hidden', 'true');
    el.append(sr, vis);
    st = { sr, vis, slots: [], text: null };
    rolls.set(el, st);
  }
  if (st.text === text) return;
  const first = st.text === null;
  st.text = text;
  st.sr.textContent = text;
  const chars = [...text];
  while (st.slots.length < chars.length) {
    const s = document.createElement('span');
    s.className = 'rs';
    st.vis.append(s);
    st.slots.push({ el: s, cur: null, ch: '' });
  }
  while (st.slots.length > chars.length) st.slots.pop().el.remove();

  let order = 0;
  chars.forEach((c, i) => {
    const slot = st.slots[i];
    if (slot.ch === c) return;
    const n = document.createElement('span');
    n.className = 'ri';
    n.textContent = c === ' ' ? ' ' : c;
    if (slot.cur && !first) {
      slot.el.querySelectorAll('.ri.out').forEach((o) => o.remove()); // drag/fast updates: keep 1 ghost max
      const old = slot.cur;
      old.style.transitionDelay = `${order * 14}ms`;
      old.classList.add('out');
      setTimeout(() => old.remove(), 700);
      n.classList.add('in');
      n.style.transitionDelay = `${order * 14}ms`;
      slot.el.append(n);
      void n.offsetWidth;
      n.classList.remove('in');
      order++;
    } else {
      slot.el.textContent = '';
      slot.el.append(n);
    }
    slot.cur = n;
    slot.ch = c;
  });
}
