/**
 * Dialog system — character conversations and event presentation.
 */

const NPC_PALETTE = {
  'md':        { primary: [120, 60, 30], suit: [20, 20, 40], skin: [210, 170, 140] },
  'vp':        { primary: [40, 60, 100], suit: [25, 25, 55], skin: [190, 155, 130] },
  'analyst':   { primary: [60, 90, 60],  suit: [30, 35, 30], skin: [215, 180, 155] },
  'associate': { primary: [80, 50, 80],  suit: [30, 20, 40], skin: [200, 160, 140] },
  'narrator':  { primary: [60, 60, 80],  suit: [20, 20, 30], skin: [0,0,0] },
};

/** Draw a simple pixel-art character portrait on a canvas */
export function drawPortrait(ctx, type = 'md') {
  const pal = NPC_PALETTE[type] || NPC_PALETTE['analyst'];
  const W = 90, H = 120;
  ctx.fillStyle = '#0b0c1a';
  ctx.fillRect(0, 0, W, H);

  if (type === 'narrator') {
    // Abstract pattern for narrator
    ctx.fillStyle = '#1c2040';
    for (let y = 0; y < H; y += 8)
      for (let x = 0; x < W; x += 8)
        if ((x + y) % 16 < 8) ctx.fillRect(x, y, 8, 8);
    ctx.fillStyle = '#4a90d9';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', W/2, H/2 + 14);
    return;
  }

  const [pr, pg, pb] = pal.primary;
  const [sr, sg, sb] = pal.suit;
  const [skr, skg, skb] = pal.skin;

  // Suit body
  ctx.fillStyle = `rgb(${sr},${sg},${sb})`;
  ctx.fillRect(10, 60, 70, 60);

  // Shirt / tie
  ctx.fillStyle = `rgb(220,220,230)`;
  ctx.fillRect(37, 62, 16, 40);
  ctx.fillStyle = `rgb(${pr},${pg},${pb})`;
  ctx.fillRect(41, 64, 8, 36);

  // Collar
  ctx.fillStyle = `rgb(220,220,230)`;
  ctx.beginPath();
  ctx.moveTo(30, 60); ctx.lineTo(45, 72);
  ctx.lineTo(50, 62); ctx.lineTo(60, 60);
  ctx.fill();

  // Suit lapels
  ctx.fillStyle = `rgb(${sr+10},${sg+10},${sb+10})`;
  ctx.beginPath();
  ctx.moveTo(10, 60); ctx.lineTo(38, 75); ctx.lineTo(38, 60); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(80, 60); ctx.lineTo(52, 75); ctx.lineTo(52, 60); ctx.fill();

  // Head
  ctx.fillStyle = `rgb(${skr},${skg},${skb})`;
  ctx.fillRect(25, 18, 40, 45);

  // Hair
  ctx.fillStyle = (type === 'md') ? '#2a1a0a' : (type === 'vp') ? '#1a1a1a' : '#3a2a1a';
  ctx.fillRect(25, 18, 40, 12);

  // Eyes
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(32, 32, 7, 6);
  ctx.fillRect(51, 32, 7, 6);
  // Eye whites
  ctx.fillStyle = '#fff';
  ctx.fillRect(33, 33, 3, 3);
  ctx.fillRect(52, 33, 3, 3);

  // Nose
  ctx.fillStyle = `rgb(${skr-20},${skg-20},${skb-20})`;
  ctx.fillRect(43, 38, 4, 5);

  // Mouth — varies by mood
  ctx.fillStyle = (type === 'md') ? '#8b0000' : '#5a3030';
  if (type === 'md') {
    // Frown
    ctx.fillRect(34, 50, 22, 3);
    ctx.fillRect(34, 50, 3, 3);
    ctx.fillRect(53, 50, 3, 3);
  } else {
    ctx.fillRect(35, 51, 20, 3);
  }

  // Collar / neck
  ctx.fillStyle = `rgb(${skr},${skg},${skb})`;
  ctx.fillRect(36, 60, 18, 6);

  // Arms
  ctx.fillStyle = `rgb(${sr},${sg},${sb})`;
  ctx.fillRect(0, 65, 14, 50);
  ctx.fillRect(76, 65, 14, 50);

  // Hands
  ctx.fillStyle = `rgb(${skr},${skg},${skb})`;
  ctx.fillRect(2, 108, 10, 10);
  ctx.fillRect(78, 108, 10, 10);
}

