// input.js — keyboard + mouse state, nothing else.
// The game reads this module; this module never touches game state.

export const keys = new Set();
export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

const KEY_ALIASES = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  Space: 'shoot',
  KeyX: 'pass',
  KeyK: 'pass',
  KeyJ: 'shoot',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyQ: 'switch',
  Tab: 'switch',
  KeyR: 'restart',
  Enter: 'start',
  KeyP: 'pause',
  Escape: 'pause',
};

export function readMoveVector() {
  let x = 0;
  let y = 0;
  if (keys.has('left')) x -= 1;
  if (keys.has('right')) x += 1;
  if (keys.has('up')) y -= 1;
  if (keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}

export function isSprinting() {
  return keys.has('sprint');
}

export function consumeAction(name) {
  if (keys.has(name)) {
    keys.delete(name);
    return true;
  }
  return false;
}

export function consumeClick() {
  if (mouse.clicked) {
    mouse.clicked = false;
    return { x: mouse.clickX, y: mouse.clickY };
  }
  return null;
}

export function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const action = KEY_ALIASES[event.code];
    if (action) {
      keys.add(action);
      if (action === 'shoot' || action === 'up' || action === 'down' || action === 'space') {
        event.preventDefault();
      }
    }
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const action = KEY_ALIASES[event.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.clicked = true;
  });
}
