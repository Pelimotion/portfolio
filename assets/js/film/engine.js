/**
 * Filme — motor compartilhado (hero e Processo).
 * Um estúdio 3D real: renderer WebGL com antialias, sombras suaves, tone mapping AgX e um ambiente
 * de softboxes neutro para os reflexos. A rolagem é a agulha da linha do tempo (com inércia) e o
 * cursor é luz e câmera. Sem pós-produção pesada: a imagem vem da luz, não de efeito.
 */
import { onFrame, clamp, prefersReducedMotion, motionPaused } from '../motion.js';

const THREE_URL = '/assets/vendor/three.module.min.js';

/** devolve o controle ao navegador entre etapas pesadas (sem tarefas longas → INP e TBT baixos) */
export const yieldToMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

/** 0 = sem filme (sem WebGL2 ou GPU por software) · 1 = médio · 2 = alto */
let tierCache = null;
export function detectTier() {
  if (tierCache === null) tierCache = probeTier();
  return tierCache;
}
function probeTier() {
  const q = new URLSearchParams(location.search).get('q');
  if (q === 'off') return 0;
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return 0;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (q === 'mid') return 1;
  if (q === 'high') return 2;
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) return 0;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 700;
  const cores = navigator.hardwareConcurrency || 4;
  if (navigator.connection?.saveData || coarse || small || cores <= 4) return 1;
  return 2;
}

/** ambiente de estúdio procedural (caixa escura + softboxes neutros) — reflexos discretos, sem HDRI */
function studioEnv(THREE, renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.BackSide })));
  const soft = (w, h, k, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff6ee).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot);
    env.add(m);
  };
  soft(10, 4, 3.2, [0, 9.5, 0], [Math.PI / 2, 0, 0]);       // teto
  soft(2.4, 10, 1.6, [-9.5, 2, 3], [0, Math.PI / 2, 0]);    // lateral
  soft(8, 2, 0.7, [0, 1, 9.5], [0, Math.PI, 0]);            // rebatedor frontal
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.06).texture;
  pmrem.dispose();
  env.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

