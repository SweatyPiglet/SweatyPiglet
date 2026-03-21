/**
 * Raycasting Renderer — Investment Banker
 * Classic DDA raycaster (Wolfenstein/Doom style) with procedural office textures.
 */

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');
    this.W = 0; this.H = 0;

    // Image buffer for the 3D view
    this.imgData = null;
    this.pixels  = null;           // Uint8ClampedArray of RGBA

    // Z-buffer for sprite sorting
    this.zBuffer = [];

    // Texture cache
    this.textures = {};            // name → { data: Uint8ClampedArray, size: N }

    // Sky gradient (floor/ceiling colours per row, pre-computed)
    this._skyCache = null;

    this.resize();
  }

  resize() {
    this.W = this.canvas.width  = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
    this.imgData = this.ctx.createImageData(this.W, this.H);
    this.pixels  = this.imgData.data;
    this.zBuffer = new Float64Array(this.W).fill(Infinity);
    this._skyCache = null;
  }

  /** Pre-generate all office textures as W×H pixel arrays */
  generateTextures() {
    const SIZE = 64;
    const gen = (fn) => {
      const buf = new Uint8ClampedArray(SIZE * SIZE * 4);
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const i = (y * SIZE + x) * 4;
          const [r,g,b] = fn(x, y, SIZE);
          buf[i]=r; buf[i+1]=g; buf[i+2]=b; buf[i+3]=255;
        }
      return { data: buf, size: SIZE };
    };

    // 1 — Corporate wallpaper (deep navy + subtle grid)
    this.textures[1] = gen((x, y) => {
      const g = ((x & 8) ^ (y & 8)) ? 18 : 14;
      const stripe = (y % 16 < 2) ? 5 : 0;
      return [g + stripe, g + stripe + 2, g + stripe + 20];
    });

    // 2 — City window (night skyline)
    this.textures[2] = gen((x, y, S) => {
      const sky = Math.floor(30 * (1 - y/S));
      // building silhouettes
      const bh = [48,38,55,42,58,36,50,44][x >> 3];
      if (y > bh) {
        // lit windows
        const wx = (x % 6 < 4), wy = (y % 8 < 5);
        if (wx && wy && ((x ^ y) & 3) === 0) return [200,200,120];
        return [15+((x&7)*2), 15, 25];
      }
      return [sky, sky+5, sky+40];
    });

    // 3 — Light grey office wall
    this.textures[3] = gen((x, y) => {
      const v = 60 + ((x & 1) ^ (y & 1)) * 4;
      return [v, v, v+5];
    });

    // 4 — Glass wall (bluish tinted)
    this.textures[4] = gen((x, y, S) => {
      const a = (y % 12 < 2 || x % 12 < 2) ? 1 : 0;
      const v = 30 + a * 25;
      return [v, v+15, v+50];
    });

    // 5 — Cubicle fabric wall (dark grey with weave pattern)
    this.textures[5] = gen((x, y) => {
      const weave = (((x + y) & 1) * 8);
      const v = 32 + weave;
      return [v, v, v+6];
    });

    // 6 — Whiteboard (white with faint formula)
    this.textures[6] = gen((x, y, S) => {
      const base = 210;
      // Lines
      const lines = (y % 10 < 1) ? -20 : 0;
      // Some "writing" pixels
      const writing = ((x*3 + y*7) % 31 < 2 && y > 15 && y < 50) ? -60 : 0;
      const v = Math.max(100, base + lines + writing);
      return [v-5, v-5, v];
    });

    // 7 — Wooden door
    this.textures[7] = gen((x, y, S) => {
      const panel = ((y % 28 < 24) && (x > 8 && x < 55)) ? 10 : 0;
      const grain = (x*2 + y) % 7 < 1 ? 8 : 0;
      return [90+panel+grain, 55+panel+grain, 28+grain];
    });

    // 8 — Motivational poster (dark bg with bright text area)
    this.textures[8] = gen((x, y, S) => {
      const frame = (x < 4 || x > S-4 || y < 4 || y > S-4) ? 1 : 0;
      if (frame) return [180, 140, 40];
      const text = (y > 15 && y < 50 && x > 8 && x < 55 && (y % 8 < 3));
      if (text) return [220, 220, 200];
      return [20, 18, 30];
    });

    // 9 — Exterior wall (dark, cold concrete)
    this.textures[9] = gen((x, y) => {
      const crack = ((x*13 + y*7) % 41 < 1) ? 15 : 0;
      const v = 22 + crack;
      return [v, v, v+3];
    });

    // Floor texture
    this.textures['floor'] = gen((x, y, S) => {
      const tile = ((x >> 3) + (y >> 3)) & 1;
      const v = tile ? 28 : 24;
      return [v, v, v+3];
    });

    // Ceiling texture
    this.textures['ceiling'] = gen((x, y, S) => {
      const tile = (x >> 4) ^ (y >> 4);
      // Fluorescent light strips
      const light = (y % 32 < 4 && x > 10 && x < 54) ? 180 : 0;
      return [45 + light, 48 + light, 52 + light];
    });

    console.log('[Renderer] Textures generated:', Object.keys(this.textures).length);
  }

  /** Main render call — pass player state and map */
  render(player, mapObj, sprites) {
    const { W, H, pixels } = this;
    const halfH = H >> 1;

    // Pre-compute floor/ceiling colours (vertical gradient)
    if (!this._skyCache) this._buildSkyCache();

    // Clear z-buffer
    this.zBuffer.fill(Infinity);

    // ── Floor & Ceiling ──────────────────────────────────────────
    this._renderFloorCeiling(player);

    // ── Walls ────────────────────────────────────────────────────
    for (let col = 0; col < W; col++) {
      const cameraX = 2 * col / W - 1;              // -1 (left) to 1 (right)
      const rayDX = player.dirX + player.planeX * cameraX;
      const rayDY = player.dirY + player.planeY * cameraX;

      let mapX = player.x | 0;
      let mapY = player.y | 0;

      const deltaDX = rayDX === 0 ? 1e30 : Math.abs(1 / rayDX);
      const deltaDY = rayDY === 0 ? 1e30 : Math.abs(1 / rayDY);

      let stepX, stepY, sideDX, sideDY;

      if (rayDX < 0) { stepX = -1; sideDX = (player.x - mapX) * deltaDX; }
      else           { stepX =  1; sideDX = (mapX + 1 - player.x) * deltaDX; }
      if (rayDY < 0) { stepY = -1; sideDY = (player.y - mapY) * deltaDY; }
      else           { stepY =  1; sideDY = (mapY + 1 - player.y) * deltaDY; }

      // DDA walk
      let hit = false, side = 0, wallType = 0;
      let safety = 0;
      while (!hit && safety++ < 64) {
        if (sideDX < sideDY) { sideDX += deltaDX; mapX += stepX; side = 0; }
        else                 { sideDY += deltaDY; mapY += stepY; side = 1; }
        const cell = mapObj.getCell(mapX, mapY);
        if (cell > 0) { hit = true; wallType = cell; }
      }
      if (!hit) continue;

      const perpDist = side === 0
        ? (mapX - player.x + (1 - stepX) / 2) / rayDX
        : (mapY - player.y + (1 - stepY) / 2) / rayDY;

      this.zBuffer[col] = perpDist;

      const lineH  = Math.floor(H / perpDist);
      const drawS  = Math.max(0, Math.floor(halfH - lineH / 2));
      const drawE  = Math.min(H - 1, Math.floor(halfH + lineH / 2));

      // Texture sampling
      let wallX;
      if (side === 0) wallX = player.y + perpDist * rayDY;
      else            wallX = player.x + perpDist * rayDX;
      wallX -= Math.floor(wallX);

      const tex = this.textures[wallType] || this.textures[1];
      const ts  = tex.size;
      let texX  = Math.floor(wallX * ts);
      if ((side === 0 && rayDX > 0) || (side === 1 && rayDY < 0)) texX = ts - texX - 1;

      const step   = ts / lineH;
      let texPos   = (drawS - halfH + lineH / 2) * step;
      const darken = side === 1 ? 0.6 : 1.0;
      const dist_  = Math.min(1, perpDist / 12);
      const fog    = 1 - dist_ * 0.85;

      for (let y = drawS; y <= drawE; y++) {
        const texY = Math.min(ts - 1, texPos | 0);
        texPos += step;
        const ti = (texY * ts + texX) * 4;
        const pi = (y * W + col) * 4;
        pixels[pi]   = (tex.data[ti]   * darken * fog) | 0;
        pixels[pi+1] = (tex.data[ti+1] * darken * fog) | 0;
        pixels[pi+2] = (tex.data[ti+2] * darken * fog) | 0;
        pixels[pi+3] = 255;
      }
    }

    // ── Sprites ──────────────────────────────────────────────────
    if (sprites && sprites.length > 0) {
      this._renderSprites(player, sprites);
    }

    // Push pixels to canvas
    this.ctx.putImageData(this.imgData, 0, 0);
  }

  _renderFloorCeiling(player) {
    const { W, H, pixels } = this;
    const halfH = H >> 1;
    const rayDX0 = player.dirX - player.planeX;
    const rayDY0 = player.dirY - player.planeY;
    const rayDX1 = player.dirX + player.planeX;
    const rayDY1 = player.dirY + player.planeY;
    const floorTex   = this.textures['floor'];
    const ceilingTex = this.textures['ceiling'];
    const fts = floorTex ? floorTex.size : 1;
    const cts = ceilingTex ? ceilingTex.size : 1;

    for (let y = halfH; y < H; y++) {
      // Row direction
      const rowDist = H / (2.0 * y - H || 1);
      const floorStepX = rowDist * (rayDX1 - rayDX0) / W;
      const floorStepY = rowDist * (rayDY1 - rayDY0) / W;
      let floorX = player.x + rowDist * rayDX0;
      let floorY = player.y + rowDist * rayDY0;
      const fog = Math.max(0.1, 1 - rowDist / 10);

      for (let x = 0; x < W; x++) {
        const fx = (Math.floor(floorX * fts)) & (fts - 1);
        const fy = (Math.floor(floorY * fts)) & (fts - 1);
        floorX += floorStepX; floorY += floorStepY;

        let pi, ti;

        // Floor
        pi = (y * W + x) * 4;
        if (floorTex) {
          ti = (fy * fts + fx) * 4;
          pixels[pi]   = (floorTex.data[ti]   * fog) | 0;
          pixels[pi+1] = (floorTex.data[ti+1] * fog) | 0;
          pixels[pi+2] = (floorTex.data[ti+2] * fog) | 0;
        } else {
          pixels[pi] = pixels[pi+1] = pixels[pi+2] = (20 * fog) | 0;
        }
        pixels[pi+3] = 255;

        // Ceiling (mirror row)
        const cy = H - y - 1;
        pi = (cy * W + x) * 4;
        if (ceilingTex) {
          ti = (fy * cts + fx) * 4;
          const cfog = Math.max(0.1, fog * 0.7);
          pixels[pi]   = (ceilingTex.data[ti]   * cfog) | 0;
          pixels[pi+1] = (ceilingTex.data[ti+1] * cfog) | 0;
          pixels[pi+2] = (ceilingTex.data[ti+2] * cfog) | 0;
        } else {
          const cv = (30 * fog) | 0;
          pixels[pi] = cv; pixels[pi+1] = cv; pixels[pi+2] = cv + 8;
        }
        pixels[pi+3] = 255;
      }
    }
  }

  _renderSprites(player, sprites) {
    const { W, H, pixels, zBuffer } = this;
    const halfH = H >> 1;

    // Sort sprites by distance (back to front)
    const sorted = sprites.map(sp => {
      const dx = sp.x - player.x, dy = sp.y - player.y;
      return { sp, dist: dx*dx + dy*dy };
    }).sort((a, b) => b.dist - a.dist);

    const invDet = 1 / (player.planeX * player.dirY - player.planeY * player.dirX);

    for (const { sp } of sorted) {
      const dx = sp.x - player.x;
      const dy = sp.y - player.y;
      const tx =  invDet * (player.dirY * dx - player.dirX * dy);
      const ty =  invDet * (-player.planeY * dx + player.planeX * dy);
      if (ty <= 0.1) continue;                             // behind camera

      const screenX = Math.floor(W / 2 * (1 + tx / ty));
      const sprH = Math.abs(Math.floor(H / ty));
      const sprW = sprH;
      const drawSY = Math.max(0, (halfH - sprH / 2) | 0);
      const drawEY = Math.min(H - 1, (halfH + sprH / 2) | 0);
      const drawSX = Math.max(0, (screenX - sprW / 2) | 0);
      const drawEX = Math.min(W - 1, (screenX + sprW / 2) | 0);

      for (let x = drawSX; x <= drawEX; x++) {
        if (ty >= zBuffer[x]) continue;                   // occluded by wall
        const texX = Math.floor((x - (screenX - sprW/2)) * 64 / sprW);
        for (let y = drawSY; y <= drawEY; y++) {
          const texY = Math.floor((y - (halfH - sprH/2)) * 64 / sprH);
          const [r,g,b,a] = sp.getPixel(texX, texY);
          if (a < 128) continue;
          const fog = Math.max(0.1, 1 - Math.sqrt(dx*dx+dy*dy) / 12);
          const pi = (y * W + x) * 4;
          pixels[pi]   = (r * fog) | 0;
          pixels[pi+1] = (g * fog) | 0;
          pixels[pi+2] = (b * fog) | 0;
          pixels[pi+3] = 255;
        }
      }
    }
  }

  _buildSkyCache() {
    this._skyCache = true; // placeholder
  }

  /** Draw intro/atmospheric animated scene on intro canvas */
  static drawIntroScene(canvas, time) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width = window.innerWidth;
    const H = canvas.height = window.innerHeight;

    // Animated city night background
    ctx.fillStyle = '#02020a';
    ctx.fillRect(0, 0, W, H);

    // Stars
    const starSeed = Math.floor(time * 0) | 0; // static
    for (let i = 0; i < 200; i++) {
      const sx = ((i * 373 + 17) % W);
      const sy = ((i * 211 + 31) % (H * 0.5));
      const twinkle = Math.sin(time * 0.001 + i) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255,255,255,${0.2 + twinkle * 0.5})`;
      ctx.fillRect(sx, sy, 1, 1);
    }

    // City skyline (procedural)
    ctx.fillStyle = '#0a0b14';
    const buildings = [
      [0.0, 0.65], [0.05, 0.55], [0.09, 0.70], [0.13, 0.48],
      [0.17, 0.72], [0.22, 0.52], [0.26, 0.60], [0.31, 0.42],
      [0.35, 0.68], [0.40, 0.50], [0.44, 0.75], [0.49, 0.45],
      [0.53, 0.62], [0.58, 0.38], [0.62, 0.70], [0.67, 0.55],
      [0.71, 0.44], [0.76, 0.65], [0.80, 0.50], [0.85, 0.72],
      [0.90, 0.48], [0.94, 0.62], [0.98, 0.56], [1.01, 1.0],
    ];

    for (let i = 0; i < buildings.length - 1; i++) {
      const [x0, y0] = buildings[i];
      const [x1, y1] = buildings[i+1];
      const bx = x0 * W, bw = (x1 - x0) * W;
      const by = y0 * H, bh = H - by;
      ctx.fillRect(bx, by, bw, bh);
    }

    // Building windows
    for (let i = 0; i < buildings.length - 1; i++) {
      const [x0, y0] = buildings[i];
      const [x1, y1] = buildings[i+1];
      const bx = x0 * W + 4, bw = (x1-x0)*W - 8;
      const by = y0 * H + 8;
      const cols = Math.max(1, (bw / 8) | 0);
      const rows = Math.max(1, ((H - by) / 10) | 0);
      for (let wr = 0; wr < rows; wr++) {
        for (let wc = 0; wc < cols; wc++) {
          const lit = ((i * 7 + wr * 13 + wc * 17 + Math.floor(time/3000)) % 9 < 5);
          if (!lit) continue;
          const wx = bx + wc * 8 + 1;
          const wy = by + wr * 10 + 1;
          const alpha = 0.5 + Math.sin(time * 0.001 + i + wr * 0.3) * 0.15;
          ctx.fillStyle = `rgba(255,235,150,${alpha})`;
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }

    // Ground
    const grad = ctx.createLinearGradient(0, H * 0.85, 0, H);
    grad.addColorStop(0, '#0a0b14');
    grad.addColorStop(1, '#04050d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.85, W, H * 0.15);

    // Scanning line effect
    const scanY = (time * 0.03) % H;
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(0, scanY, W, 2);
  }
}
