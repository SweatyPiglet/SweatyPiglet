/**
 * Interview / Character Creation scene.
 * A series of questions that build the player's starting stats.
 */

import { drawPortrait } from '../ui/dialog.js';

const INTERVIEWERS = [
  { name: 'Richard Harrington', title: 'Managing Director', avatar: 'md' },
  { name: 'Jessica Chen',        title: 'Vice President',    avatar: 'vp' },
];

const INTERVIEW_STEPS = [
  // Step 0: Name entry
  {
    type: 'name',
    question: '"Before we begin — what\'s your name?"',
  },
  // Step 1: Background
  {
    type: 'choice',
    question: '"Tell me about your background. Where did you study?"',
    choices: [
      {
        text: 'Wharton — Finance & Economics. Summa Cum Laude.',
        label: 'Target School — Finance',
        preview: '+2 Modeling, +2 Valuation',
        bg: 'finance',
        deltas: { modeling: 2, valuation: 2 },
      },
      {
        text: 'MIT — Computer Science. Lots of time in the terminal.',
        label: 'Engineering Background',
        preview: '+3 Modeling, +1 Caffeine Tolerance',
        bg: 'engineering',
        deltas: { modeling: 3, caffeine: 1 },
      },
      {
        text: 'Georgetown — Political Economy. Strong writing, strong networking.',
        label: 'Liberal Arts Background',
        preview: '+2 Networking, +2 Presentation',
        bg: 'liberal-arts',
        deltas: { networking: 2, presentation: 2 },
      },
      {
        text: 'Harvard Business School — MBA. I know people.',
        label: 'MBA',
        preview: '+3 Networking, +1 Resilience',
        bg: 'mba',
        deltas: { networking: 3, resilience: 1 },
      },
    ],
  },
  // Step 2: Motivation
  {
    type: 'choice',
    question: '"Good. And why investment banking specifically? I want the real answer, not the rehearsed one."',
    choices: [
      {
        text: '"I want to be at the centre of major economic events. Capital allocation at scale."',
        label: 'Ambitious',
        preview: '+1 Networking, +1 Resilience',
        deltas: { networking: 1, resilience: 1 },
      },
      {
        text: '"I genuinely find valuation and deal structure fascinating."',
        label: 'Analytical',
        preview: '+2 Modeling',
        deltas: { modeling: 2 },
      },
      {
        text: '"I want to learn faster here than anywhere else. Two years, then I\'ll reassess."',
        label: 'Pragmatic',
        preview: '+1 Valuation, +1 Presentation',
        deltas: { valuation: 1, presentation: 1 },
      },
      {
        text: '"The money."',
        label: 'Honest',
        preview: '+2 Caffeine Tolerance (you\'ll need it)',
        deltas: { caffeine: 2 },
      },
    ],
  },
  // Step 3: Personality under pressure
  {
    type: 'choice',
    question: '"It\'s 2am. You have a model due at 7am. You find an error that changes the entire valuation. What do you do?"',
    choices: [
      {
        text: '"I fix it, no matter how long it takes. I send the corrected version with a clear explanation."',
        label: 'Diligent',
        preview: '+2 Resilience, +1 Modeling',
        deltas: { resilience: 2, modeling: 1 },
      },
      {
        text: '"I call the VP immediately. Transparency is always the right call."',
        label: 'Transparent',
        preview: '+2 Networking, +1 Resilience',
        deltas: { networking: 2, resilience: 1 },
      },
      {
        text: '"I assess whether the error materially changes the conclusion. If not, I note it and move on."',
        label: 'Pragmatic',
        preview: '+1 Valuation, +1 Presentation',
        deltas: { valuation: 1, presentation: 1 },
      },
      {
        text: '"I order another coffee and get to work. There is no other option."',
        label: 'Stoic',
        preview: '+2 Caffeine, +1 Resilience',
        deltas: { caffeine: 2, resilience: 1 },
      },
    ],
  },
  // Step 4: Leadership / social
  {
    type: 'choice',
    question: '"How would your colleagues describe you?"',
    choices: [
      {
        text: '"Reliable. If I say I\'ll do something, it gets done."',
        label: 'Dependable',
        preview: '+1 Resilience, +1 Networking',
        deltas: { resilience: 1, networking: 1 },
      },
      {
        text: '"Sharp. They come to me when the model isn\'t working."',
        label: 'Technical Expert',
        preview: '+2 Modeling',
        deltas: { modeling: 2 },
      },
      {
        text: '"A communicator. I translate complexity into clarity."',
        label: 'Communicator',
        preview: '+2 Presentation',
        deltas: { presentation: 2 },
      },
      {
        text: '"Someone who knows everyone in the building."',
        label: 'Networker',
        preview: '+2 Networking',
        deltas: { networking: 2 },
      },
    ],
  },
  // Step 5: Technical question
  {
    type: 'choice',
    question: '"Quick technical: Walk me through how you\'d value a company."',
    choices: [
      {
        text: '"DCF, comparable companies, and precedent transactions. Football field to show the range."',
        label: 'Comprehensive',
        preview: '+2 Valuation, +1 Presentation',
        deltas: { valuation: 2, presentation: 1 },
      },
      {
        text: '"DCF is the most rigorous — project free cash flows, discount at WACC, add terminal value."',
        label: 'DCF-focused',
        preview: '+2 Valuation, +1 Modeling',
        deltas: { valuation: 2, modeling: 1 },
      },
      {
        text: '"I\'d start with comps to establish the market context, then run a DCF to find intrinsic value."',
        label: 'Methodical',
        preview: '+1 Valuation, +2 Modeling',
        deltas: { valuation: 1, modeling: 2 },
      },
      {
        text: '"Honestly — it depends entirely on the company and the context."',
        label: 'Honest / Risky',
        preview: 'Harrington narrows his eyes. +1 Resilience.',
        deltas: { resilience: 1 },
      },
    ],
  },
  // Step 6: Final question
  {
    type: 'choice',
    question: '[Harrington leans back. He\'s been silent for a moment.] "Last question. Tell me why I should hire you over the 400 other candidates we saw this cycle."',
    choices: [
      {
        text: '"Because I\'ll outwork every one of them. Sleep is not something I\'m precious about."',
        label: 'Relentless',
        preview: '+2 Resilience, +1 Caffeine',
        deltas: { resilience: 2, caffeine: 1 },
      },
      {
        text: '"Because I don\'t just build models — I understand what the model is trying to say."',
        label: 'Insightful',
        preview: '+2 Valuation, +1 Presentation',
        deltas: { valuation: 2, presentation: 1 },
      },
      {
        text: '"Because I will be the best analyst you\'ve ever had. I\'ve never said that about anything before."',
        label: 'Confident',
        preview: '+1 all stats (small boost)',
        deltas: { modeling: 1, valuation: 1, presentation: 1, networking: 1, resilience: 0, caffeine: 0 },
      },
      {
        text: '"I don\'t know that you should. But I know I\'m the only one sitting here who actually wants this."',
        label: 'Raw',
        preview: '+3 Resilience',
        deltas: { resilience: 3 },
      },
    ],
  },
];

