// Keyboard and mouse state. Held keys, keys pressed this frame, and the mouse in view pixels.

export function createInput(canvas, view) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: view.width / 2, y: view.height / 2, left: false, right: false, leftPressed: false, rightPressed: false },
    wheel: 0,
    anyPressed: false,
  };

  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / view.width, rect.height / view.height);
    const offsetX = (rect.width - view.width * scale) / 2;
    const offsetY = (rect.height - view.height * scale) / 2;
    input.mouse.x = (event.clientX - rect.left - offsetX) / scale;
    input.mouse.y = (event.clientY - rect.top - offsetY) / scale;
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (!input.held.has(key)) input.pressed.add(key);
    input.held.add(key);
    input.anyPressed = true;
    if (['tab', ' ', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => input.held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => input.held.clear());

  canvas.addEventListener('mousemove', toView);
  canvas.addEventListener('mousedown', (event) => {
    toView(event);
    input.anyPressed = true;
    if (event.button === 0) { input.mouse.left = true; input.mouse.leftPressed = true; }
    if (event.button === 2) { input.mouse.right = true; input.mouse.rightPressed = true; }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouse.left = false;
    if (event.button === 2) input.mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => { input.wheel += Math.sign(event.deltaY); event.preventDefault(); }, { passive: false });

  return input;
}

/** Forget this frame's one-shot presses once the frame has used them. */
export function endInputFrame(input) {
  input.pressed.clear();
  input.mouse.leftPressed = false;
  input.mouse.rightPressed = false;
  input.wheel = 0;
  input.anyPressed = false;
}

export const isHeld = (input, ...keys) => keys.some((k) => input.held.has(k));
export const wasPressed = (input, ...keys) => keys.some((k) => input.pressed.has(k));
