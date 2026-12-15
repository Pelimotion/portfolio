/**
 * Processo — "A sala de montagem". Cola entre a seção #processo e o estúdio 3D (assets/js/film/process-sets.js):
 * a rolagem pelos passos é a agulha do plano-sequência; o configurador (quem chega × escala) refaz o
 * set ao vivo; o trilho de clipes na base é a linha do tempo clicável. Sem WebGL2 / GPU por software
 * a seção vira lista editorial (o texto do configurador continua funcionando).
 */
import { clamp, prefersReducedMotion, lang } from './motion.js';
import { flag } from './flags.js';

const V2 = flag('proc') === 'v2';

const ENTRY = {
  marca: { pt: 'Direto com a marca: cuidamos do movimento de ponta a ponta — da estratégia à última peça veiculada.', en: 'Directly with the brand: we take motion end to end — from strategy to the last piece on air.' },
  house: { pt: 'Com o time interno: criamos o sistema e as ferramentas para a casa produzir com consistência, e entramos nas peças-chave.', en: 'With the in-house team: we build the system and tools so the house can produce consistently, and we take on the key pieces.' },
  agencia: { pt: 'Com a agência: viramos o braço de motion, 3D e CGI da criação — da ideia aprovada a todos os formatos.', en: 'With the agency: we become the motion, 3D and CGI arm of the creative team — from approved idea to every format.' },
  produtora: { pt: 'Com a produtora: assumimos motion, CGI e pós, ou dividimos a produção inteira, do set à entrega.', en: 'With the production company: we take on motion, CGI and post, or share the whole production, from set to delivery.' },
};

