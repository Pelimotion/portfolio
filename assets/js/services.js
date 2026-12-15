/**
 * Serviços v2 — "A moldura cresce" (só com ?svc=v2).
 * Uma moldura única muda de tamanho e formato conforme o serviço ativo:
 * kit (1:1 pequeno) → campanha (16:9 que se desdobra) → CGI (2.39:1) → evento (21:9 que dobra em sala) → parceria (storyboard → slot da marca).
 * DOM + CSS (sem WebGL); 1 vídeo decodificando por vez; todo o texto continua no HTML (a moldura é decorativa).
 */
import { prefersReducedMotion, lang, UNIT } from './motion.js';
import { flag } from './flags.js';
import { MARK_D, MARK_VIEWBOX } from './mark.js';

const CDN = 'https://pelimotion-portfolio.b-cdn.net/';
const FUNKED = 'Funky%20Room/FUNKY%206%20-%20FUNKED%20UP/Funked%20UP%20-%20Criativo%2001%20-%20logo%20reveal';
const SUZANO = 'Suzano/SUZANO_LETRAS_QUE_TRANSFORMAM_ALTA2';
const BMW = 'BMW/BMW_MY%20APP';
const FUNKY = 'Funky%20Room/FUNKY%20ROOM%203%20-%20OVERVIEW';

/** r = proporção da moldura; f = fração da largura do palco; tag = rótulo técnico do formato */
const FRAMES = {
  kit: { r: 1, f: 0.46, tag: '1:1 · motion kit', video: `${FUNKED}_preview.mp4`, poster: `${FUNKED}_50.jpg` },
  campanhas: { r: 16 / 9, f: 0.74, tag: '16:9 → 9:16 · 1:1', video: `${SUZANO}_preview.mp4`, poster: `${SUZANO}_cover-v1-720.jpg`, t: 56.5 },
  cgi: { r: 2.39, f: 0.96, tag: '2.39:1 · CGI', video: `${BMW}_preview.mp4`, poster: `${BMW}_cover-v1-720.jpg`, t: 101 },
  eventos: { r: 21 / 9, f: 1, tag: '21:9 · LED → sala', video: `${FUNKY}_preview.mp4`, poster: `${FUNKY}_cover-v1-720.jpg`, t: 16.4 },
  parceria: { r: 3 / 2, f: 0.78, tag: 'storyboard → peça', video: null, poster: null },
};
const SLOT = { pt: 'Sua marca aqui', en: 'Your brand here' };

const conn = navigator.connection;
const lowData = !!(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const markSvg = (cls) => `<svg class="${cls}" viewBox="${MARK_VIEWBOX}" aria-hidden="true" focusable="false"><path d="${MARK_D}" pathLength="100"/></svg>`;

function mediaFor(id, cfg) {
  const layer = el('div', `svc-layer svc-layer--${id}`);
  if (cfg.video) {
    const v = el('video', 'svc-video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.poster = CDN + cfg.poster;
    v.dataset.src = CDN + cfg.video;
    if (id === 'eventos') {
      // sala: três paredes; a do meio toca, as laterais mostram o mesmo quadro
      const room = el('div', 'svc-room');
      const wl = el('div', 'svc-wall svc-wall--l', `<img alt="" loading="lazy" decoding="async" src="${CDN + cfg.poster}">`);
      const wc = el('div', 'svc-wall svc-wall--c'); wc.append(v);
      const wr = el('div', 'svc-wall svc-wall--r', `<img alt="" loading="lazy" decoding="async" src="${CDN + cfg.poster}">`);
      room.append(wl, wc, wr);
      layer.append(room);
    } else {
      layer.append(v);
    }
    if (id === 'cgi') layer.append(el('span', 'svc-bars'));
  } else {
    // parceria: o storyboard (o símbolo em 6 quadros, do esboço ao traço completo) e o slot da marca do parceiro
    const board = el('div', 'svc-board');
    for (let i = 0; i < 6; i++) {
      const cell = el('div', 'svc-cell', markSvg('svc-cell-mark'));
      cell.style.setProperty('--k', String((i + 1) / 6));
      cell.append(el('span', 'svc-cell-n', String(i + 1).padStart(2, '0')));
      board.append(cell);
    }
    layer.append(board, el('span', 'svc-slot', SLOT[lang()]));
  }
  return layer;
}

function extrasFor(id, cfg) {
  const box = el('div', `svc-extras svc-extras--${id}`);
  if (id === 'kit') {
    // as peças do kit em volta: loader, transição e ícone (todas com o mesmo traço)
    box.append(
      el('span', 'svc-x svc-x--loader', '<i></i>'),
      el('span', 'svc-x svc-x--wipe', '<i></i>'),
      el('span', 'svc-x svc-x--icon', markSvg('svc-x-mark')),
    );
  } else if (id === 'campanhas') {
    // o master se desdobra nos outros formatos (mesma campanha)
    const img = `<img alt="" loading="lazy" decoding="async" src="${CDN + cfg.poster}">`;
    box.append(el('span', 'svc-x svc-x--916', img), el('span', 'svc-x svc-x--11', img));
  }
  return box;
}

export function initServices() {
  if (flag('svc') !== 'v2') return;
  const section = document.getElementById('servicos');
  const list = section?.querySelector('.services');
  if (!section || !list) return;
  const items = [...list.querySelectorAll('.service[data-svc]')];
  if (!items.length) return;
  // a moldura (pôsteres e vídeo) só é montada perto da seção: não pesa na primeira tela
  const wrap = el('div', 'svc-wrap');
  list.before(wrap);
  wrap.append(list);
  if (!('IntersectionObserver' in window)) { build(section, wrap, items); return; }
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); build(section, wrap, items); } }, { rootMargin: '900px 0px' });
  near.observe(section);
}

