// Kota Rempah — masukan keyboard + mouse.
// Keyboard: WASD/panah bergerak, E naik-turun perahu, M peta, R ulang.
// Mouse: klik untuk bergerak ke titik itu, klik minimap membuka peta.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const state = {
    keys,
    clickTarget: null, // {x, y} koordinat layar, dikonversi main.js
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
  };

  function isMoveKey(code) {
    return [
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    ].includes(code);
  }

  window.addEventListener('keydown', (ev) => {
    if (isMoveKey(ev.code) || ev.code === 'Space') ev.preventDefault();
    if (ev.repeat) return;
    keys.add(ev.code);
    if (ev.code === 'KeyE') hooks.onInteract();
    if (ev.code === 'KeyM') hooks.onToggleMap();
    if (ev.code === 'KeyR') hooks.onRestart();
    if (ev.code === 'Enter' || ev.code === 'Space') hooks.onConfirm();
    if (ev.code === 'Escape') hooks.onEscape();
    if (ev.code === 'KeyN') hooks.onToggleMute();
  });

  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.code);
  });

  window.addEventListener('blur', () => keys.clear());

  function toCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (ev) => {
    const p = toCanvas(ev);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });

  canvas.addEventListener('mousedown', (ev) => {
    const p = toCanvas(ev);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    hooks.onPointerDown(p.x, p.y);
  });

  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });

  canvas.addEventListener('touchstart', (ev) => {
    ev.preventDefault();
    const t = ev.touches[0];
    const p = toCanvas(t);
    state.mouseX = p.x;
    state.mouseY = p.y;
    hooks.onPointerDown(p.x, p.y);
  }, { passive: false });

  // Vektor arah dari tombol yang sedang ditekan (sudah dinormalisasi).
  state.axis = function axis() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y, active: len > 0 };
  };

  return state;
}
