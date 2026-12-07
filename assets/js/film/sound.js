/**
 * Filme — trilha sintetizada (Web Audio, nenhum arquivo). Desligada por padrão.
 *   drone   dois osciladores desafinados num passa-baixa que abre conforme o filme avança
 *   whoosh  ruído filtrado cujo volume segue a velocidade da rolagem (a "câmera" passando)
 *   kick    batida curta no tempo forte · tick: clique de interface
 */
export function createSound() {
  let ctx = null, master, droneF, droneG, whooshG, whooshF, noiseBuf;
  let on = false;

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);

    droneF = ctx.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 180; droneF.Q.value = 4;
    droneG = ctx.createGain(); droneG.gain.value = 0.05;
    droneF.connect(droneG); droneG.connect(master);
    [55, 55.4, 82.4].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = i === 2 ? 0.6 : 0.35;
      o.connect(g); g.connect(droneF); o.start();
    });

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    whooshF = ctx.createBiquadFilter(); whooshF.type = 'bandpass'; whooshF.frequency.value = 600; whooshF.Q.value = 0.9;
    whooshG = ctx.createGain(); whooshG.gain.value = 0;
    n.connect(whooshF); whooshF.connect(whooshG); whooshG.connect(master); n.start();
  }

  return {
    get on() { return on; },
    toggle() {
      if (!ctx) build();
      on = !on;
      if (on) ctx.resume();
      master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.25);
      return on;
    },
    /** progresso do filme (0..1) e velocidade da rolagem */
    update(T, vel) {
      if (!on || !ctx) return;
      const t = ctx.currentTime;
      droneF.frequency.setTargetAtTime(160 + T * 900, t, 0.3);
      const v = Math.min(1, Math.abs(vel) * 6);
      whooshG.gain.setTargetAtTime(v * 0.22, t, 0.08);
      whooshF.frequency.setTargetAtTime(400 + v * 2200, t, 0.08);
    },
    kick(strength = 1) {
      if (!on || !ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      g.gain.setValueAtTime(0.55 * strength, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
    },
    tick() {
      if (!on || !ctx) return;
      const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.06);
    },
  };
}
