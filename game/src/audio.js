// audio.js — every sound is synthesized with WebAudio. No audio files.
// Whistle, kick thump, crowd cheer and UI clicks, all generated in code.

let ctx = null;
let muted = false;
let cheerNodes = null;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopCheer();
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.6;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur);
}

export function playWhistle(blasts = 1) {
  ensureAudio();
  for (let i = 0; i < blasts; i++) {
    tone(2350, 0.32, 'square', 0.055, i * 0.4);
    tone(2480, 0.32, 'square', 0.03, i * 0.4);
  }
}

export function playKick(power = 1) {
  ensureAudio();
  tone(150, 0.09, 'sine', 0.22 * power, 0, 55);
  noiseBurst(0.06, 0.1 * power, 900);
}

export function playPass() {
  ensureAudio();
  tone(420, 0.07, 'triangle', 0.12, 0, 300);
}

export function playClick() {
  ensureAudio();
  tone(660, 0.05, 'triangle', 0.1);
}

export function playPost() {
  ensureAudio();
  tone(1180, 0.22, 'sine', 0.14, 0, 900);
  tone(1180, 0.18, 'triangle', 0.06, 0.02, 940);
}

// A rising crowd roar that swells, then settles into a background murmur.
export function playCheer() {
  ensureAudio();
  if (!ctx || muted) return;
  noiseBurst(2.4, 0.32, 700);
  noiseBurst(2.4, 0.2, 1600, 0.08);
  tone(523, 0.5, 'triangle', 0.05, 0.05, 784);
  tone(659, 0.5, 'triangle', 0.05, 0.12, 988);
  startCheerBed();
}

function startCheerBed() {
  stopCheer();
  if (!ctx || muted) return;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.045;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
  cheerNodes = { src, g };
  window.setTimeout(() => {
    if (!cheerNodes) return;
    try {
      cheerNodes.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 2.5);
    } catch { /* audio already gone */ }
    window.setTimeout(() => stopCheer(), 2600);
  }, 2600);
}

export function stopCheer() {
  if (cheerNodes) {
    try { cheerNodes.src.stop(); } catch { /* already stopped */ }
    cheerNodes = null;
  }
}
