/**
 * Hero — "O filme". Cola entre a home e o estúdio 3D (assets/js/film/*):
 * monta o motor, liga a rolagem à agulha, e cuida da camada HTML (título, legendas, capítulos,
 * temperamento, som, "pular filme"), do idioma e do tema. Sem WebGL2 (ou com GPU por software)
 * a home mostra o hero estático e nada do filme é baixado.
 */
import { ease, seg, prefersReducedMotion, motionPaused, setMotionPaused, lang } from './motion.js';
import { flag } from './flags.js';

const root = document.documentElement;
// v2 = "O gesto" (hero-studio-v2.js) · v3 = "Sobre a imagem" (?hero=v3) · v4 = "Uma linha, todas as telas" (?hero=v4).
// As classes hero-v2 (e hero-v3/v4) já foram postas no <head>; v3 e v4 herdam a camada HTML do v2.
const HV = flag('hero');
const VERSION = { v4: '4', v3: '3', v2: '2' }[HV] || '1';
const pad = (n) => String(n).padStart(2, '0');
const SHOT_NAMES = [
  { pt: 'Abertura', en: 'Opening' }, { pt: 'Posição', en: 'Position' }, { pt: 'Ideia', en: 'Idea' },
  { pt: 'Ritmo', en: 'Rhythm' }, { pt: 'Presença', en: 'Presence' },
];

/** fim do desenho da abertura (animações CSS do SVG .hf-lines); nunca espera mais que 2,6 s */
function lineDrawing(stage) {
  const svg = stage.querySelector('.hf-lines');
  const anims = svg?.getAnimations ? svg.getAnimations({ subtree: true }) : [];
  if (!anims.length) return Promise.resolve();
  return Promise.race([Promise.all(anims.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2600))]);
}

