// input.js — keyboard + mouse for both players, with edge detection, an attack
// buffer (inputs land when you mean them) and double-tap dash detection.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();       // currently held codes
    this.pressed = new Set();    // pressed this frame (edge)
    this.buffer = [];            // {code, frame} attack presses, kept 10 frames
    this.frame = 0;
    this.lastTap = new Map();    // code -> frame of last press (dash detection)
    this.dash = new Set();       // codes that double-tapped this frame
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.onFirstGesture = null;
    this._gestured = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!this._gestured) { this._gestured = true; if (this.onFirstGesture) this.onFirstGesture(); }
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
      this.buffer.push({ code: e.code, frame: this.frame });
      const last = this.lastTap.get(e.code);
      if (last !== undefined && this.frame - last <= 14) this.dash.add(e.code);
      this.lastTap.set(e.code, this.frame);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });
    canvas.addEventListener('mousedown', (e) => {
      if (!this._gestured) { this._gestured = true; if (this.onFirstGesture) this.onFirstGesture(); }
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.x = x; this.mouse.y = y;
      this.mouse.clicked = true; this.mouse.clickX = x; this.mouse.clickY = y;
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
  }

  beginFrame() {
    this.frame++;
    this.buffer = this.buffer.filter((b) => this.frame - b.frame <= 10);
  }

  endFrame() {
    this.pressed.clear();
    this.dash.clear();
    this.mouse.clicked = false;
  }

  held(code) { return this.down.has(code); }
  hit(code) { return this.pressed.has(code); }
  dashed(code) { return this.dash.has(code); }

  // True when the code was pressed within the buffer window.
  buffered(code) { return this.buffer.some((b) => b.code === code); }
  consume(code) {
    const i = this.buffer.findIndex((b) => b.code === code);
    if (i >= 0) { this.buffer.splice(i, 1); return true; }
    return false;
  }

  clickIn(rect) {
    return this.mouse.clicked && this.mouse.clickX >= rect.x && this.mouse.clickX <= rect.x + rect.w
      && this.mouse.clickY >= rect.y && this.mouse.clickY <= rect.y + rect.h;
  }
  hoverIn(rect) {
    return this.mouse.x >= rect.x && this.mouse.x <= rect.x + rect.w
      && this.mouse.y >= rect.y && this.mouse.y <= rect.y + rect.h;
  }
}
