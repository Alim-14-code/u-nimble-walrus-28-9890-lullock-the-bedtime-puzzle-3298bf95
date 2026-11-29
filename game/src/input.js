// The player's hands: a slow drag around the dial, or the arrow keys held down.
//
// Nothing here is fast. A drag turns the dial by the angle the pointer sweeps
// around the centre, so a lazy circle is a lazy turn; the arrow keys turn it
// at the same gentle rate. Clicking anywhere is a quiet gesture that wakes the
// sound, and R begins another night once the goodnight screen shows.

/** The input actions the loop reads each frame. */
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

/** Listen on the canvas and the window; returns the live input state. */
export function createInput(canvas) {
  const input = {
    // -1 (left), 0, or 1 (right): the dial's turn direction this frame.
    direction: 0,
    // A bitmask of actions pressed since the loop last read them.
    actions: 0,
    // The pointer's drag, as an angle around the dial's centre, or null.
    dragAngle: null,
    // The dial angle the drag last left behind, for the loop to apply.
    dragTurn: 0,
    muted: false,
  };
  const keys = new Set();

  function press(action) {
    input.actions |= action;
  }

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height * 0.52;
    return Math.atan2(y, x);
  }

  canvas.addEventListener('pointerdown', (event) => {
    input.dragAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
    press(ACTION_CONFIRM);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (input.dragAngle === null) return;
    const angle = pointerAngle(event);
    let delta = angle - input.dragAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    input.dragTurn += delta;
    input.dragAngle = angle;
  });
  function endDrag() {
    input.dragAngle = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.key);
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
    if (event.key === ' ' || event.key === 'Enter') press(ACTION_CONFIRM);
    if (event.key === 'r' || event.key === 'R') press(ACTION_RESTART);
    if (event.key === 'm' || event.key === 'M') press(ACTION_MUTE);
    updateDirection();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    updateDirection();
  });

  function updateDirection() {
    const left = keys.has('ArrowLeft') ? 1 : 0;
    const right = keys.has('ArrowRight') ? 1 : 0;
    input.direction = right - left;
  }

  return input;
}

/** Take the actions pressed since the last read, and clear them. */
export function takeActions(input) {
  const actions = input.actions;
  input.actions = 0;
  return actions;
}

/** Take the dial turn the pointer's drag has built up, and clear it. */
export function takeDragTurn(input) {
  const turn = input.dragTurn;
  input.dragTurn = 0;
  return turn;
}
