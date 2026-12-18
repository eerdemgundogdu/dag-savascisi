'use strict';
const $ = id => document.getElementById(id);
addEventListener('error', e => {
  const b = $('err'); b.style.display = 'block';
  b.textContent += 'Hata: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')\n';
});

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => (((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= .5; } return s; }
function ridged(x, y, o) {
  let s = 0, a = .5, f = 1, w = 1;
  for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x * f + 7.3, y * f + 1.7) * 2 - 1); n *= n; n *= w; w = Math.min(1, n * 2); s += a * n; f *= 2.1; a *= .5; }
  return s;
}
function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* Sesler kodla üretilir, ses dosyası yok. */
const Sfx = (() => {
  let ctx, master, noiseBuf;
  function ac() {
    if (!ctx) {
      ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function env(vol, dur, delay) {
    const g = ctx.createGain(), t = ctx.currentTime + delay;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    g.connect(master); return g;
  }
  function tone(f, dur, type, vol, to, delay = 0) {
    ac(); const o = ctx.createOscillator(), t = ctx.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.connect(env(vol, dur, delay)); o.start(t); o.stop(t + dur + .05);
  }
  function burst(dur, vol, freq, q, to, delay = 0) {
    ac(); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + delay; s.buffer = noiseBuf;
    f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(f); f.connect(env(vol, dur, delay)); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  let windOn = false;
  const safe = fn => (...a) => { try { fn(...a); } catch (e) { /* ses yoksa oyun sürer */ } };
  return {
    wind: safe(() => {
      if (windOn) return; windOn = true; ac();
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = .08;
      lfo.frequency.value = .12; lg.gain.value = 190; lfo.connect(lg); lg.connect(f.frequency);
      s.connect(f); f.connect(g); g.connect(master); s.start(); lfo.start();
    }),
    swing: safe(() => burst(.22, .5, 500, 1.4, 2400)),
    hit: safe(() => { tone(140, .16, 'square', .22, 45); burst(.09, .7, 2600, .8); }),
    hurt: safe(() => tone(220, .28, 'sawtooth', .22, 70)),
    die: safe(() => { tone(160, .6, 'sawtooth', .2, 35); burst(.4, .3, 400, 1, 100); }),
    step: safe(water => burst(.07, water ? .22 : .1, water ? 900 : 260, water ? .7 : 1.5)),
    jump: safe(() => burst(.15, .2, 300, 1, 700)),
    splash: safe(() => { burst(.5, .55, 900, .6, 250); burst(.3, .25, 3000, .5, 800, .05); }),
    coin: safe(() => { tone(988, .09, 'triangle', .25); tone(1319, .22, 'triangle', .25, 0, .07); }),
    chest: safe(() => { burst(.3, .35, 220, 3, 500); tone(523, .3, 'triangle', .2, 0, .18); tone(784, .4, 'triangle', .2, 0, .3); }),
    level: safe(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, 'triangle', .25, 0, i * .09))),
    card: safe(() => burst(.08, .3, 1800, 1)),
    win: safe(() => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .4, 'triangle', .22, 0, i * .11))),
    lose: safe(() => [392, 330, 262].forEach((f, i) => tone(f, .4, 'sine', .25, 0, i * .18))),
    drink: safe(() => { tone(300, .1, 'sine', .25, 600); tone(350, .1, 'sine', .25, 700, .12); })
  };
})();

/* Malzeme renkleri sRGB yazılır, ışık hesabı doğrusal yapılır: bir kez dönüştür. */
function linMat(m) {
  if (!m || m.userData.lin) return;
  m.userData.lin = true;
  if (m.color) m.color.convertSRGBToLinear();
  if (m.emissive) m.emissive.convertSRGBToLinear();
}
const linTree = o => o.traverse(c => { if (c.material) [].concat(c.material).forEach(linMat); });