function build(section, wrap, items) {
  const reduced = prefersReducedMotion();

  // palco ao lado da lista (desktop) — decorativo, o conteúdo está no texto
  const stage = el('div', 'svc-stage');
  stage.setAttribute('aria-hidden', 'true');
  const frame = el('div', 'svc-frame');
  const tag = el('span', 'svc-tag');
  stage.append(frame);
  frame.append(tag);
  wrap.append(stage);

  const layers = {};
  const extras = {};
  items.forEach((li) => {
    const id = li.dataset.svc;
    const cfg = FRAMES[id];
    if (!cfg) return;
    layers[id] = mediaFor(id, cfg);
    extras[id] = extrasFor(id, cfg);
    frame.append(layers[id], extras[id]);
  });

  // reprodução: só o vídeo ativo; com movimento reduzido, nada toca sozinho (botão real, fora do palco decorativo)
  let playing = null;
  const canAutoplay = !lowData && !reduced;
  const playBtn = el('button', 'svc-play');
  playBtn.type = 'button';
  const playLabel = () => {
    const on = playing && !playing.paused;
    playBtn.textContent = on ? (lang() === 'en' ? 'Pause preview' : 'Pausar prévia') : (lang() === 'en' ? 'Play preview' : 'Reproduzir prévia');
    playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  };
  wrap.append(playBtn);   // sempre: vídeo em loop precisa de pausa (WCAG 2.2.2)
  let userPaused = false;

  const videoOf = (id) => layers[id]?.querySelector('video') || null;
  function play(v) {
    if (playing && playing !== v) playing.pause();
    playing = v;
    if (!v) return;
    if (!v.src) v.src = v.dataset.src;
    const p = v.play();
    if (p?.then) p.then(playLabel, () => {});
  }
  playBtn.addEventListener('click', () => {
    const v = videoOf(active);
    if (!v) return;
    if (playing === v && !v.paused) { v.pause(); userPaused = true; } else { userPaused = false; play(v); }
    playLabel();
  });

  let active = null;
  let foldTimer = 0;
  function size() {
    if (!active) return;
    const cfg = FRAMES[active];
    const W = stage.clientWidth;
    const H = stage.clientHeight * 0.78;
    const w = Math.min(W * cfg.f, H * cfg.r);
    frame.style.setProperty('--fw', `${Math.round(w)}px`);
    frame.style.setProperty('--fh', `${Math.round(w / cfg.r)}px`);
  }
  function activate(id) {
    if (!id || id === active || !layers[id]) return;
    const prev = active;
    active = id;
    items.forEach((li) => {
      const on = li.dataset.svc === id;
      li.classList.toggle('is-on', on);
      if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    frame.dataset.svc = id;
    size();
    tag.textContent = FRAMES[id].tag;
    if (prev) { layers[prev].classList.remove('is-on'); layers[prev].classList.add('is-out'); extras[prev].classList.remove('is-on'); }
    Object.keys(layers).forEach((k) => { if (k !== id && k !== prev) layers[k].classList.remove('is-out', 'is-on'); });
    layers[id].classList.remove('is-out');
    layers[id].classList.add('is-on');
    // os desdobramentos chegam um tempo depois da moldura (1 compasso = 4 unidades)
    clearTimeout(foldTimer);
    frame.classList.remove('is-folded');
    foldTimer = setTimeout(() => { extras[id].classList.add('is-on'); frame.classList.add('is-folded'); }, reduced ? 0 : UNIT * 6);
    const v = videoOf(id);
    if (canAutoplay && !userPaused) play(v); else { if (playing) playing.pause(); playing = null; }
    playBtn.hidden = !v;
    playLabel();
  }

  // etapa ativa = item que cruza a linha do meio da tela (sentinela = o próprio item; sem cálculo por quadro)
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) activate(e.target.dataset.svc); });
  }, { rootMargin: window.matchMedia('(max-width: 899px)').matches ? '-62% 0px -37% 0px' : '-45% 0px -45% 0px' });   // celular: a linha fica abaixo do palco fixo do topo
  items.forEach((li) => io.observe(li));

  // pausa quando a seção sai da tela
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && playing) playing.pause();
    else if (e.isIntersecting && canAutoplay && !userPaused && active) play(videoOf(active));
    playLabel();
  }, { rootMargin: '0px' }).observe(section);

  window.addEventListener('resize', size, { passive: true });
  document.addEventListener('plm:lang', () => {
    frame.querySelectorAll('.svc-slot').forEach((s) => { s.textContent = SLOT[lang()]; });
    playLabel();
  });

  // "Ideal para" pré-configura o Processo com o mesmo perfil
  section.addEventListener('click', (ev) => {
    const chip = ev.target.closest('.svc-chip[data-fit]');
    if (!chip) return;
    const opt = document.querySelector(`#processo [data-who="${chip.dataset.fit}"]`);
    if (opt) opt.click();
  });

  activate(items[0].dataset.svc);
}