export async function initProcess() {
  const root = document.getElementById('pr');
  const canvas = document.getElementById('pr-canvas');
  if (!root || !canvas) return;
  const stage = root.querySelector('.pr-stage');
  const labelRoot = root.querySelector('.pr-labels');
  const steps = [...root.querySelectorAll('.pr-step')];
  const clips = [...root.querySelectorAll('.pr-clip')];
  const hudN = root.querySelector('.pr-hud-n');
  const hudT = root.querySelector('.pr-hud-t');
  const entry = document.getElementById('pr-entry');
  const teamOut = document.getElementById('pr-team');
  const delivOut = document.getElementById('pr-deliv');
  const whoBtns = [...document.querySelectorAll('[data-who]')];
  const scaleBtns = [...document.querySelectorAll('[data-scale]')];
  const reduced = prefersReducedMotion();
  const st = { who: 'marca', scale: 'remoto', step: -1 };
  let sets = null;   // { ROLES, DELIV, BY_WHO, ON_SITE } quando o módulo carrega

  /* ── conteúdo textual (também é o fallback) ── */
  const FALLBACK = {
    hub: { pt: 'Direção criativa', en: 'Creative direction' },
    lean: [{ pt: 'Motion design', en: 'Motion design' }, { pt: '3D / CGI', en: '3D / CGI' }, { pt: 'Edição', en: 'Editing' }, { pt: 'Som', en: 'Sound' }],
    large: [{ pt: 'Produção', en: 'Production' }, { pt: 'Captação', en: 'Camera crew' }, { pt: 'Fotografia', en: 'Cinematography' }, { pt: 'Cenografia', en: 'Set design' }, { pt: 'Técnica LED', en: 'LED tech' }, { pt: 'Operação ao vivo', en: 'Live ops' }, { pt: 'Pós-produção', en: 'Post-production' }],
  };
  function setLists(swap = true) {
    const L = lang();
    if (entry) {
      entry.textContent = ENTRY[st.who][L];
      if (swap && !reduced) { entry.classList.remove('swap'); void entry.offsetWidth; entry.classList.add('swap'); }
    }
    if (teamOut) {
      const r = sets?.ROLES || FALLBACK;
      teamOut.textContent = [r.hub, ...r.lean, ...(st.scale === 'local' ? r.large : [])].map((x) => x[L]).join(' · ');
    }
    if (delivOut && sets) {
      const on = new Set(sets.BY_WHO[st.who] || []);
      if (st.scale === 'local') sets.ON_SITE.forEach((d) => on.add(d));
      delivOut.textContent = sets.DELIV.filter((d) => on.has(d.id)).map((d) => d[L]).join(' · ');
    }
  }
  let film = null;
  const radio = (btns, attr, val) => btns.forEach((b) => { const on = b.dataset[attr] === val; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  const bindRadios = (btns, attr, apply) => btns.forEach((b, i) => {
    b.addEventListener('click', () => { apply(b.dataset[attr]); radio(btns, attr, b.dataset[attr]); setLists(); });
    b.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      const n = btns[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length];
      n.focus(); n.click();
    });
  });
  bindRadios(whoBtns, 'who', (v) => { st.who = v; film?.setWho(v); });
  bindRadios(scaleBtns, 'scale', (v) => { st.scale = v; film?.setScale(v); });
  document.addEventListener('plm:lang', () => { setLists(false); syncHud(); });
  setLists(false);

  /* ── HUD / passos ── */
  function syncHud() {
    if (st.step < 0) return;
    if (hudN) hudN.textContent = String(st.step + 1).padStart(2, '0');
    if (hudT) hudT.textContent = steps[st.step].querySelector('h3')?.textContent || '';
    steps.forEach((el, i) => el.classList.toggle('is-active', i === st.step));
    clips.forEach((c, i) => {
      c.setAttribute('aria-label', steps[i].querySelector('h3')?.textContent || '');
      if (i === st.step) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current');
    });
  }
  function setStep(n) { if (n !== st.step) { st.step = n; syncHud(); } }
  clips.forEach((c) => c.addEventListener('click', () => {
    const r = steps[+c.dataset.go].getBoundingClientRect();
    window.scrollBy({ top: r.top + r.height / 2 - readLine(), behavior: reduced ? 'auto' : 'smooth' });
  }));

  /** posição contínua entre os passos (0..3) lida pelas caixas dos textos: a agulha do plano-sequência */
  /** linha de leitura: no desktop o meio da tela; no celular o meio da área abaixo do palco fixo */
  const readLine = () => {
    const vh = window.innerHeight;
    return window.innerWidth < 900 ? (stage.getBoundingClientRect().bottom + vh) / 2 : vh / 2;
  };
  function getU() {
    const line = readLine();
    const c = steps.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    if (line <= c[0]) return (line - c[0]) / Math.max(1, c[1] - c[0]);
    for (let i = 0; i < c.length - 1; i++) if (line < c[i + 1]) return i + (line - c[i]) / Math.max(1, c[i + 1] - c[i]);
    return c.length - 1;
  }
  function paintClips(u) {
    clips.forEach((el, i) => { el.firstElementChild.style.transform = `scaleX(${clamp(u - i + 0.5, 0, 1).toFixed(3)})`; });
  }
  // sem filme (fallback): ainda marca o passo ativo pela rolagem
  const fallbackStep = () => { const u = getU(); setStep(clamp(Math.round(u), 0, 3)); paintClips(u); };
  const goStatic = () => { root.classList.add('pr-static'); steps.forEach((el) => el.classList.add('is-active')); window.removeEventListener('scroll', fallbackStep); };
  setStep(0);
  window.addEventListener('scroll', fallbackStep, { passive: true });

  /* ── v2: contador do time (01 → N) e configurador dentro do palco ── */
  const countEl = root.querySelector('.pr-count');
  const countN = countEl?.querySelector('.pr-count-n');
  const countLive = document.getElementById('pr-count-live');
  let liveTimer = 0;
  function paintTeam({ count, total, show }) {
    if (!countEl) return;
    countEl.classList.toggle('is-on', show);
    if (countN) countN.textContent = String(count).padStart(2, '0');
    // leitor de tela: só o número final, e só depois que a contagem para
    clearTimeout(liveTimer);
    if (show && count === total && countLive) liveTimer = setTimeout(() => {
      countLive.textContent = lang() === 'en' ? `Team: ${total} people` : `Time: ${total} pessoas`;
    }, 600);
  }
  // o configurador só entra no palco quando o filme existe (sem WebGL ele fica acima da lista editorial)
  const dockConfig = () => {
    const cfg = document.querySelector('#processo .pr-config');
    if (cfg && stage) { stage.append(cfg); cfg.classList.add('pr-config--hud'); }
  };

  /* ── filme: carrega só perto da seção ── */
  let started = false;
  const boot = async () => {
    if (started) return; started = true;
    try {
      const [{ detectTier, createEngine }, mod] = await Promise.all([import('./film/engine.js'), V2 ? import('./film/process-story.js') : import('./film/process-sets.js')]);
      sets = mod;
      setLists(false);
      const tier = detectTier();
      if (!tier) { goStatic(); return; }
      const engine = await createEngine({ canvas, stage, pin: root, tier, fov: 30 });
      film = mod.createProcessFilm(engine, {
        labelRoot, getLang: lang, getU,
        onTick: ({ u, step }) => { setStep(step); paintClips(u); },
        onTeam: V2 ? paintTeam : undefined,
      });
      film.setWho(st.who); film.setScale(st.scale);
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); engine.stop(); goStatic(); });
      await engine.start();
      window.removeEventListener('scroll', fallbackStep);
      root.classList.add('pr-ready');
      if (V2) dockConfig();
      window.__plmProcess = engine;
    } catch (err) {
      console.error('[processo] filme indisponível, mantendo lista editorial', err);
      goStatic();
    }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); boot(); } }, { rootMargin: '900px 0px' });
    io.observe(root);
  } else boot();
  // aquece o estúdio em ociosidade (compilar shaders durante a rolagem causa um engasgo de ~100 ms)
  if (!navigator.connection?.saveData) {
    const warm = () => (window.requestIdleCallback || setTimeout)(() => boot(), { timeout: 4000 });
    window.addEventListener('load', () => setTimeout(warm, 3500), { once: true });
  }
}
