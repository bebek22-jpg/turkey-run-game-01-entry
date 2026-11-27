// Gobble Dash — keyboard + mouse input. The game polls edge-triggered
// presses (jumpPressed) and held keys (slideHeld, moveLeft/moveRight) each
// frame; main.js clears the edges after every step.

const keys = new Set();
const pressed = new Set();
let clickPoint = null;
let clickConsumed = true;

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const SLIDE_KEYS = ['ArrowDown', 'KeyS'];
const HIDE_KEYS = ['KeyH'];
const PAUSE_KEYS = ['KeyP', 'Escape'];
const RESTART_KEYS = ['KeyR', 'Enter'];
const MUTE_KEYS = ['KeyM'];

function isJumpKey(code) {
  return JUMP_KEYS.includes(code);
}

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickPoint = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    clickConsumed = false;
    pressed.add('Pointer');
  });
}

function consume(code) {
  if (pressed.has(code)) {
    pressed.delete(code);
    return true;
  }
  return false;
}

export function readInput() {
  const input = {
    jumpPressed: JUMP_KEYS.some((code) => consume(code)) || consume('Pointer'),
    slideHeld: SLIDE_KEYS.some((code) => keys.has(code)),
    hidePressed: HIDE_KEYS.some((code) => consume(code)),
    pausePressed: PAUSE_KEYS.some((code) => consume(code)),
    restartPressed: RESTART_KEYS.some((code) => consume(code)),
    mutePressed: MUTE_KEYS.some((code) => consume(code)),
    moveLeft: keys.has('ArrowLeft') || keys.has('KeyA'),
    moveRight: keys.has('ArrowRight') || keys.has('KeyD'),
    click: null,
  };
  if (clickPoint && !clickConsumed) {
    input.click = clickPoint;
    clickConsumed = true;
  }
  return input;
}

// Test and screenshot hooks: pretend a key was pressed, without a real event.
export function fakePress(code) {
  pressed.add(code);
  keys.add(code);
}

export function fakeRelease(code) {
  keys.delete(code);
}
