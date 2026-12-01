// Keyboard and pointer input for a mouse-first gardening game. Clicks are queued in
// playfield coordinates (the canvas is scaled to the window, so a click is mapped
// back through the canvas box), and one-shot key presses are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const END_DAY = new Set(['KeyE']);
const MUTE = new Set(['KeyM']);
const TOOL_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2 };
const SEED_KEYS = { KeyQ: 0, KeyW: 1, KeyR: 2, KeyT: 3, KeyY: 4 };

export function createInput(canvas) {
  let actions = 0;
  let toolKey = -1;
  let seedKey = -1;
  const clicks = [];
  const hover = { x: -1, y: -1, inside: false };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code in TOOL_KEYS) {
      toolKey = TOOL_KEYS[event.code];
    } else if (event.code in SEED_KEYS) {
      seedKey = SEED_KEYS[event.code];
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toField(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    hover.x = p.x;
    hover.y = p.y;
    hover.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    hover.inside = false;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The tool key (0-2) pressed since the last call, or -1. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = -1;
      return taken;
    },
    /** The seed key (0-4) pressed since the last call, or -1. */
    takeSeedKey() {
      const taken = seedKey;
      seedKey = -1;
      return taken;
    },
    /** Clicks since the last call, in playfield coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    hover,
  };
}
