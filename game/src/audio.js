// audio.js — every sound is synthesised live with WebAudio: engine hum,
// tyre skid, countdown beeps and a low menu bassline. No audio files.

let ctx = null;
let engineOsc = null;
let engineOsc2 = null;
let engineGain = null;
let engineFilter = null;
let skidSource = null;
let skidGain = null;
let skidFilter = null;
let musicTimer = null;
let muted = false;
let musicStep = 0;

/** Create the audio context on the first user gesture. Safe to call often. */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    buildEngine();
    buildSkid();
    return true;
  } catch {
    return false;
  }
}

function buildEngine() {
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 70;
  engineOsc2 = ctx.createOscillator();
  engineOsc2.type = 'square';
  engineOsc2.frequency.value = 35;
  engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 900;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter);
  engineOsc2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(ctx.destination);
  engineOsc.start();
  engineOsc2.start();
}

function buildSkid() {
  const len = ctx.sampleRate * 1;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  skidSource = ctx.createBufferSource();
  skidSource.buffer = buffer;
  skidSource.loop = true;
  skidFilter = ctx.createBiquadFilter();
  skidFilter.type = 'bandpass';
  skidFilter.frequency.value = 900;
  skidFilter.Q.value = 1.2;
  skidGain = ctx.createGain();
  skidGain.gain.value = 0;
  skidSource.connect(skidFilter);
  skidFilter.connect(skidGain);
  skidGain.connect(ctx.destination);
  skidSource.start();
}

/** Engine pitch follows speed; skid gain follows sliding. Call every frame. */
export function updateEngine(speed, topSpeed, throttle, drifting, scraping) {
  if (!ctx || muted) {
    if (engineGain) engineGain.gain.value = 0;
    if (skidGain) skidGain.gain.value = 0;
    return;
  }
  const t = ctx.currentTime;
  const ratio = Math.min(1, Math.abs(speed) / topSpeed);
  const freq = 62 + ratio * 260 + throttle * 18;
  engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
  engineOsc2.frequency.setTargetAtTime(freq * 0.5, t, 0.06);
  engineFilter.frequency.setTargetAtTime(500 + ratio * 1800, t, 0.1);
  engineGain.gain.setTargetAtTime(throttle > 0 || ratio > 0.05 ? 0.05 + ratio * 0.05 : 0.02, t, 0.08);
  const skid = drifting || scraping ? 0.09 : 0;
  skidGain.gain.setTargetAtTime(skid, t, 0.05);
}

/** A short beep: `freq` Hz for `dur` seconds. */
export function beep(freq, dur = 0.12, type = 'sine', volume = 0.16) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function playLapJingle() {
  beep(660, 0.1);
  setTimeout(() => beep(880, 0.14), 110);
}

export function playFinishFanfare() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.2), i * 140));
}

// A slow bassline for the menus: root notes walking under a soft pad.
const BASSLINE = [55, 55, 65.41, 49, 55, 55, 82.41, 73.42];

export function startMenuMusic() {
  if (!ctx || musicTimer) return;
  musicStep = 0;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const f = BASSLINE[musicStep % BASSLINE.length];
    musicStep++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }, 300);
}

export function stopMenuMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (muted && engineGain) engineGain.gain.value = 0;
  if (muted && skidGain) skidGain.gain.value = 0;
  return muted;
}

export function isMuted() {
  return muted;
}