export async function initHero() {
  const pin = document.getElementById('hero-pin');
  const stage = document.getElementById('top');
  const canvas = document.getElementById('hf-canvas');
  if (!pin || !stage || !canvas) return;

  const reduced = prefersReducedMotion();
  if (reduced) root.classList.add('reduced-motion');

  const [{ detectTier, createEngine }, studio, { createSound }] = await Promise.all([
    import('./film/engine.js'), VERSION === '4' ? import('./film/hero-studio-v4.js') : VERSION === '3' ? import('./film/hero-studio-v3.js') : VERSION === '2' ? import('./film/hero-studio-v2.js') : import('./film/hero-studio.js'), import('./film/sound.js'),
  ]).catch((err) => { console.error('[hero] módulos do filme falharam', err); return [{}, null, {}]; }); // sem os módulos: studio fica vazio e o hero cai para o estático
  const tier = studio ? detectTier() : 0;
  if (!tier) { root.classList.add('no-film'); return; }
  const { createHeroFilm, HERO_SHOTS, FILM_SECONDS, FINALE } = studio;
  const NAMES = studio.SHOT_NAMES || SHOT_NAMES;
  const UI_OUT = studio.UI_OUT ?? 2;              // v2: legendas e barra saem durante a cascata
  const EXIT = studio.TIMELINE?.exit;
  const V2 = VERSION !== '1';   // v2 e v3 dividem a camada HTML (saída, encaixe, abertura em traço)
  const { STAGE_OUT, SNAPS } = studio;

  const title = document.getElementById('hf-title');
  const mine = (el) => !el.dataset.v || el.dataset.v === VERSION;
  const subs = [...stage.querySelectorAll('.hf-sub-item')].filter(mine);
  const chs = [...stage.querySelectorAll('.hf-ch')].filter(mine);
  const hudSc = document.getElementById('hf-sc');
  const hudTc = document.getElementById('hf-tc');
  const hudTemp = document.getElementById('hf-temp');
  const tags = {};
  stage.querySelectorAll('[data-tag]').forEach((el) => { tags[el.dataset.tag] = el; });

  const timecode = (T) => {
    const f = Math.floor(T * FILM_SECONDS * 24);
    return `00:${pad(Math.floor(f / 1440))}:${pad(Math.floor(f / 24) % 60)}:${pad(f % 24)}`;
  };
  const filmTop = () => pin.getBoundingClientRect().top + window.scrollY;
  const scrollToT = (T) => {
    const range = pin.offsetHeight - window.innerHeight;
    window.scrollTo({ top: filmTop() + range * T, behavior: reduced ? 'auto' : 'smooth' });
  };
  // "Pular filme" e links para os Trabalhos: salto direto (rolagem suave atravessaria o filme inteiro)
  const jumpToWork = (e) => {
    const target = document.getElementById('trabalhos');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    history.replaceState(null, '', '#trabalhos');
  };
  stage.querySelectorAll('a[href="#trabalhos"]').forEach((a) => a.addEventListener('click', jumpToWork));

  let lastSub = -2, lastShot = -1;
  const setShotUi = (shot) => {
    lastShot = shot;
    const L = lang();
    hudSc.textContent = `SC ${pad(shot + 1)} · ${NAMES[shot][L]}`;
    chs.forEach((c) => { if (+c.dataset.shot === shot) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current'); });
  };
  document.addEventListener('plm:lang', () => { if (lastShot >= 0) setShotUi(lastShot); });

  function ui({ T, shot }) {
    const out = ease.move(seg(T, 0.012, 0.05));
    stage.style.setProperty('--out', out.toFixed(4));
    title.classList.toggle('is-gone', out > 0.98);
    if (V2) {
      // v2: legendas e barra saem antes do corte; o estúdio vira a página e os cartões de Trabalhos assumem
      stage.style.setProperty('--fade', ease.move(seg(T, UI_OUT - 0.03, 0.03)).toFixed(4));
      stage.style.setProperty('--exit', ease.move(seg(T, UI_OUT - 0.02, 0.03)).toFixed(4));
      stage.style.setProperty('--stage-out', ease.move(seg(T, STAGE_OUT[0], STAGE_OUT[1])).toFixed(4));
    } else {
      stage.style.setProperty('--fade', ease.move(seg(T, EXIT ? EXIT[0] : FINALE, 0.05)).toFixed(4));
    }
    // depois do corte final a legenda vira o cartão de encerramento (fica até a passagem para os Trabalhos)
    const sub = T < 0.04 || T >= UI_OUT ? -1 : T >= FINALE ? subs.length - 1 : shot;
    if (sub !== lastSub) { lastSub = sub; subs.forEach((s, k) => s.classList.toggle('is-on', k === sub)); }
    if (shot !== lastShot) setShotUi(shot);
    hudTc.textContent = timecode(T);
    chs.forEach((c) => {
      const s = HERO_SHOTS[+c.dataset.shot];
      c.style.setProperty('--p', seg(T, s.start, s.end - s.start).toFixed(3));
    });
  }

  chs.forEach((c) => c.addEventListener('click', () => scrollToT(HERO_SHOTS[+c.dataset.shot].start + 0.02)));

  // altura real da barra de controles → CSS (no celular ela quebra em linhas e muda com o idioma)
  const bar = stage.querySelector('.hf-bar');
  if (bar && 'ResizeObserver' in window) new ResizeObserver(() => stage.style.setProperty('--bar-h', `${bar.offsetHeight}px`)).observe(bar);

  const sound = createSound();
  let engine, hero;
  try {
    engine = await createEngine({ canvas, stage, pin, tier });
    hero = await createHeroFilm(engine, { sound, onTick: ui, tags });
  } catch (err) {
    console.error('[hero] filme indisponível, mantendo hero estático', err);
    root.classList.add('no-film');
    return;
  }
  engine.canvas = canvas;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('no-film'); engine.stop(); });

  /* temperamento + som */
  const chips = [...stage.querySelectorAll('[data-temp]')];
  const pick = (b) => {
    chips.forEach((c) => { const on = c === b; c.setAttribute('aria-checked', String(on)); c.tabIndex = on ? 0 : -1; });
    hero.setTemp(b.dataset.temp);
    hudTemp.dataset.pt = b.dataset.pt; hudTemp.dataset.en = b.dataset.en;
    hudTemp.innerHTML = b.dataset[lang()];
    hero.beat();
    sound.tick();
  };
  chips.forEach((b, i) => {
    b.addEventListener('click', () => pick(b));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = chips[(i + d + chips.length) % chips.length];
      n.focus(); pick(n);
    });
  });
  const snd = document.getElementById('hf-snd');
  snd?.addEventListener('click', () => snd.setAttribute('aria-pressed', String(sound.toggle())));
  /* "Pausar movimento" (WCAG 2.2.2): para vídeos, deriva e loops na página toda; a rolagem e o cursor continuam */
  const pauseBtn = document.getElementById('hf-pause');
  const syncPause = () => pauseBtn?.setAttribute('aria-pressed', String(motionPaused()));
  syncPause();
  pauseBtn?.addEventListener('click', () => { setMotionPaused(!motionPaused()); syncPause(); hero.setPaused?.(motionPaused()); });

  /* v2: pontos de repouso — quando a rolagem para a poucos passos de um quadro de leitura, assenta nele.
     Só perto (±2,2% do filme), nunca no topo, nunca durante um toque; ?snap=0 desliga (testes). */
  if (V2 && SNAPS?.length && new URLSearchParams(location.search).get('snap') !== '0') {
    let timer = 0, touching = false, settling = false;
    addEventListener('touchstart', () => { touching = true; }, { passive: true });
    addEventListener('touchend', () => { touching = false; arm(); }, { passive: true });
    const settle = () => {
      if (touching || settling) return;
      const range = pin.offsetHeight - window.innerHeight;
      const T = (window.scrollY - filmTop()) / range;
      if (T < 0.03 || T > 0.8) return;
      let best = null;
      for (const s of SNAPS) if (Math.abs(s - T) < 0.022 && (best === null || Math.abs(s - T) < Math.abs(best - T))) best = s;
      if (best === null || Math.abs(best - T) * range < 6) return;
      settling = true;
      window.scrollTo({ top: filmTop() + best * range, behavior: reduced ? 'auto' : 'smooth' });
      setTimeout(() => { settling = false; }, 700);
    };
    function arm() { clearTimeout(timer); timer = setTimeout(settle, 180); }
    addEventListener('scroll', () => { if (!settling) arm(); }, { passive: true });
  }

  await engine.start();
  // v2: o filme entra quando o desenho da abertura termina (o SVG em traço fino), no mesmo traço; aí a tinta se espalha
  if (V2) await lineDrawing(stage);
  root.classList.add('film-ready');
  if (V2) setTimeout(() => hero.ink?.(), 240);
  window.__plmFilm = engine;   // inspeção e testes
}
