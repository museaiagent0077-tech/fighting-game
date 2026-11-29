// input.js — keyboard state, edge detection and per-player control maps.
// One keyboard, two players. P1 uses WASD + F/G/H/V, P2 uses arrows + , . / M
// (numpad 1/2/3/0 work as alternates for P2 attacks). Mouse clicks are routed
// through the same "confirm" action so title / winner screens work by click.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  heavy: ['KeyG'],
  kick: ['KeyH'],
  sweep: ['KeyV'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Comma', 'Numpad1'],
  heavy: ['Period', 'Numpad2'],
  kick: ['Slash', 'Numpad3'],
  sweep: ['KeyM', 'Numpad0'],
};

export const CONFIRM_KEYS = ['Enter', 'Space', 'NumpadEnter'];

// A tiny input buffer: an attack pressed a few frames before it can come out
// is remembered briefly, so inputs land when the player means them.
const BUFFER_FRAMES = 8;

export class KeyboardInput {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered, consumed by pollPressed
    this.confirmPressed = false;
    this.buffer = { p1: [], p2: [] }; // {action, framesLeft}
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
        if (CONFIRM_KEYS.includes(e.code)) this.confirmPressed = true;
      }
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });
  }

  held(player, action) {
    const map = player === 1 ? P1_KEYS : P2_KEYS;
    return map[action].some((code) => this.down.has(code));
  }

  // True once, on the frame the key went down (or while a buffered press lives).
  tapped(player, action) {
    const map = player === 1 ? P1_KEYS : P2_KEYS;
    for (const code of map[action]) {
      if (this.pressed.has(code)) return true;
    }
    return false;
  }

  // Queue an attack press so it fires as soon as the fighter can act.
  bufferAttack(player, action) {
    const list = this.buffer[player === 1 ? 'p1' : 'p2'];
    if (!list.some((b) => b.action === action)) list.push({ action, framesLeft: BUFFER_FRAMES });
  }

  takeBuffered(player) {
    const list = this.buffer[player === 1 ? 'p1' : 'p2'];
    if (list.length === 0) return null;
    const next = list[0];
    list.shift();
    return next.action;
  }

  tickBuffers() {
    for (const key of ['p1', 'p2']) {
      const list = this.buffer[key];
      for (let i = list.length - 1; i >= 0; i--) {
        if (--list[i].framesLeft <= 0) list.splice(i, 1);
      }
    }
  }

  endFrame() {
    this.pressed.clear();
    this.confirmPressed = false;
  }
}
