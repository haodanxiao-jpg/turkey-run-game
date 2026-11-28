// Keyboard, mouse and touch, folded into one small state the loop reads each frame.
// Held keys give `ducking`; presses are queued as one-shot actions so a tap between
// frames is never lost. Buttons on the canvas are plain rectangles main.js hands in.

export const ACTION = { confirm: 1, jump: 2, pause: 4 };

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas, buttons) {
  const held = new Set();
  let queued = 0;
  let touchDuck = false;
  let touchStartY = null;

  function press(action) {
    queued |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) press(ACTION.jump | ACTION.confirm);
      held.add('jump');
      event.preventDefault();
    } else if (DUCK_KEYS.has(event.code)) {
      held.add('duck');
      event.preventDefault();
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) press(ACTION.pause);
    } else if (event.code === 'Enter') {
      if (!event.repeat) press(ACTION.confirm);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP_KEYS.has(event.code)) held.delete('jump');
    if (DUCK_KEYS.has(event.code)) held.delete('duck');
  });
  window.addEventListener('blur', () => held.clear());

  /** Canvas point of a pointer event, in logical stage coordinates. */
  function pointOf(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 960, rect.height / 540);
    const shownWidth = 960 * scale;
    const shownHeight = 540 * scale;
    return {
      x: (event.clientX - rect.left - (rect.width - shownWidth) / 2) / scale,
      y: (event.clientY - rect.top - (rect.height - shownHeight) / 2) / scale,
    };
  }

  function pressAt(point) {
    for (const button of buttons()) {
      if (point.x >= button.x && point.x <= button.x + button.w && point.y >= button.y && point.y <= button.y + button.h) {
        press(ACTION.confirm);
        return true;
      }
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = pointOf(event);
    if (pressAt(point)) return;
    // Upper half of the screen jumps, lower half ducks — big targets for thumbs.
    if (point.y < 300) press(ACTION.jump | ACTION.confirm);
    else {
      touchDuck = true;
      touchStartY = point.y;
    }
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', () => {
    touchDuck = false;
    touchStartY = null;
  });
  canvas.addEventListener('pointercancel', () => {
    touchDuck = false;
    touchStartY = null;
  });
  canvas.addEventListener('touchstart', (event) => {
    // A swipe down also ducks, for players who reach for a gesture first.
    const touch = event.changedTouches[0];
    if (touch !== undefined) touchStartY = touch.clientY;
  }, { passive: true });
  canvas.addEventListener('touchmove', (event) => {
    const touch = event.changedTouches[0];
    if (touch !== undefined && touchStartY !== null && touch.clientY - touchStartY > 42) touchDuck = true;
  }, { passive: true });
  canvas.addEventListener('touchend', () => {
    touchDuck = false;
    touchStartY = null;
  });

  return {
    /** Drain the one-shot actions pressed since the last frame. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    ducking() {
      return held.has('duck') || touchDuck;
    },
    jumpHeld() {
      return held.has('jump');
    },
  };
}
