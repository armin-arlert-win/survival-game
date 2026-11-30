// input.js — keyboard and mouse, kept in one place so the game loop
// never touches the DOM directly. Keys are tracked as held/released so a
// single press (build menu, interact, eat) fires exactly once.

export function makeInput() {
  return {
    up: false, down: false, left: false, right: false,
    action: false, // Space or mouse click: gather / attack
    interact: false, // E
    build: false, // B
    eat: false, // Q
    mouseX: 0, mouseY: 0, mouseDown: false,
    _pressed: new Set(),
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'action',
  KeyE: 'interact',
  KeyB: 'build',
  KeyQ: 'eat',
};

export function attachInput(input, canvas, onHotbar) {
  const down = (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      if (field === 'action' || field === 'interact' || field === 'build' || field === 'eat') {
        if (!input._pressed.has(e.code)) input._pressed.add(e.code);
        input[field] = true;
      } else {
        input[field] = true;
      }
      if (field === 'action' || e.code.startsWith('Arrow')) e.preventDefault();
    }
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= 5) onHotbar(n - 1);
    }
  };
  const up = (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
    input._pressed.delete(e.code);
  };
  const mouse = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', mouse);
  canvas.addEventListener('mousedown', (e) => {
    mouse(e);
    input.mouseDown = true;
    input.action = true;
    input._pressed.add('Mouse');
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    input.action = false;
    input._pressed.delete('Mouse');
  });
  window.addEventListener('blur', () => {
    for (const k of ['up', 'down', 'left', 'right', 'action']) input[k] = false;
  });
}

// True once for the frame the key went down; consume it after handling so
// menus and actions do not retrigger while the key is held.
export function pressed(input, field) {
  return input[field] === true && input._pressed.has(
    field === 'action' ? 'Space' : field === 'interact' ? 'KeyE' : field === 'build' ? 'KeyB' : 'KeyQ',
  );
}

export function consumePress(input, code) {
  input._pressed.delete(code);
}
