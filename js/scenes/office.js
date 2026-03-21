/**
 * Office Scene — the main 3D exploration game loop.
 * Handles player movement, rendering, NPC sprites, interactions.
 */

import { Renderer }  from '../engine/renderer.js';
import { InputHandler } from '../engine/input.js';
import { OfficeMap, INTERACTABLES, NPC_DEFINITIONS } from '../engine/map.js';
import { HUD }       from '../ui/hud.js';

const MOVE_SPEED  = 3.0;
const ROT_SPEED   = 1.8;
const MOUSE_SENS  = 0.0018;

// NPC sprites — procedurally generated pixel data
class NPC {
  constructor(def) {
    Object.assign(this, def);
    this._pixels = NPC._generateSprite(def.avatar);
  }

  static _generateSprite(type) {
    const S = 64;
    const buf = new Uint8ClampedArray(S * S * 4);

    const palettes = {
      md:        { skin: [210,170,140], suit: [20,20,40],   tie: [120,30,30] },
      vp:        { skin: [190,155,130], suit: [25,25,55],   tie: [40,60,100] },
      analyst:   { skin: [215,180,155], suit: [30,35,30],   tie: [80,120,80] },
      associate: { skin: [200,160,140], suit: [30,20,40],   tie: [80,50,80] },
    };

    const pal = palettes[type] || palettes['analyst'];

    const px = (x, y, r, g, b, a = 255) => {
      if (x < 0 || y < 0 || x >= S || y >= S) return;
      const i = (y * S + x) * 4;
      buf[i] = r; buf[i+1] = g; buf[i+2] = b; buf[i+3] = a;
    };

    const rect = (x, y, w, h, r, g, b) => {
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++)
          px(x+dx, y+dy, r, g, b);
    };

    // Transparent background
    for (let i = 0; i < S * S; i++) buf[i*4+3] = 0;

    const [sk, ss, ss2] = [pal.skin, pal.suit, pal.suit];

    // Legs
    rect(22, 46, 8, 18, ss[0]+10, ss[1]+10, ss[2]+10);
    rect(34, 46, 8, 18, ss[0]+10, ss[1]+10, ss[2]+10);
    // Shoes
    rect(20, 61, 10, 3, 20, 15, 10);
    rect(34, 61, 10, 3, 20, 15, 10);
    // Body / suit
    rect(18, 26, 28, 22, ss[0], ss[1], ss[2]);
    // Shirt
    rect(28, 28, 8, 18, 220, 220, 230);
    // Tie
    rect(30, 29, 4, 16, pal.tie[0], pal.tie[1], pal.tie[2]);
    // Arms
    rect(10, 28, 10, 20, ss[0]+5, ss[1]+5, ss[2]+5);
    rect(44, 28, 10, 20, ss[0]+5, ss[1]+5, ss[2]+5);
    // Hands
    rect(10, 46, 10, 6, sk[0], sk[1], sk[2]);
    rect(44, 46, 10, 6, sk[0], sk[1], sk[2]);
    // Head
    rect(22, 10, 20, 18, sk[0], sk[1], sk[2]);
    // Hair
    rect(22, 10, 20, 6, 30, 20, 10);
    // Eyes
    rect(25, 16, 5, 4, 20, 20, 30);
    rect(34, 16, 5, 4, 20, 20, 30);
    // Mouth
    rect(26, 24, 12, 2, 100, 60, 60);

    return buf;
  }

  getPixel(x, y) {
    const S = 64;
    const cx = Math.max(0, Math.min(S-1, x)), cy = Math.max(0, Math.min(S-1, y));
    const i  = (cy * S + cx) * 4;
    return [this._pixels[i], this._pixels[i+1], this._pixels[i+2], this._pixels[i+3]];
  }

  update(dt, map) {
    // Simple roaming
    if (!this.roam) return;
    if (!this._roamTimer) this._roamTimer = 0;
    this._roamTimer += dt;
    if (this._roamTimer > (3 + Math.random() * 4)) {
      this._roamTimer = 0;
      // Random direction move
      const angles = [0, Math.PI/2, Math.PI, 3*Math.PI/2];
      const a = angles[Math.floor(Math.random() * angles.length)];
      const nx = this.x + Math.cos(a) * 0.5;
      const ny = this.y + Math.sin(a) * 0.5;
      if (map.isWalkable(nx, ny)) {
        this.x = nx; this.y = ny;
      }
    }
  }
}

export class OfficeScene {
  constructor(gameState) {
    this.gs       = gameState;
    this.canvas   = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.input    = gameState.input;
    this.map      = new OfficeMap();
    this.hud      = new HUD(gameState);
    this._running = false;
    this._raf     = null;
    this._lastTs  = 0;

    // Player state
    this.player = {
      x: this.map.spawnX,
      y: this.map.spawnY,
      dirX: 1, dirY: 0,
      planeX: 0, planeY: 0.66,  // camera plane
    };

    // Rotate to face east
    this._setAngle(this.map.spawnAngle);

    // NPCs
    this.npcs = NPC_DEFINITIONS.map(def => new NPC(def));

    // Pointer lock UX
    this._lockNotice = null;
    this._mouseLocked = false;

    this.renderer.generateTextures();

    // Bind input events
    this.input.on('lock-change', ({ locked }) => {
      this._mouseLocked = locked;
      this._updateLockUI();
    });

    window.addEventListener('resize', () => this.renderer.resize());

    this._nearbyInteractable = null;
  }

