// KOTA REMPAH — titik masuk: canvas, loop permainan, penghubung modul.

import { createState, update, startGame, interact } from './world.js';
import { render, screenToWorld } from './render.js';
import { drawHud, minimapRect, startButtonRect } from './hud.js';
import { createInput } from './input.js';
import { unlockAudio, playEvent } from './audio.js';
import { parseShot, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

window.addEventListener('error', (e) => {
  status.textContent = `ERROR: ${e.message}`;
});

const { shot, seed } = parseShot(window.location.search);
let S = createState(seed);
applyShot(S, shot);

let W = window.innerWidth;
let H = window.innerHeight;
function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

const input = createInput(canvas, {
  onInteract() {
    unlockAudio();
    if (S.mode === 'title') startGame(S);
    else interact(S);
  },
  onToggleMap() {
    unlockAudio();
    if (S.mode === 'play') S.mode = 'map';
    else if (S.mode === 'map') S.mode = 'play';
    playEvent('click');
  },
  onConfirm() {
    unlockAudio();
    if (S.mode === 'title') startGame(S);
    else if (S.mode === 'done') restart();
  },
  onRestart() {
    if (S.mode === 'done' || S.mode === 'play') restart();
  },
  onEscape() {
    if (S.mode === 'map') S.mode = 'play';
  },
  onPointer(x, y) {
    unlockAudio();
    if (S.mode === 'title') {
      if (inRect(x, y, startButtonRect(W, H))) startGame(S);
      return;
    }
    if (S.mode === 'map') { S.mode = 'play'; return; }
    if (S.mode === 'done') { restart(); return; }
    if (inRect(x, y, minimapRect(W))) { S.mode = 'map'; playEvent('click'); return; }
    S.clickTarget = screenToWorld(S, W, H, x, y);
    playEvent('click');
  },
});

function restart() {
  const fresh = createState(seed);
  fresh.mode = 'play';
  fresh.missionStart = 0;
  S = fresh;
  playEvent('start');
}

let last = performance.now();
let announced = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(S, dt, input);
  render(ctx, S, W, H);
  drawHud(ctx, S, W, H);
  while (S.events.length) playEvent(S.events.shift());
  if (!announced) {
    announced = true;
    status.textContent = 'KOTA REMPAH siap dimainkan';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