export class DialogSystem {
  constructor() {
    this.overlay  = document.getElementById('dialog-overlay');
    this.portrait = document.getElementById('dialog-portrait-canvas');
    this.nameEl   = document.getElementById('dialog-speaker-name');
    this.titleEl  = document.getElementById('dialog-speaker-title');
    this.textEl   = document.getElementById('dialog-text');
    this.choicesEl = document.getElementById('dialog-choices-area');
    this.continueEl = document.getElementById('dialog-continue');
    this.ctx      = this.portrait.getContext('2d');
    this._queue   = [];
    this._typing  = false;
    this._resolve = null;
    this._onChoose = null;
  }

  /**
   * Show a dialog sequence.
   * lines: array of strings OR objects { text, speaker, title, avatar }
   * Returns a Promise that resolves when dialog is dismissed.
   */
  showDialog(config) {
    return new Promise(resolve => {
      this._resolve = resolve;
      this._queue   = [...config.lines];
      this._config  = config;
      this._lineIdx = 0;

      drawPortrait(this.ctx, config.avatar || 'analyst');
      this.nameEl.textContent  = config.speaker || '';
      this.titleEl.textContent = config.speakerTitle || '';
      this.choicesEl.innerHTML = '';
      this.overlay.style.display = 'flex';

      this._showNextLine();

      // Click to advance
      this._clickHandler = () => {
        if (this._typing) { this._skipTyping(); }
        else { this._showNextLine(); }
      };
      this.overlay.addEventListener('click', this._clickHandler);
    });
  }

  _showNextLine() {
    if (this._lineIdx >= this._queue.length) {
      // Check for choices
      if (this._config.choices && this._config.choices.length > 0) {
        this._showChoices();
        return;
      }
      this._close();
      return;
    }

    const line = this._queue[this._lineIdx++];
    const text = typeof line === 'string' ? line : line.text;
    this.continueEl.style.display = '';
    this._typeText(text);
  }

  _typeText(text) {
    this._typing = true;
    this.textEl.textContent = '';
    this._fullText = text;
    let i = 0;
    const speed = 25; // ms per char
    this._typeInterval = setInterval(() => {
      this.textEl.textContent += text[i++];
      if (i >= text.length) {
        clearInterval(this._typeInterval);
        this._typing = false;
      }
    }, speed);
  }

  _skipTyping() {
    clearInterval(this._typeInterval);
    this.textEl.textContent = this._fullText;
    this._typing = false;
  }

  _showChoices() {
    this.continueEl.style.display = 'none';
    this.overlay.removeEventListener('click', this._clickHandler);
    this.choicesEl.innerHTML = this._config.choices.map((c, i) => `
      <button class="dialog-choice-btn" data-idx="${i}">
        <span style="color:var(--gold)">${String.fromCharCode(65+i)}.</span> ${c.text}
      </button>
    `).join('');

    this.choicesEl.querySelectorAll('.dialog-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx   = parseInt(btn.dataset.idx);
        const choice = this._config.choices[idx];
        this._close(choice);
      });
    });
  }

  _close(choiceResult = null) {
    clearInterval(this._typeInterval);
    this.overlay.removeEventListener('click', this._clickHandler);
    this.overlay.style.display = 'none';
    this.choicesEl.innerHTML = '';
    if (this._resolve) {
      this._resolve(choiceResult);
      this._resolve = null;
    }
  }

  /** Quick notification-style text (no portrait, auto-dismiss) */
  showAlert(text, duration = 3000) {
    return new Promise(resolve => {
      this.textEl.textContent = text;
      this.nameEl.textContent = '⚠';
      this.titleEl.textContent = '';
      this.choicesEl.innerHTML = '';
      drawPortrait(this.ctx, 'narrator');
      this.overlay.style.display = 'flex';
      setTimeout(() => { this.overlay.style.display = 'none'; resolve(); }, duration);
    });
  }
}
