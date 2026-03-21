/**
 * Input handler — keyboard, mouse (pointer lock), and touch fallback.
 */

export class InputHandler {
  constructor() {
    this.keys = {};
    this.mouse = { dx: 0, dy: 0, locked: false };
    this._callbacks = {};      // event name → [fn, ...]

    this._onKeyDown  = this._onKeyDown.bind(this);
    this._onKeyUp    = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onPointerLock = this._onPointerLock.bind(this);

    window.addEventListener('keydown',  this._onKeyDown);
    window.addEventListener('keyup',    this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLock);
  }

  on(event, fn) {
    if (!this._callbacks[event]) this._callbacks[event] = [];
    this._callbacks[event].push(fn);
  }

  emit(event, data) {
    (this._callbacks[event] || []).forEach(fn => fn(data));
  }

  _onKeyDown(e) {
    const k = e.code;
    this.keys[k] = true;

    // Prevent arrow keys scrolling page
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k)) {
      e.preventDefault();
    }

    this.emit('keydown', { code: k, key: e.key });

    // One-shot key events
    if (k === 'KeyE')   this.emit('interact', {});
    if (k === 'Tab')  { e.preventDefault(); this.emit('toggle-skills', {}); }
    if (k === 'KeyM')   this.emit('toggle-tasks', {});
    if (k === 'KeyP')   this.emit('toggle-pause', {});
    if (k === 'Space')  this.emit('space', {});
    if (k === 'Escape') this.emit('escape', {});
  }

  _onKeyUp(e) {
    this.keys[e.code] = false;
  }

  _onMouseMove(e) {
    if (this.mouse.locked) {
      this.mouse.dx += e.movementX;
      this.mouse.dy += e.movementY;
    }
  }

  _onPointerLock() {
    this.mouse.locked = document.pointerLockElement != null;
    this.emit('lock-change', { locked: this.mouse.locked });
  }

  requestPointerLock(element) {
    element.requestPointerLock();
  }

  exitPointerLock() {
    document.exitPointerLock();
  }

  /** Call at start of frame, returns and resets accumulated mouse delta */
  consumeMouseDelta() {
    const dx = this.mouse.dx;
    const dy = this.mouse.dy;
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    return { dx, dy };
  }

  isDown(code) { return !!this.keys[code]; }

  destroy() {
    window.removeEventListener('keydown',  this._onKeyDown);
    window.removeEventListener('keyup',    this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onPointerLock);
  }
}
