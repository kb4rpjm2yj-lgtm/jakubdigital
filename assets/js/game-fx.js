/* JakubDigital — herní efekty pro diagnostickou hru „30 sekund“
 * Lehká vrstva bez knihoven: canvas částice, count-up, volitelný WebAudio zvuk.
 * Respektuje prefers-reduced-motion a nesmí nikdy rozbít hru.
 */
(() => {
  'use strict';

  const reduced = () => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { return true; }
  };

  const state = {
    canvas: null,
    ctx: null,
    particles: [],
    raf: null,
    running: false,
    soundOn: false,
    audioCtx: null
  };

  /* ---------- canvas částice ---------- */

  function resize() {
    if (!state.canvas) return;
    const rect = state.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    state.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedParticles() {
    if (!state.canvas) return;
    const rect = state.canvas.getBoundingClientRect();
    const count = Math.max(14, Math.min(34, Math.round(rect.width / 26)));
    state.particles = [];
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        r: 0.7 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        a: 0.10 + Math.random() * 0.22,
        hue: Math.random() > 0.72 ? 'orange' : 'ink'
      });
    }
  }

  function render() {
    if (!state.running || !state.ctx || !state.canvas) return;
    const rect = state.canvas.getBoundingClientRect();
    const ctx = state.ctx;
    ctx.clearRect(0, 0, rect.width, rect.height);

    state.particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -10) p.x = rect.width + 10;
      if (p.x > rect.width + 10) p.x = -10;
      if (p.y < -10) p.y = rect.height + 10;
      if (p.y > rect.height + 10) p.y = -10;
      ctx.beginPath();
      ctx.fillStyle = p.hue === 'orange' ? `rgba(236,100,68,${p.a})` : `rgba(27,39,35,${p.a * 0.55})`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // doznívající částice výbuchu
    state.particles.forEach((p) => {
      if (!p.burst) return;
      p.x += p.vx * 3.2;
      p.y += p.vy * 3.2;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.life -= 0.012;
      if (p.life <= 0) p.dead = true;
    });
    state.particles = state.particles.filter((p) => !p.dead);

    state.raf = window.requestAnimationFrame(render);
  }

  function start() {
    if (state.running || !state.canvas || reduced()) return;
    state.running = true;
    resize();
    seedParticles();
    state.raf = window.requestAnimationFrame(render);
  }

  function stop() {
    state.running = false;
    if (state.raf) window.cancelAnimationFrame(state.raf);
    state.raf = null;
  }

  function burst(x, y, amount = 26) {
    if (!state.canvas || reduced()) return;
    const rect = state.canvas.getBoundingClientRect();
    const cx = typeof x === 'number' ? x : rect.width / 2;
    const cy = typeof y === 'number' ? y : rect.height * 0.42;
    for (let i = 0; i < amount; i += 1) {
      const angle = (Math.PI * 2 * i) / amount + Math.random() * 0.4;
      const speed = 1.4 + Math.random() * 2.6;
      state.particles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1 + Math.random() * 2.4,
        a: 0.5 + Math.random() * 0.4,
        life: 1,
        burst: true,
        hue: i % 3 === 0 ? 'orange' : 'ink'
      });
    }
  }

  /* ---------- zvuk (volitelně, až po kliknutí) ---------- */

  function ensureAudio() {
    if (state.audioCtx) return state.audioCtx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      state.audioCtx = new Ctx();
      return state.audioCtx;
    } catch (error) { return null; }
  }

  function tone(freq, duration = 0.08, type = 'sine', gain = 0.05) {
    if (!state.soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      vol.gain.value = 0;
      osc.connect(vol);
      vol.connect(ctx.destination);
      const now = ctx.currentTime;
      vol.gain.linearRampToValueAtTime(gain, now + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (error) { /* zvuk nesmí rozbít hru */ }
  }

  const sounds = {
    click: () => tone(520, 0.06, 'triangle', 0.04),
    advance: () => { tone(660, 0.07, 'sine', 0.045); window.setTimeout(() => tone(880, 0.09, 'sine', 0.04), 70); },
    success: () => { [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => tone(f, 0.16, 'sine', 0.05), i * 90)); },
    timeout: () => { tone(220, 0.18, 'sine', 0.05); window.setTimeout(() => tone(180, 0.22, 'sine', 0.04), 140); }
  };

  function setSound(on) {
    state.soundOn = Boolean(on);
    if (state.soundOn) ensureAudio();
  }

  function soundEnabled() { return state.soundOn; }

  /* ---------- count-up ---------- */

  function countUp(el, to, duration = 700, suffix = '') {
    if (!el) return;
    if (reduced()) { el.textContent = to + suffix; return; }
    const start = performance.now();
    const from = 0;
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(from + (to - from) * eased) + suffix;
      if (progress < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  /* ---------- API ---------- */

  window.jdFx = {
    attach(canvas) {
      state.canvas = canvas;
      if (!canvas) return;
      state.ctx = canvas.getContext('2d');
      if (!state.ctx) return;
      window.addEventListener('resize', () => { if (state.running) { resize(); seedParticles(); } });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else if (state.canvas && state.canvas.closest('.diag-backdrop.open')) start();
      });
    },
    start, stop, burst, countUp, setSound, soundEnabled, sounds,
    prefersReducedMotion: reduced
  };
})();