export class InterviewScene {
  constructor(onComplete) {
    this.onComplete  = onComplete;
    this.stepIdx     = -1;
    this.pendingName = '';
    this.currentInterviewer = 0;
    this.statDeltas  = {};

    // Collect all base stats to track
    this._stats = { modeling: 3, valuation: 3, presentation: 3, networking: 3, resilience: 3, caffeine: 3 };

    this._screen   = document.getElementById('interview-screen');
    this._portrait = document.getElementById('interviewer-portrait');
    this._nameEl   = document.getElementById('interviewer-name');
    this._titleEl  = document.getElementById('interviewer-title');
    this._qEl      = document.getElementById('interview-question');
    this._cEl      = document.getElementById('interview-choices');
    this._preview  = document.getElementById('interview-stat-preview');
    this._progress = document.getElementById('interview-progress-fill');

    this._initPortrait();
    this._next();
  }

  _initPortrait() {
    const canvas = document.createElement('canvas');
    canvas.width = 100; canvas.height = 130;
    canvas.style.width = '100%'; canvas.style.height = '100%';
    drawPortrait(canvas.getContext('2d'), 'md');
    this._portrait.innerHTML = '';
    this._portrait.appendChild(canvas);
  }

  _updatePips() {
    const statMap = {
      'stat-modeling':     'modeling',
      'stat-valuation':    'valuation',
      'stat-presentation': 'presentation',
      'stat-networking':   'networking',
      'stat-resilience':   'resilience',
      'stat-caffeine':     'caffeine',
    };

    for (const [rowId, stat] of Object.entries(statMap)) {
      const row = document.getElementById(rowId);
      if (!row) continue;
      const pipRow = row.querySelector('.stat-pip-row');
      pipRow.innerHTML = '';
      const val = this._stats[stat] || 3;
      for (let i = 0; i < 10; i++) {
        const pip = document.createElement('div');
        pip.className = 'stat-pip' + (i < val ? ' filled' : '');
        pipRow.appendChild(pip);
      }
    }
  }

  _setProgress(fraction) {
    this._progress.style.width = (fraction * 100) + '%';
  }

