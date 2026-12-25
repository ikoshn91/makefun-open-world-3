// KOTA REMPAH — input keyboard + mouse. Modul ini hanya menerjemahkan
// kejadian browser menjadi niat permainan; main.js yang menjalankannya.

export function createInput(canvas, handlers) {
  const keys = new Set();
  const input = { x: 0, y: 0 };

  const refresh = () => {
    input.x = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
      - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0)
      - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    refresh();
    if (k === 'e') handlers.onInteract();
    else if (k === 'm' || k === 'tab') { e.preventDefault(); handlers.onToggleMap(); }
    else if (k === 'enter' || k === ' ') handlers.onConfirm();
    else if (k === 'r') handlers.onRestart();
    else if (k === 'escape') handlers.onEscape();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
    refresh();
  });
  window.addEventListener('blur', () => { keys.clear(); refresh(); });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    handlers.onPointer(e.clientX - rect.left, e.clientY - rect.top);
  });

  return input;
}
