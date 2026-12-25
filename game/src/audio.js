// KOTA REMPAH — bunyi WebAudio sederhana, dibuat prosedural (tanpa berkas).
// Konteks audio baru dibuat setelah gestur pertama pemain.

let ctx = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splash() {
  if (!ctx) return;
  const dur = 0.45;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + dur);
  const g = ctx.createGain();
  g.gain.value = 0.22;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}

export function playEvent(name) {
  if (!ctx) return;
  if (name === 'start') { tone(523, 0, 0.16, 'triangle'); tone(659, 0.1, 0.16, 'triangle'); tone(784, 0.2, 0.26, 'triangle'); }
  else if (name === 'pickup') { tone(880, 0, 0.12, 'square', 0.08); tone(1318, 0.09, 0.2, 'square', 0.08); }
  else if (name === 'deliver') {
    [659, 784, 988, 1318].forEach((f, i) => tone(f, i * 0.11, 0.24, 'triangle', 0.18));
    tone(1568, 0.46, 0.4, 'sine', 0.14);
  } else if (name === 'fanfare') {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.16, 0.34, 'triangle', 0.18));
  } else if (name === 'splash') splash();
  else if (name === 'deny') tone(196, 0, 0.22, 'sawtooth', 0.07);
  else if (name === 'click') tone(1046, 0, 0.07, 'sine', 0.1);
}
