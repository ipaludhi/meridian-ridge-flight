// Keyboard and mouse, read once per frame into one small input state.
// W/S throttle, A/D or arrows bank, ArrowUp/ArrowDown pitch, G gear,
// F flaps, Space drops the crate, R restarts, 1/2/3 pick a mission,
// M mutes, P pauses. No key does two jobs: W is throttle, ArrowUp is pitch.
// The mouse steers too: hold the left button and drag, the plane banks
// toward the pointer. Every key is also clickable on the title screen.
export function makeInput() {
  return {
    keys: new Set(),
    mouseX: 0.5, // 0..1 across the screen
    mouseDown: false,
    mouseSteer: 0, // -1..1 while dragging
    pressed: new Set(), // keys pressed since the last frame was read
  };
}

export function attachInput(input, canvas) {
  const norm = (key) => (key.length === 1 ? key.toLowerCase() : key);
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(norm(e.key));
    input.keys.add(norm(e.key));
  };
  const up = (e) => input.keys.delete(norm(e.key));
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', (e) => {
    input.mouseDown = true;
    input.mouseX = e.clientX / window.innerWidth;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
    input.mouseSteer = 0;
  });
  window.addEventListener('pointermove', (e) => {
    input.mouseX = e.clientX / window.innerWidth;
    if (input.mouseDown) input.mouseSteer = Math.max(-1, Math.min(1, (input.mouseX - 0.5) * 2.4));
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

export function readFrameInput(input) {
  const k = input.keys;
  const frame = {
    throttle: (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0),
    turn: (k.has('d') || k.has('ArrowRight') ? 1 : 0) - (k.has('a') || k.has('ArrowLeft') ? 1 : 0),
    pitch: (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0),
    brake: k.has('s'),
    pressed: new Set(input.pressed),
  };
  if (input.mouseDown && Math.abs(input.mouseSteer) > 0.08) {
    frame.turn = input.mouseSteer;
  }
  input.pressed.clear();
  return frame;
}

export function wasPressed(frame, ...names) {
  return names.some((n) => frame.pressed.has(n));
}
