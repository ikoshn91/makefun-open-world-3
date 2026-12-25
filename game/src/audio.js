// Kota Rempah — suara WebAudio murni (tanpa berkas audio eksternal).
// Nada-nada pendek untuk langkah, layar perahu, koin, dan kemenangan.

let ctx = null;
let master = null;
let muted = false;

function ensureCtx() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// Satu nada osilator dengan selubung lembut.
function tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Desis ombak / angin layar dari derau putih yang disaring.
function noise(dur, vol = 0.08, delay = 0, freq = 700) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  unlock() { ensureCtx(); },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() { return muted; },
  click() { tone(660, 0.09, 'triangle', 0.16); },
  step() { noise(0.07, 0.03, 0, 500); },
  splash() { noise(0.35, 0.1, 0, 900); },
  sail() {
    noise(0.7, 0.09, 0, 650);
    tone(392, 0.35, 'triangle', 0.12, 0.05);
    tone(523, 0.4, 'triangle', 0.12, 0.18);
  },
  pickup() {
    tone(587, 0.14, 'triangle', 0.18);
    tone(880, 0.2, 'triangle', 0.18, 0.1);
  },
  deliver() {
    tone(659, 0.16, 'triangle', 0.2);
    tone(784, 0.16, 'triangle', 0.2, 0.12);
    tone(1047, 0.3, 'triangle', 0.22, 0.24);
  },
  coin() {
    tone(1319, 0.1, 'square', 0.07);
    tone(1760, 0.22, 'square', 0.07, 0.08);
  },
  horn() { tone(196, 0.55, 'sawtooth', 0.1, 0, 185); },
  win() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.2, i * 0.16));
    noise(1.4, 0.05, 0.2, 1200);
  },
  deny() { tone(220, 0.18, 'square', 0.08, 0, 174); },
};
