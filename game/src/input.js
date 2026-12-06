// Keyboard and mouse, read as state. The game polls this each step, so a
// held key is a held thrust and a click is a nav order. No game rules here.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // Mouse in canvas pixels; the game converts it to world coordinates.
    mouseX: 0, mouseY: 0,
    clicked: null, // {x, y} of the last click, consumed by the game
    onAction: null, // callback for one-shot keys: enter, scan, pause, restart
  };

  function keyName(event) {
    // Always lower-case: 'Enter' and 'ArrowUp' become 'enter' and 'arrowup',
    // so the game matches them the same way as the letters.
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(name)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(name);
    if (input.onAction) input.onAction(name);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  });

  return input;
}

/** Thrust vector from the held keys: WASD or arrows, normalised. */
export function thrustFromKeys(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const mag = Math.hypot(x, y);
  if (mag > 0) {
    x /= mag;
    y /= mag;
  }
  return { x, y };
}