  _setAngle(angle) {
    this.player.dirX  = Math.cos(angle);
    this.player.dirY  = Math.sin(angle);
    this.player.planeX = -Math.sin(angle) * 0.66;
    this.player.planeY =  Math.cos(angle) * 0.66;
  }

  start() {
    this._running = true;
    this.hud.show();
    this._showLockNotice();
    this.canvas.addEventListener('click', () => {
      if (!this._mouseLocked) this.input.requestPointerLock(this.canvas);
    });
    this._raf = requestAnimationFrame(ts => this._loop(ts));
  }

  stop() {
    this._running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this.input.exitPointerLock();
    this.hud.hide();
  }

  _loop(ts) {
    if (!this._running) return;
    const dt = Math.min(0.05, (ts - this._lastTs) / 1000);
    this._lastTs = ts;

    this._processInput(dt);
    this._updateNPCs(dt);
    this._checkInteractables();
    this.renderer.render(this.player, this.map, this.npcs);
    this.hud.update(dt);

    this._raf = requestAnimationFrame(t => this._loop(t));
  }

  _processInput(dt) {
    if (this.gs.paused || this.gs.dialogOpen || this.gs.puzzleOpen) return;

    const p  = this.player;
    const ms = MOVE_SPEED * dt;
    const rs = ROT_SPEED  * dt;

    // Rotation — keyboard
    if (this.input.isDown('ArrowLeft')  || this.input.isDown('KeyQ')) this._rotate(rs);
    if (this.input.isDown('ArrowRight') || this.input.isDown('KeyE')) this._rotate(-rs);

    // Movement — WASD / arrows
    let moveX = 0, moveY = 0;
    if (this.input.isDown('KeyW') || this.input.isDown('ArrowUp')) {
      moveX += p.dirX * ms; moveY += p.dirY * ms;
    }
    if (this.input.isDown('KeyS') || this.input.isDown('ArrowDown')) {
      moveX -= p.dirX * ms; moveY -= p.dirY * ms;
    }
    if (this.input.isDown('KeyA')) { moveX += p.dirY * ms; moveY -= p.dirX * ms; }
    if (this.input.isDown('KeyD')) { moveX -= p.dirY * ms; moveY += p.dirX * ms; }

    // Collision detection (separate axes)
    const margin = 0.25;
    if (moveX !== 0 && this.map.isWalkable(p.x + moveX + Math.sign(moveX)*margin, p.y)) p.x += moveX;
    if (moveY !== 0 && this.map.isWalkable(p.x, p.y + moveY + Math.sign(moveY)*margin)) p.y += moveY;

    // Mouse look
    if (this._mouseLocked) {
      const { dx } = this.input.consumeMouseDelta();
      if (dx !== 0) this._rotate(-dx * MOUSE_SENS);
    }
  }

  _rotate(angle) {
    const p  = this.player;
    const cs = Math.cos(angle), sn = Math.sin(angle);
    const odx = p.dirX,   ody = p.dirY;
    const opx = p.planeX, opy = p.planeY;
    p.dirX  = odx * cs - ody * sn;
    p.dirY  = odx * sn + ody * cs;
    p.planeX = opx * cs - opy * sn;
    p.planeY = opx * sn + opy * cs;
  }

  _updateNPCs(dt) {
    for (const npc of this.npcs) npc.update(dt, this.map);
  }

  _checkInteractables() {
    const near = this.map.getNearbyInteractable(this.player.x, this.player.y);
    this._nearbyInteractable = near;

    // Also check NPCs
    let nearNPC = null;
    for (const npc of this.npcs) {
      const dx = npc.x - this.player.x, dy = npc.y - this.player.y;
      if (dx*dx + dy*dy < 1.5*1.5) { nearNPC = npc; break; }
    }
    this._nearbyNPC = nearNPC;

    if (near) {
      this.hud.showInteractionPrompt(near.label);
    } else if (nearNPC) {
      this.hud.showInteractionPrompt(`Talk to ${nearNPC.name}`);
    } else {
      this.hud.hideInteractionPrompt();
    }
  }

  getNearby() { return this._nearbyInteractable; }
  getNearbyNPC() { return this._nearbyNPC; }

  _showLockNotice() {
    const existing = document.getElementById('pointer-lock-notice');
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.id = 'pointer-lock-notice';
    div.innerHTML = `
      <div class="big">CLICK TO PLAY</div>
      <div>Click the screen to capture mouse for first-person controls</div>
      <div style="font-size:.7rem;color:var(--muted)">Press Escape to release mouse · WASD to move · E to interact</div>
    `;
    document.getElementById('game-container').appendChild(div);
    this._lockNotice = div;
    this.input.on('lock-change', ({ locked }) => {
      if (locked) div.remove();
    });
  }

  _updateLockUI() {}
}