  _next() {
    this.stepIdx++;
    if (this.stepIdx >= INTERVIEW_STEPS.length) {
      this._finish();
      return;
    }

    const step = INTERVIEW_STEPS[this.stepIdx];
    this._setProgress(this.stepIdx / INTERVIEW_STEPS.length);

    // Switch interviewer mid-way
    if (this.stepIdx === 3) {
      this.currentInterviewer = 1;
      const iv = INTERVIEWERS[1];
      this._nameEl.textContent  = iv.name;
      this._titleEl.textContent = iv.title;
      const canvas = document.createElement('canvas');
      canvas.width = 100; canvas.height = 130;
      canvas.style.width = '100%'; canvas.style.height = '100%';
      drawPortrait(canvas.getContext('2d'), 'vp');
      this._portrait.innerHTML = '';
      this._portrait.appendChild(canvas);
    }

    if (step.type === 'name') {
      this._renderNameStep(step);
    } else {
      this._renderChoiceStep(step);
    }
  }

  _renderNameStep(step) {
    this._qEl.textContent = step.question;
    this._cEl.innerHTML = `
      <div style="display:flex;gap:.75rem;align-items:center">
        <input type="text" id="name-input" placeholder="Enter your name..."
          style="background:var(--surface);border:1px solid var(--border);color:var(--white);
                 padding:.5rem 1rem;font-family:var(--font-mono);font-size:1rem;flex:1;outline:none"
          maxlength="24" autocomplete="off" />
        <button class="menu-btn primary" id="name-confirm">CONFIRM</button>
      </div>
    `;
    const input = document.getElementById('name-input');
    const btn   = document.getElementById('name-confirm');
    input.focus();
    const confirm = () => {
      const val = input.value.trim() || 'Analyst';
      this.name = val;
      this._next();
    };
    btn.addEventListener('click', confirm);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') confirm(); });
    this._preview.textContent = '';
  }

  _renderChoiceStep(step) {
    this._qEl.textContent = step.question;
    this._cEl.innerHTML = step.choices.map((c, i) => `
      <button class="interview-choice" data-idx="${i}">
        <span class="choice-key">${String.fromCharCode(65+i)}</span>
        <span>${c.text}</span>
      </button>
    `).join('');

    this._cEl.querySelectorAll('.interview-choice').forEach(btn => {
      btn.addEventListener('mouseover', () => {
        const c = step.choices[parseInt(btn.dataset.idx)];
        this._preview.textContent = c.preview;
      });
      btn.addEventListener('mouseout', () => {
        this._preview.textContent = '';
      });
      btn.addEventListener('click', () => {
        const c = step.choices[parseInt(btn.dataset.idx)];
        this._applyDeltas(c.deltas);
        if (c.bg) this._background = c.bg;
        this._updatePips();
        this._next();
      });
    });

    this._updatePips();
  }

  _applyDeltas(deltas = {}) {
    for (const [stat, val] of Object.entries(deltas)) {
      this._stats[stat] = Math.min(10, (this._stats[stat] || 3) + val);
    }
  }

  _finish() {
    this._setProgress(1);
    // Brief flash of "offer extended" screen
    this._qEl.textContent = '';
    this._cEl.innerHTML = `
      <div style="text-align:center;padding:2rem;display:flex;flex-direction:column;gap:1rem;align-items:center">
        <div style="font-size:.75rem;letter-spacing:.3em;color:var(--muted)">OFFER OF EMPLOYMENT</div>
        <div style="font-family:var(--font-ui);font-size:1.8rem;color:var(--gold);letter-spacing:.1em">
          ANALYST — INVESTMENT BANKING DIVISION
        </div>
        <div style="color:var(--muted);font-size:.85rem;line-height:1.7">
          Goldman & Blackstone Investment Bank<br>
          Start Date: Monday<br>
          Compensation: You know why you're here.
        </div>
        <div style="font-size:.75rem;color:var(--muted);font-style:italic">
          "The hours are what they are. You knew that when you applied."<br>— Richard Harrington
        </div>
        <button class="menu-btn primary" id="begin-game-btn" style="margin-top:1rem">
          ACCEPT OFFER &amp; BEGIN
        </button>
      </div>
    `;
    document.getElementById('begin-game-btn').addEventListener('click', () => {
      this._screen.style.display = 'none';
      this.onComplete({
        name:       this.name || 'Analyst',
        background: this._background || 'finance',
        stats:      { ...this._stats },
      });
    });
  }

  show() { this._screen.style.display = 'flex'; }
  hide() { this._screen.style.display = 'none'; }
}
