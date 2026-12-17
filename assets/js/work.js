/**
 * Trabalhos — orçamento de vídeo, skim por hover e player no próprio lugar.
 *
 * Regras de vídeo:
 *  - nenhum vídeo baixa antes de chegar perto da tela (data-src + preload="none")
 *  - só toca o que está visível; sai da tela → pausa
 *  - Save-Data / 2G / "Pausar movimento" → só poster (toca no hover). "Reduzir movimento" do sistema não
 *    pausa: os trechos tocam no lugar, sem deslocar a página (política D1 em motion.js)
 *  - versão HQ só ao abrir o player (intenção explícita)
 */
import { prefersReducedMotion, motionPaused, finePointer, lang, onFrame } from './motion.js';
import { setCursorLabel, clearCursorLabel } from './cursor.js';

const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const lowData = !!(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));
const ambientAllowed = () => !lowData && !motionPaused();

const fmt = (s) => {
  if (!Number.isFinite(s)) return '00:00';
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

function ensurePoster(video) {
  if (video.dataset.poster && !video.getAttribute('poster')) video.poster = video.dataset.poster;
}

function ensureSrc(video) {
  ensurePoster(video);
  if (video.dataset.src && !video.getAttribute('src')) {
    video.src = video.dataset.src;
    video.preload = 'metadata';
  }
}

function safePlay(video) {
  ensureSrc(video);
  const p = video.play();
  if (p && p.catch) p.catch(() => {});
}

/* ── ambient playback: only what's on screen ── */
function initAmbient(videos) {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      target.dataset.inView = isIntersecting ? '1' : '';
      if (isIntersecting) {
        if (ambientAllowed() && !target.dataset.skimming) safePlay(target);
      } else if (!target.paused && !target.dataset.filmHold) {   // o filme do hero ainda usa este vídeo
        target.pause();
      }
    });
  }, { threshold: 0.3 });
  videos.forEach((v) => io.observe(v));

  // prefetch poster + metadata ~1 screen before arriving. Uses rects (not IO) because
  // the reveal clip-path on ancestors would hide the videos from IntersectionObserver.
  let pending = videos.slice();
  let lastY = NaN;
  const offPre = onFrame(() => {
    if (window.scrollY === lastY) return;
    lastY = window.scrollY;
    const limit = window.innerHeight * 1.25;
    pending = pending.filter((v) => {
      if (v.getBoundingClientRect().top > limit) return true;
      ensurePoster(v);
      if (!lowData) ensureSrc(v);
      return false;
    });
    if (!pending.length) offPre();
  });
}

/* ── skim: horizontal pointer position scrubs the preview ── */
function initSkim(card) {
  const video = card.querySelector('video');
  const bar = card.querySelector('.work-scrub i');
  if (!video) return;
  let pending = null;
  let raf = 0;

  const seek = () => {
    raf = 0;
    if (pending == null || !Number.isFinite(video.duration)) return;
    if (video.seeking) { raf = requestAnimationFrame(seek); return; }
    const t = pending * video.duration;
    pending = null;
    if (typeof video.fastSeek === 'function') video.fastSeek(t); else video.currentTime = t;
  };

  card.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    ensureSrc(video);
    card.classList.add('is-skim');
  });

  card.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = card.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    video.dataset.skimming = '1';
    if (!video.paused) video.pause();
    pending = p;
    if (!raf) raf = requestAnimationFrame(seek);
    if (bar) bar.style.transform = `scaleX(${p})`;
    const L = lang();
    const label = L === 'en' ? 'Watch' : 'Assistir';
    setCursorLabel(`▸ ${label}  ${fmt(p * (video.duration || 0))} / ${fmt(video.duration)}`);
  }, { passive: true });

  card.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    delete video.dataset.skimming;
    card.classList.remove('is-skim');
    clearCursorLabel();
    if (bar) bar.style.transform = 'scaleX(0)';
    if (video.dataset.inView && ambientAllowed()) safePlay(video);
  });
}