export async function createEngine({ canvas, stage, pin, tier, fov = 30, background = 0x0b0b0b }) {
  const THREE = await import(THREE_URL);
  await yieldToMain();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  await yieldToMain();

  const maxDpr = tier >= 2 ? 1.75 : 1.5;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(background, 9, 24);
  await yieldToMain();
  scene.environment = studioEnv(THREE, renderer);
  await yieldToMain();
  scene.environmentIntensity = 0.35;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 120);
  camera.position.set(0, 1.6, 9);

  const bgColor = new THREE.Color(background);
  const setBackground = (hex) => { bgColor.setHex(hex); scene.background.copy(bgColor); scene.fog.color.copy(bgColor); };

  /* ── tamanho ── */
  const view = { w: 1, h: 1, aspect: 1, mobile: false };
  const resize = () => {
    const r = stage.getBoundingClientRect();
    view.w = Math.max(1, Math.round(r.width));
    view.h = Math.max(1, Math.round(r.height));
    view.aspect = view.w / view.h;
    view.mobile = view.w < 900;
    renderer.setPixelRatio(dpr);
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.aspect;
    applyOffset();
    api.onResize?.(view);
  };

  /** desloca o centro de projeção (fração da largura/altura): a composição sai do eixo sem mexer na câmera */
  const shift = { x: 0, y: 0 };
  function applyOffset() {
    const w = view.w, h = view.h;
    if (Math.abs(shift.x) < 1e-4 && Math.abs(shift.y) < 1e-4) camera.clearViewOffset();
    else camera.setViewOffset(w, h, -shift.x * w, -shift.y * h, w, h);
    camera.updateProjectionMatrix();
  }
  const setShift = (x, y) => { shift.x = x; shift.y = y; applyOffset(); };

  /** ponto do mundo → pixels do palco (para rótulos HTML) */
  const pv = new THREE.Vector3();
  const project = (v, out = {}) => {
    pv.copy(v).project(camera);
    out.x = (pv.x * 0.5 + 0.5) * view.w; out.y = (-pv.y * 0.5 + 0.5) * view.h; out.z = pv.z;
    out.visible = pv.z > -1 && pv.z < 1 && out.x > -40 && out.x < view.w + 40 && out.y > -40 && out.y < view.h + 40;
    return out;
  };

  /* ── cursor ── */
  const pointer = { x: 0, y: -0.2, sx: 0, sy: -0.2, vx: 0, vy: 0, on: 0, onT: 0, lastMove: 0, clicks: [] };
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onMove = (e) => {
    const r = stage.getBoundingClientRect();
    pointer.lastMove = performance.now();
    if (e.pointerType === 'touch') {
      // toque: arrastar na horizontal conduz luz e câmera (o vertical continua sendo a rolagem do navegador)
      if (!touch.on) return;
      pointer.x = clamp(touch.x0 + ((e.clientX - touch.cx) / r.width) * 2.4, -1, 1);
      return;
    }
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.onT = 1;
  };
  const touch = { on: false, cx: 0, x0: 0 };
  const touchEnd = (e) => { if (e.pointerType === 'touch') touch.on = false; };
  stage.addEventListener('pointermove', onMove, { passive: true });
  stage.addEventListener('pointerleave', () => { pointer.onT = 0; });
  stage.addEventListener('pointerup', touchEnd);
  stage.addEventListener('pointercancel', touchEnd);
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, input, [role="radio"]')) return;
    if (e.pointerType === 'touch') { touch.on = true; touch.cx = e.clientX; touch.x0 = pointer.x; pointer.lastMove = performance.now(); return; }
    onMove(e);
    pointer.clicks.push({ x: pointer.x, y: pointer.y });
  });

  /* ── rolagem → linha do tempo ── */
  const scrub = { p: 0, T: 0, vel: 0 };
  const readScroll = () => {
    const r = pin.getBoundingClientRect();
    // altura estável (não pula quando a barra de endereço do iOS recolhe)
    const range = Math.max(1, r.height - (document.documentElement.clientHeight || window.innerHeight));
    scrub.p = clamp(-r.top / range, 0, 1);
  };

  /* ── projeção do cursor no chão (y = 0) ── */
  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const v2 = new THREE.Vector2();
  const floorAt = (nx, ny, out = new THREE.Vector3()) => {
    v2.set(nx, ny);
    ray.setFromCamera(v2, camera);
    if (!ray.ray.intersectPlane(floor, out)) out.set(0, 0, -20);
    if (out.length() > 40) out.setLength(40);
    return out;
  };

  /* ── qualidade adaptativa ── */
  // resolução dinâmica com histerese: desce rápido quando a GPU sofre, sobe devagar quando sobra folga
  const perf = { acc: 0, n: 0, good: 0 };
  const maxDprDevice = Math.min(window.devicePixelRatio || 1, maxDpr);
  const adapt = (dt) => {
    perf.acc += dt; perf.n++;
    if (perf.n < 90) return;
    const avg = perf.acc / perf.n;
    perf.acc = 0; perf.n = 0;
    if (avg > 21 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); perf.good = 0; resize(); return; }
    perf.good = avg < 17.5 ? perf.good + 1 : 0;
    if (perf.good >= 4 && dpr < maxDprDevice) { dpr = Math.min(maxDprDevice, dpr + 0.25); perf.good = 0; resize(); }
  };

  /* ── loop ── */
  let running = false;
  let inView = true;
  let off = null;
  let time = 0;    // relógio da vida (para com "Pausar movimento")
  let clock = 0;   // relógio real (transições que a rolagem pediu terminam mesmo pausado)
  const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; api.onVisible?.(inView); tick(); }, { rootMargin: '10% 0px' });
  io.observe(pin);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  // ritmo de quadros: em aparelhos de nível médio, sem rolagem nem cursor/toque há 1,5 s, o ambiente
  // segue a 30 qps (metade da bateria); qualquer gesto volta a 60 no mesmo quadro
  let pending = 0;
  const frame = (now, dtMs) => {
    if (!inView) return;
    readScroll();
    pending += dtMs;
    const calm = tier < 2 && Math.abs(scrub.p - scrub.T) < 1e-4 && performance.now() - pointer.lastMove > 1500 && !pointer.clicks.length;
    if (calm && pending < 30) return;
    dtMs = pending; pending = 0;
    const dt = Math.min(dtMs, 50) / 1000;
    clock += dt;
    if (!motionPaused()) time += dt;
    const prevT = scrub.T;
    scrub.T += (scrub.p - scrub.T) * (1 - Math.exp(-dt * 4.2));   // inércia da agulha
    if (Math.abs(scrub.p - scrub.T) < 1e-5) scrub.T = scrub.p;
    const rawVel = (scrub.T - prevT) / Math.max(dt, 1e-3);
    scrub.vel += (rawVel - scrub.vel) * (1 - Math.exp(-dt * 10));

    const pk = 1 - Math.exp(-dt * 5);
    const px = pointer.sx, py = pointer.sy;
    pointer.sx += (pointer.x - pointer.sx) * pk;
    pointer.sy += (pointer.y - pointer.sy) * pk;
    pointer.vx = (pointer.sx - px) / Math.max(dt, 1e-3);
    pointer.vy = (pointer.sy - py) / Math.max(dt, 1e-3);
    const tgtOn = fine ? pointer.onT : 0;
    pointer.on += (tgtOn - pointer.on) * (1 - Math.exp(-dt * 2.5));

    api.update?.({ time, clock, dt, T: scrub.T, vel: scrub.vel, pointer, view, paused: motionPaused() });
    renderer.render(scene, camera);
    pointer.clicks.length = 0;
    if (!calm) adapt(dtMs);
  };

  function tick() {
    const want = running && inView;
    if (want && !off) off = onFrame(frame);
    if (!want && off) { off(); off = null; }
  }

  const api = {
    THREE, renderer, scene, camera, pointer, scrub, view, tier,
    reduced: prefersReducedMotion(),
    get paused() { return motionPaused(); },
    stage, floorAt, setBackground, setShift, project,
    get dpr() { return dpr; },
    update: null, onResize: null, onVisible: null,
    /** compila os shaders em paralelo (KHR_parallel_shader_compile) antes do primeiro quadro: sem engasgo ao começar */
    async start() {
      resize(); readScroll(); scrub.T = scrub.p;
      try { await renderer.compileAsync?.(scene, camera); } catch (err) { /* compila no 1º quadro */ }
      running = true; tick();
    },
    stop() { running = false; tick(); },
    dispose() { api.stop(); io.disconnect(); ro.disconnect(); renderer.dispose(); },
  };
  return api;
}
