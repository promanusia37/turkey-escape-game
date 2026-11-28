// Gobble or Gone — audio.js
// Every sound is synthesised live with the Web Audio API: no audio files,
// no network requests. A tiny helper builds blips, chirps and jingles.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

// One oscillator blip sliding from freqA to freqB.
function blip(freqA, freqB, dur, type, vol, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// Short filtered noise burst (footsteps, thuds, swooshes).
function noiseBurst(dur, vol, lowFreq, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filt).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  // A turkey gobble: three fast descending quacks.
  gobble() {
    blip(520, 260, 0.09, 'sawtooth', 0.16);
    blip(480, 240, 0.09, 'sawtooth', 0.16, 0.11);
    blip(560, 300, 0.12, 'sawtooth', 0.18, 0.22);
  },
  jump() { blip(280, 620, 0.16, 'square', 0.10); },
  slide() { noiseBurst(0.18, 0.12, 900); },
  land() { noiseBurst(0.07, 0.10, 500); },
  pickup() {
    blip(880, 880, 0.07, 'sine', 0.16);
    blip(1318, 1318, 0.12, 'sine', 0.16, 0.07);
  },
  feather() {
    [523, 659, 784, 1046].forEach((f, i) => blip(f, f, 0.14, 'triangle', 0.15, i * 0.07));
  },
  hit() {
    noiseBurst(0.22, 0.28, 320);
    blip(160, 55, 0.25, 'sawtooth', 0.22);
  },
  // Farmer closing in: two low warning stomps.
  farmerClose() {
    noiseBurst(0.12, 0.22, 240);
    noiseBurst(0.12, 0.22, 240, 0.18);
  },
  nearMiss() { blip(1200, 1800, 0.10, 'sine', 0.10); },
  zoneChange() {
    [392, 523, 659].forEach((f, i) => blip(f, f, 0.16, 'triangle', 0.13, i * 0.09));
  },
  // Caught: a sad little descending trombone.
  caught() {
    [330, 311, 294, 262].forEach((f, i) => blip(f, f * 0.97, 0.28, 'sawtooth', 0.14, i * 0.26));
  },
  // Escaped: a bright little fanfare.
  escaped() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, f, 0.18, 'triangle', 0.15, i * 0.11));
    blip(1046, 1046, 0.5, 'triangle', 0.12, 0.55);
  },
  click() { blip(700, 700, 0.05, 'sine', 0.12); },
};