/* ── in-place player (dialog + View Transition) ── */
function initPlayer(cards) {
  const dialog = document.getElementById('player');
  if (!dialog || !cards.length) return;
  const pv = dialog.querySelector('.player-video');
  const pTitle = dialog.querySelector('.player-title');
  const pMeta = dialog.querySelector('.player-meta');
  const pCase = dialog.querySelector('.player-case');
  const pCount = dialog.querySelector('.player-count');
  const btnPrev = dialog.querySelector('[data-player="prev"]');
  const btnNext = dialog.querySelector('[data-player="next"]');
  const btnClose = dialog.querySelector('[data-player="close"]');
  let index = -1;
  let opener = null;

  const canVT = () => typeof document.startViewTransition === 'function' && !prefersReducedMotion();
  // same-document transition: only the media morphs, the page itself stays put
  const localVT = (run, after) => {
    document.documentElement.classList.add('vt-local');
    const vt = document.startViewTransition(run);
    vt.finished.finally(() => {
      document.documentElement.classList.remove('vt-local');
      after?.();
    });
    return vt;
  };

  function fill(i) {
    const card = cards[i];
    const d = card.dataset;
    const L = lang();
    index = i;
    pTitle.textContent = d.title || '';
    pMeta.textContent = (L === 'en' ? d.metaEn : d.metaPt) || d.metaPt || '';
    pCase.href = card.getAttribute('href') || '/portfolio';
    pCount.textContent = `${String(i + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    dialog.style.setProperty('--ar', d.aspect || '16 / 9');
    pv.poster = d.poster || '';
    pv.src = d.full || d.preview;
    pv.muted = false;
    const p = pv.play();
    if (p && p.catch) p.catch(() => { pv.muted = true; pv.play().catch(() => {}); });
  }

  function mediaOf(card) { return card.querySelector('.work-media'); }

  function open(i) {
    const card = cards[i];
    opener = card;
    // pause ambient previews while the film plays
    document.querySelectorAll('.work-media video').forEach((v) => v.pause());
    const run = () => {
      mediaOf(card).style.viewTransitionName = '';
      fill(i);
      if (!dialog.open) dialog.showModal();
      pv.style.viewTransitionName = 'work-media';
      document.documentElement.classList.add('player-open');
    };
    if (!canVT()) { run(); return; }
    mediaOf(card).style.viewTransitionName = 'work-media';
    localVT(run, () => { pv.style.viewTransitionName = ''; });
  }

  function close() {
    if (!dialog.open) return;
    const card = cards[index] || opener;
    const run = () => {
      pv.style.viewTransitionName = '';
      pv.pause();
      pv.removeAttribute('src');
      pv.load();
      dialog.close();
      document.documentElement.classList.remove('player-open');
      if (card) mediaOf(card).style.viewTransitionName = 'work-media';
    };
    const done = () => {
      if (card) {
        mediaOf(card).style.viewTransitionName = '';
        card.focus({ preventScroll: true });
        const v = card.querySelector('video');
        if (v && v.dataset.inView && ambientAllowed()) safePlay(v);
      }
    };
    if (!canVT()) { run(); done(); return; }
    pv.style.viewTransitionName = 'work-media';
    localVT(run, done);
  }

  const step = (dir) => fill((index + dir + cards.length) % cards.length);

  cards.forEach((card, i) => {
    card.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab etc.
      e.preventDefault();
      open(i);
    });
  });

  btnPrev?.addEventListener('click', () => step(-1));
  btnNext?.addEventListener('click', () => step(1));
  btnClose?.addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
}

export function initWork() {
  const videos = [...document.querySelectorAll('.work-media video, .case-tile video')];
  initAmbient(videos);
  const cards = [...document.querySelectorAll('.work-card')];
  if (finePointer()) cards.forEach(initSkim);
  initPlayer(cards);
  // "Pausar movimento": para os trechos; ao retomar, só os visíveis voltam (o filme do hero cuida dos dele)
  document.addEventListener('plm:motion', ({ detail }) => videos.forEach((v) => {
    if (v.dataset.filmHold) return;
    if (detail.paused) { if (!v.paused) v.pause(); } else if (v.dataset.inView && ambientAllowed()) safePlay(v);
  }));

  // case feature: the 4 formats start together (same "downbeat")
  const caseGrid = document.querySelector('.case-formats');
  if (caseGrid && 'IntersectionObserver' in window) {
    const tiles = [...caseGrid.querySelectorAll('video')];
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !ambientAllowed()) return;
      tiles.forEach((v) => { ensureSrc(v); });
      Promise.all(tiles.map((v) => new Promise((res) => {
        if (v.readyState >= 2) return res();
        v.addEventListener('loadeddata', res, { once: true });
        setTimeout(res, 2500);
      }))).then(() => tiles.forEach((v) => {
        v.currentTime = 0;
        if (v.dataset.inView) safePlay(v);
      }));
    }, { threshold: 0.25 }).observe(caseGrid);
  }
}
