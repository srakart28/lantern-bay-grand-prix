// Keyboard + mouse input. Held keys feed the sim; taps feed the menus.

export function createInput(canvas, onTap) {
  const held = new Set();
  const state = {
    throttle: false,
    brake: false,
    steer: 0,
    drift: false,
    mouseSteer: null,
  };

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
  ]);

  function refresh() {
    state.throttle = held.has('ArrowUp') || held.has('KeyW');
    state.brake = held.has('ArrowDown') || held.has('KeyS');
    const left = held.has('ArrowLeft') || held.has('KeyA');
    const right = held.has('ArrowRight') || held.has('KeyD');
    state.steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (state.steer === 0 && state.mouseSteer != null) state.steer = state.mouseSteer;
    state.drift = held.has('ShiftLeft') || held.has('ShiftRight') || held.has('Space');
  }

  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      held.add(event.code);
      onTap(event.code);
    }
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    held.clear();
    state.mouseSteer = null;
    refresh();
  });

  // Mouse: hold the button and lean toward the pointer to steer.
  let mouseDown = false;
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    canvas.setPointerCapture(event.pointerId);
    onTap('PointerDown');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!mouseDown) return;
    const rect = canvas.getBoundingClientRect();
    const rel = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    state.mouseSteer = Math.max(-1, Math.min(1, rel * 1.6));
    state.throttle = true;
    refresh();
  });
  const release = () => {
    mouseDown = false;
    state.mouseSteer = null;
    refresh();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return state;
}
