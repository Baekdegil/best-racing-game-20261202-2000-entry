// input.js — keyboard and mouse state, in the canvas's own coordinates.
//
// The canvas is fixed at 1280x800 internally and stretched by CSS, so mouse
// positions are scaled back into game coordinates before hit-testing.

export const VIEW_W = 1280;
export const VIEW_H = 800;

const keys = new Set();
let mouseX = 0;
let mouseY = 0;
let mouseClicked = false;
let mouseDown = false;

export function installInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    mouseDown = true;
    mouseClicked = true;
    e.preventDefault();
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });
}

export function isDown(code) {
  return keys.has(code);
}

/** True once for each key press (edge-triggered). */
const pressedEdges = new Set();
export function wasPressed(code) {
  if (keys.has(code) && !pressedEdges.has(code)) {
    pressedEdges.add(code);
    return true;
  }
  if (!keys.has(code)) pressedEdges.delete(code);
  return false;
}

/** Driving inputs from the keyboard, as physics.js expects them. */
export function readDrive() {
  const up = isDown('ArrowUp') || isDown('KeyW');
  const down = isDown('ArrowDown') || isDown('KeyS');
  const left = isDown('ArrowLeft') || isDown('KeyA');
  const right = isDown('ArrowRight') || isDown('KeyD');
  return {
    throttle: up ? 1 : 0,
    brake: down ? 1 : 0,
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    handbrake: isDown('Space'),
  };
}

export function mousePos() {
  return { x: mouseX, y: mouseY };
}

/** True once for the click that just happened; clears after one read. */
export function consumeClick() {
  const c = mouseClicked;
  mouseClicked = false;
  return c;
}

export function isMouseDown() {
  return mouseDown;
}

/** Hit-test a button rect against the last click; also reports hover. */
export function buttonHit(button) {
  const inside =
    mouseX >= button.x && mouseX <= button.x + button.w &&
    mouseY >= button.y && mouseY <= button.y + button.h;
  return { inside, clicked: inside && mouseClicked };
}
